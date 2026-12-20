// Blessings Basket news control panel: API + images on Cloudflare Workers, data in D1.
// Public feed:   GET /api/news          (published stories only, read by the website)
// Panel API:     /api/admin?a=...       (same-site only)
// Stored images: GET /img/<id>
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const rand = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const nowSec = () => Math.floor(Date.now() / 1000);
const ID_RE = /^[a-f0-9]{16}$/;
const MAX_IMG = 1000000; // bytes after the browser compressed it (a D1 row holds up to 2 MB)

class Fail extends Error {
  constructor(code, status = 400, extra = {}) { super(code); this.code = code; this.status = status; this.extra = extra; }
}
const fail = (c, s, e) => { throw new Fail(c, s, e); };
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...extra } });
const ctEq = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0;
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/news') return await publicNews(req, env, url);
      if (url.pathname === '/api/lead') return await publicLead(req, env);
      if (url.pathname === '/api/admin') return await adminApi(req, env, url);
      if (url.pathname.startsWith('/img/')) return await image(req, env, url, ctx);
      return await env.ASSETS.fetch(req);
    } catch (e) {
      if (e instanceof Fail) return json({ ok: false, error: e.code, ...e.extra }, e.status, { 'Cache-Control': 'no-store' });
      console.error('worker error', e && e.stack || e);
      return json({ ok: false, error: 'server' }, 500, { 'Cache-Control': 'no-store' });
    }
  },
};

/* ---------- public feed ---------- */
function corsHeaders(req, env) {
  const o = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const h = { Vary: 'Origin' };
  if (o && allowed.includes(o)) {
    h['Access-Control-Allow-Origin'] = o; h['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Accept'; h['Access-Control-Max-Age'] = '600';
  }
  return h;
}
const rowToStory = (r, origin, admin) => {
  const o = { id: r.id, b: r.b, d: r.d, t: { ar: r.t_ar, en: r.t_en }, x: { ar: r.x_ar, en: r.x_en }, bd: { ar: r.bd_ar, en: r.bd_en }, img: r.img };
  if (r.img) o.imgUrl = origin + '/img/' + r.img;
  if (admin) { o.st = r.st; o.u = r.u; }
  return o;
};
async function publicNews(req, env, url) {
  const cors = corsHeaders(req, env);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'GET' && req.method !== 'HEAD') fail('method', 405);
  const { results } = await env.DB.prepare("SELECT * FROM news WHERE st='pub' ORDER BY d DESC, u DESC").all();
  return json({ ok: true, news: results.map((r) => rowToStory(r, url.origin, false)) }, 200, { ...cors, 'Cache-Control': 'public, max-age=60' });
}

/* ---------- partnership / quote requests (public form -> D1, read in the panel) ---------- */
let leadsReady = false;
async function ensureLeads(env) {
  if (leadsReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, created INTEGER NOT NULL, type TEXT NOT NULL, name TEXT NOT NULL, company TEXT NOT NULL DEFAULT \'\', phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT \'\', message TEXT NOT NULL DEFAULT \'\', extra TEXT NOT NULL DEFAULT \'{}\', lang TEXT NOT NULL DEFAULT \'ar\', st TEXT NOT NULL DEFAULT \'new\')').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS leads_c ON leads (created DESC)').run();
  leadsReady = true;
}
const LEAD_TYPES = {
  sale: ['brand', 'city'],
  intl: ['brand', 'country'],
  partner: [],
  contact: [],
  site: ['city', 'district', 'area', 'link'],
  quote: ['city', 'date', 'guests', 'budget', 'brands'],
};
async function windowCount(env, key, windowSec, max) {
  const now = nowSec();
  const e = await env.DB.prepare('SELECT c,t FROM rate WHERE k=?').bind(key).first();
  let c = 1, t = now;
  if (e && e.t >= now - windowSec) { if (e.c >= max) fail('rate_limited', 429); c = e.c + 1; t = e.t; }
  await env.DB.prepare('INSERT INTO rate(k,c,t,l) VALUES(?,?,?,0) ON CONFLICT(k) DO UPDATE SET c=excluded.c,t=excluded.t,l=0').bind(key, c, t).run();
}
function cleanLead(b) {
  const type = b.type;
  if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(LEAD_TYPES, type)) fail('invalid', 422, { field: 'type' });
  const name = cleanText(b.name, 80, false, 'name'); if (ulen(name) < 2) fail('invalid', 422, { field: 'name' });
  const phone = cleanText(b.phone, 24, false, 'phone');
  if (!/^[+0-9][0-9 +()-]{6,22}$/.test(phone)) fail('invalid', 422, { field: 'phone' });
  const email = cleanText(b.email, 120, false, 'email');
  if (email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) fail('invalid', 422, { field: 'email' });
  const company = cleanText(b.company, 100, false, 'company');
  const message = cleanText(b.message, 2000, true, 'message');
  if (b.consent !== true) fail('invalid', 422, { field: 'consent' });
  const src = b.f && typeof b.f === 'object' && !Array.isArray(b.f) ? b.f : {};
  const extra = {};
  for (const k of LEAD_TYPES[type]) {
    const v = src[k];
    if (k === 'brands') {
      if (v == null) continue;
      if (!Array.isArray(v) || v.length > 5 || !v.every((x) => Number.isInteger(x) && x >= 0 && x <= 4)) fail('invalid', 422, { field: 'brands' });
      if (v.length) extra.brands = [...new Set(v)].sort();
      continue;
    }
    const s = cleanText(v, 200, false, k); if (!s) continue;
    if (k === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(s)) fail('invalid', 422, { field: k });
    if (k === 'guests' && !/^\d{1,6}$/.test(s)) fail('invalid', 422, { field: k });
    if (k === 'area' && !/^\d{1,7}$/.test(s)) fail('invalid', 422, { field: k });
    if (k === 'link' && !/^https?:\/\/[^\s<>"']{3,190}$/i.test(s)) fail('invalid', 422, { field: k });
    extra[k] = s;
  }
  if (type === 'quote' && !extra.city) fail('invalid', 422, { field: 'city' });
  if ((type === 'sale' || type === 'intl') && !extra.brand) fail('invalid', 422, { field: 'brand' });
  if (type === 'site' && !extra.city) fail('invalid', 422, { field: 'city' });
  if ((type === 'partner' || type === 'contact') && !message && !company) fail('invalid', 422, { field: 'message' });
  const lang = b.lang === 'en' ? 'en' : 'ar';
  return { type, name, phone, email, company, message, extra, lang };
}
async function publicLead(req, env) {
  const o = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = o && allowed.includes(o);
  const cors = { Vary: 'Origin' };
  if (ok) { cors['Access-Control-Allow-Origin'] = o; cors['Access-Control-Allow-Methods'] = 'POST, OPTIONS'; cors['Access-Control-Allow-Headers'] = 'Content-Type'; cors['Access-Control-Max-Age'] = '600'; }
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') fail('method', 405);
  if (!ok) fail('bad_origin', 403);
  try {
    const b = await readLeadBody(req);
    // bots: a filled honeypot or an instant submit gets a fake success and nothing is stored
    if ((typeof b.website === 'string' && b.website !== '') || !(+b.ms >= 2500)) return json({ ok: true, ref: 'BB-' + rand(3).toUpperCase() }, 200, { ...cors, 'Cache-Control': 'no-store' });
    const c = cleanLead(b);
    await ensureLeads(env);
    const ip = await ipKey(req);
    await windowCount(env, 'lead:' + ip, 3600, 5);
    await windowCount(env, 'lead:g', 86400, 300);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads').first();
    if (n.n >= 5000) fail('limit', 409);
    const id = rand(8);
    await env.DB.prepare('INSERT INTO leads(id,created,type,name,company,phone,email,message,extra,lang,st) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, nowSec(), c.type, c.name, c.company, c.phone, c.email, c.message, JSON.stringify(c.extra), c.lang, 'new').run();
    return json({ ok: true, ref: 'BB-' + id.slice(0, 6).toUpperCase() }, 200, { ...cors, 'Cache-Control': 'no-store' });
  } catch (e) {
    if (e instanceof Fail) return json({ ok: false, error: e.code, ...e.extra }, e.status, { ...cors, 'Cache-Control': 'no-store' });
    throw e;
  }
}
async function readLeadBody(req) {
  const len = +(req.headers.get('Content-Length') || 0); if (len > 16384) fail('too_big', 413);
  if (!/application\/json/i.test(req.headers.get('Content-Type') || '')) fail('bad_request');
  const t = await req.text(); if (t.length > 16384) fail('too_big', 413);
  let j; try { j = JSON.parse(t); } catch (e) { fail('bad_request'); }
  if (!j || typeof j !== 'object' || Array.isArray(j)) fail('bad_request');
  return j;
}

/* ---------- images ---------- */
function sniff(u8) {
  if (u8.length > 12 && u8[0] === 0xff && u8[1] === 0xd8 && u8[2] === 0xff) return 'image/jpeg';
  if (u8.length > 12 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47 && u8[4] === 0x0d && u8[5] === 0x0a && u8[6] === 0x1a && u8[7] === 0x0a) return 'image/png';
  if (u8.length > 12 && u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46 && u8[8] === 0x57 && u8[9] === 0x45 && u8[10] === 0x42 && u8[11] === 0x50) return 'image/webp';
  return '';
}
function toB64(u8) {
  let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
async function image(req, env, url, ctx) {
  if (req.method !== 'GET' && req.method !== 'HEAD') fail('method', 405);
  const id = url.pathname.slice(5);
  if (!ID_RE.test(id)) return new Response('Not found', { status: 404 });
  const cache = caches.default;
  const hit = await cache.match(req);
  if (hit) return hit;
  const r = await env.DB.prepare('SELECT mime,b64 FROM images WHERE id=?').bind(id).first();
  if (!r) return new Response('Not found', { status: 404 });
  const bin = atob(r.b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const res = new Response(u8, { headers: {
    'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'cross-origin' } });
  ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}

/* ---------- sessions, CSRF, login limits ---------- */
const getCookie = (req) => { const m = (req.headers.get('Cookie') || '').match(/(?:^|;\s*)bbadm=([a-f0-9]{64})/); return m ? m[1] : ''; };
const cookieStr = (tok, url, maxAge) => `bbadm=${tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}` + (url.protocol === 'https:' ? '; Secure' : '');
async function getSession(req, env) {
  const tok = getCookie(req); if (!tok) return null;
  const id = await sha(tok);
  const s = await env.DB.prepare('SELECT * FROM sessions WHERE id=?').bind(id).first();
  if (!s) return null;
  const now = nowSec();
  if (now - s.last > 28800 || now - s.created > 43200) { await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(id).run(); return null; }
  if (now - s.last > 60) await env.DB.prepare('UPDATE sessions SET last=? WHERE id=?').bind(now, id).run();
  s.sid = id; return s;
}
async function newSession(env, username) {
  const now = nowSec(), tok = rand(32), csrf = rand(24);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE created<?').bind(now - 172800),
    env.DB.prepare('INSERT INTO sessions(id,csrf,username,created,last) VALUES(?,?,?,?,?)').bind(await sha(tok), csrf, username, now, now),
  ]);
  return { tok, csrf };
}
const sameOrigin = (req, url) => { const o = req.headers.get('Origin'); return o ? o === url.origin : req.headers.get('Sec-Fetch-Site') === 'same-origin'; };
function needPost(req, url) {
  if (req.method !== 'POST') fail('method', 405);
  if (!sameOrigin(req, url)) fail('bad_origin', 403);
}
function needCsrf(req, s) { if (!ctEq(req.headers.get('X-CSRF-Token') || '', s.csrf)) fail('bad_csrf', 403); }
async function needAuth(req, env) { const s = await getSession(req, env); if (!s) fail('auth_required', 401); return s; }
async function readJson(req) {
  const len = +(req.headers.get('Content-Length') || 0); if (len > 1048576) fail('too_big', 413);
  if (!/application\/json/i.test(req.headers.get('Content-Type') || '')) fail('bad_request');
  let j; try { j = await req.json(); } catch (e) { fail('bad_request'); }
  if (!j || typeof j !== 'object' || Array.isArray(j)) fail('bad_request');
  return j;
}
const ipKey = async (req) => sha(req.headers.get('CF-Connecting-IP') || '0.0.0.0');
async function rateCheck(env, ip) {
  const now = nowSec();
  const { results } = await env.DB.prepare('SELECT k,l FROM rate WHERE k IN (?,?)').bind('g', ip).all();
  for (const r of results) if (r.l > now) fail('locked', 429, { retry: r.l - now });
}
async function rateFail(env, ip) {
  const now = nowSec();
  for (const [k, max] of [['g', 30], [ip, 5]]) {
    const e = await env.DB.prepare('SELECT c,t FROM rate WHERE k=?').bind(k).first();
    let c = 1, t = now; if (e && e.t >= now - 900) { c = e.c + 1; t = e.t; }
    const l = c >= max ? now + 900 : 0;
    await env.DB.prepare('INSERT INTO rate(k,c,t,l) VALUES(?,?,?,?) ON CONFLICT(k) DO UPDATE SET c=excluded.c,t=excluded.t,l=excluded.l').bind(k, c, t, l).run();
  }
  await env.DB.prepare('DELETE FROM rate WHERE t<? AND l<?').bind(now - 900, now).run();
}
const rateOk = (env, ip) => env.DB.prepare('DELETE FROM rate WHERE k=?').bind(ip).run();

/* ---------- passwords (PBKDF2) ---------- */
const hexBytes = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
async function pbkdf2(pw, iters, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iters }, key, 256));
}
async function hashPw(pw, env) {
  const iters = Math.min(100000, Math.max(1000, parseInt(env.PBKDF2_ITERS || '100000', 10) || 100000));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${iters}$${hex(salt)}$${await pbkdf2(pw, iters, salt)}`;
}
async function verifyPw(pw, stored) {
  const [alg, it, salt, h] = String(stored).split('$');
  if (alg !== 'pbkdf2' || !/^\d+$/.test(it) || !/^[a-f0-9]{32}$/.test(salt || '')) return false;
  return ctEq(await pbkdf2(pw, Math.min(100000, +it), hexBytes(salt)), h || '');
}
const userOk = (u) => /^[a-z0-9._-]{3,32}$/.test(u);
const passOk = (p) => p.length >= 10 && p.length <= 200 && /[A-Za-z؀-ۿ]/.test(p) && /\d/.test(p);

/* ---------- story validation ---------- */
const ulen = (s) => [...s].length;
function cleanText(v, max, multi, field) {
  if (v == null) return '';
  if (typeof v !== 'string') fail('invalid', 422, { field });
  v = v.replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  if (!multi) v = v.replace(/\s+/g, ' ');
  v = v.trim();
  if (ulen(v) > max) fail('too_long', 422, { field, max });
  return v;
}
async function cleanStory(s, env) {
  const b = s.b;
  if (!Number.isInteger(b) || b < -1 || b > 4) fail('invalid', 422, { field: 'b' });
  const m = typeof s.d === 'string' && s.d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) fail('invalid', 422, { field: 'd' });
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (dt.getUTCFullYear() !== +m[1] || dt.getUTCMonth() !== +m[2] - 1 || dt.getUTCDate() !== +m[3] || +m[1] < 2000 || +m[1] > 2100) fail('invalid', 422, { field: 'd' });
  const st = s.st == null ? 'pub' : s.st;
  if (st !== 'pub' && st !== 'draft') fail('invalid', 422, { field: 'st' });
  const out = { b, d: s.d, st };
  for (const [k, max, multi] of [['t', 150, false], ['x', 400, true], ['bd', 8000, true]]) {
    const src = s[k] == null ? {} : s[k];
    if (typeof src !== 'object' || Array.isArray(src)) fail('invalid', 422, { field: k });
    out[k + '_ar'] = cleanText(src.ar, max, multi, k + '_ar');
    out[k + '_en'] = cleanText(src.en, max, multi, k + '_en');
  }
  if (!out.t_ar && !out.t_en) fail('need_title', 422, { field: 't_ar' });
  const img = s.img == null ? '' : s.img;
  if (typeof img !== 'string') fail('invalid', 422, { field: 'img' });
  if (img !== '') {
    if (!ID_RE.test(img) || !(await env.DB.prepare('SELECT 1 AS x FROM images WHERE id=?').bind(img).first())) fail('invalid', 422, { field: 'img' });
  }
  out.img = img;
  return out;
}
const purgeOrphans = (env) => env.DB.prepare("DELETE FROM images WHERE created<? AND id NOT IN (SELECT img FROM news WHERE img<>'')").bind(nowSec() - 86400).run();

/* ---------- panel API ---------- */
async function adminApi(req, env, url) {
  const a = url.searchParams.get('a') || '';
  const NS = { 'Cache-Control': 'no-store' };
  const out = (d, status = 200, extra = {}) => json(d, status, { ...NS, ...extra });
  const hasUser = async () => !!(await env.DB.prepare('SELECT 1 AS x FROM users WHERE id=1').first());

  switch (a) {
    case 'state': {
      if (req.method !== 'GET') fail('method', 405);
      const s = await getSession(req, env);
      return out({ ok: true, setup: await hasUser(), auth: !!s, user: s ? s.username : null, csrf: s ? s.csrf : '',
        site: env.SITE_URL || '', maxUpload: 20971520 });
    }
    case 'setup': {
      needPost(req, url);
      const ip = await ipKey(req); await rateCheck(env, ip);
      const b = await readJson(req);
      if (await hasUser()) fail('setup_done', 409);
      const real = String(env.SETUP_TOKEN || ''), tok = String(b.token || '').trim();
      const u = String(b.user || '').trim().toLowerCase(), p = String(b.password || '');
      if (real.length < 16 || !ctEq(real, tok)) { await rateFail(env, ip); fail('bad_token', 403); }
      if (!userOk(u)) fail('bad_user', 422);
      if (!passOk(p)) fail('weak_password', 422);
      try {
        await env.DB.prepare('INSERT INTO users(id,username,hash,created) VALUES(1,?,?,?)').bind(u, await hashPw(p, env), new Date().toISOString()).run();
      } catch (e) { fail('setup_done', 409); }
      await rateOk(env, ip);
      const s = await newSession(env, u);
      return out({ ok: true, csrf: s.csrf, user: u }, 200, { 'Set-Cookie': cookieStr(s.tok, url, 43200) });
    }
    case 'login': {
      needPost(req, url);
      const ip = await ipKey(req); await rateCheck(env, ip);
      const b = await readJson(req);
      const row = await env.DB.prepare('SELECT username,hash FROM users WHERE id=1').first();
      if (!row) fail('not_setup', 409);
      const u = String(b.user || '').trim().toLowerCase(), p = String(b.password || '');
      const okPw = p.length <= 1000 && (await verifyPw(p, row.hash));
      if (!okPw || !ctEq(row.username, u)) { await rateFail(env, ip); fail('bad_login', 401); }
      await rateOk(env, ip);
      const old = getCookie(req); if (old) await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(await sha(old)).run();
      const s = await newSession(env, row.username);
      return out({ ok: true, csrf: s.csrf, user: row.username }, 200, { 'Set-Cookie': cookieStr(s.tok, url, 43200) });
    }
    case 'logout': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      await env.DB.prepare('DELETE FROM sessions WHERE id=?').bind(s.sid).run();
      return out({ ok: true }, 200, { 'Set-Cookie': cookieStr('', url, 0) });
    }
    case 'password': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      const ip = await ipKey(req); await rateCheck(env, ip);
      const b = await readJson(req);
      const row = await env.DB.prepare('SELECT hash FROM users WHERE id=1').first();
      if (!row || !(await verifyPw(String(b.old || ''), row.hash))) { await rateFail(env, ip); fail('bad_login', 401); }
      const np = String(b.new || ''); if (!passOk(np)) fail('weak_password', 422);
      await env.DB.prepare('UPDATE users SET hash=? WHERE id=1').bind(await hashPw(np, env)).run();
      await rateOk(env, ip);
      await env.DB.prepare('DELETE FROM sessions').run();
      const ns = await newSession(env, s.username);
      return out({ ok: true, csrf: ns.csrf }, 200, { 'Set-Cookie': cookieStr(ns.tok, url, 43200) });
    }
    case 'list': {
      if (req.method !== 'GET') fail('method', 405);
      await needAuth(req, env);
      const { results } = await env.DB.prepare('SELECT * FROM news ORDER BY d DESC, u DESC').all();
      return out({ ok: true, news: results.map((r) => rowToStory(r, url.origin, true)) });
    }
    case 'save': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      const b = await readJson(req);
      if (!b.story || typeof b.story !== 'object' || Array.isArray(b.story)) fail('bad_request');
      const c = await cleanStory(b.story, env);
      const id = b.story.id;
      if (id != null && id !== '' && (typeof id !== 'string' || !ID_RE.test(id))) fail('invalid', 422, { field: 'id' });
      const u = new Date().toISOString();
      let sid = id;
      if (id) {
        const r = await env.DB.prepare('UPDATE news SET b=?,d=?,st=?,t_ar=?,t_en=?,x_ar=?,x_en=?,bd_ar=?,bd_en=?,img=?,u=? WHERE id=?')
          .bind(c.b, c.d, c.st, c.t_ar, c.t_en, c.x_ar, c.x_en, c.bd_ar, c.bd_en, c.img, u, id).run();
        if (!r.meta.changes) fail('not_found', 404);
      } else {
        const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM news').first();
        if (n.n >= 500) fail('limit', 409);
        sid = rand(8);
        await env.DB.prepare('INSERT INTO news(id,b,d,st,t_ar,t_en,x_ar,x_en,bd_ar,bd_en,img,u) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(sid, c.b, c.d, c.st, c.t_ar, c.t_en, c.x_ar, c.x_en, c.bd_ar, c.bd_en, c.img, u).run();
      }
      await purgeOrphans(env);
      const row = await env.DB.prepare('SELECT * FROM news WHERE id=?').bind(sid).first();
      return out({ ok: true, story: rowToStory(row, url.origin, true) });
    }
    case 'delete': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      const b = await readJson(req);
      const id = String(b.id || ''); if (!ID_RE.test(id)) fail('invalid', 422, { field: 'id' });
      const row = await env.DB.prepare('SELECT img FROM news WHERE id=?').bind(id).first();
      if (!row) fail('not_found', 404);
      await env.DB.prepare('DELETE FROM news WHERE id=?').bind(id).run();
      if (row.img) await env.DB.prepare('DELETE FROM images WHERE id=? AND id NOT IN (SELECT img FROM news WHERE img<>\'\')').bind(row.img).run();
      return out({ ok: true });
    }
    case 'leads': {
      if (req.method !== 'GET') fail('method', 405);
      await needAuth(req, env);
      await ensureLeads(env);
      const { results } = await env.DB.prepare('SELECT * FROM leads ORDER BY created DESC LIMIT 500').all();
      return out({ ok: true, leads: results.map((r) => { let f = {}; try { f = JSON.parse(r.extra); } catch (e) {} return { id: r.id, ref: 'BB-' + r.id.slice(0, 6).toUpperCase(), created: r.created, type: r.type, name: r.name, company: r.company, phone: r.phone, email: r.email, message: r.message, f, lang: r.lang, st: r.st }; }) });
    }
    case 'lead_set': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      const b = await readJson(req);
      const id = String(b.id || ''); if (!ID_RE.test(id)) fail('invalid', 422, { field: 'id' });
      if (b.st !== 'new' && b.st !== 'done') fail('invalid', 422, { field: 'st' });
      await ensureLeads(env);
      const r = await env.DB.prepare('UPDATE leads SET st=? WHERE id=?').bind(b.st, id).run();
      if (!r.meta.changes) fail('not_found', 404);
      return out({ ok: true });
    }
    case 'lead_del': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      const b = await readJson(req);
      const id = String(b.id || ''); if (!ID_RE.test(id)) fail('invalid', 422, { field: 'id' });
      await ensureLeads(env);
      const r = await env.DB.prepare('DELETE FROM leads WHERE id=?').bind(id).run();
      if (!r.meta.changes) fail('not_found', 404);
      return out({ ok: true });
    }
    case 'upload': {
      needPost(req, url);
      const s = await needAuth(req, env); needCsrf(req, s);
      if (+(req.headers.get('Content-Length') || 0) > MAX_IMG) fail('upload_big', 413);
      const u8 = new Uint8Array(await req.arrayBuffer());
      if (u8.length === 0) fail('upload_failed');
      if (u8.length > MAX_IMG) fail('upload_big', 413);
      const mime = sniff(u8); if (!mime) fail('upload_type', 415);
      const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM images').first();
      if (n.n >= 600) fail('limit', 409);
      const id = rand(8);
      await env.DB.prepare('INSERT INTO images(id,mime,b64,size,created) VALUES(?,?,?,?,?)').bind(id, mime, toB64(u8), u8.length, nowSec()).run();
      return out({ ok: true, img: id, imgUrl: url.origin + '/img/' + id });
    }
    default:
      fail('not_found', 404);
  }
}
