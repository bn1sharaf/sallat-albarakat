(() => {
'use strict';
const API = 'api/admin';
const BR = [
  {id: -1, ar: 'المجموعة', en: 'Group'}, {id: 0, ar: 'بيتزا ان', en: 'Pizza Inn'}, {id: 1, ar: 'مستر شارك', en: 'Mr Charc'},
  {id: 2, ar: 'نشمية', en: 'Nashmiya'}, {id: 3, ar: 'د. باستا', en: 'Dr Pasta'}, {id: 4, ar: 'لي جور', en: 'Les Jours'}
];
const TR = {
 ar: {
  app: 'لوحة تحكم الأخبار', news: 'الأخبار', pass_nav: 'كلمة المرور', site: 'عرض الموقع', logout: 'خروج', lang: 'English',
  setup_t: 'إعداد لوحة التحكم', setup_p: 'أول مرة؟ أنشئ حساب المشرف. رمز الإعداد موجود داخل الملف api/config.php على الاستضافة.',
  tok: 'رمز الإعداد', user: 'اسم المستخدم', user_h: 'أحرف إنجليزية صغيرة وأرقام فقط، من 3 إلى 32', pass: 'كلمة المرور', pass_h: '10 أحرف على الأقل، وفيها حرف ورقم',
  pass2: 'تأكيد كلمة المرور', create: 'إنشاء الحساب', login_t: 'تسجيل الدخول', login: 'دخول',
  total: 'الإجمالي', pub: 'منشور', draft: 'مسودة', new: 'خبر جديد', search: 'ابحث في الأخبار', all_b: 'كل العلامات', all_s: 'كل الحالات',
  edit: 'تعديل', del: 'حذف', del_ok: 'تأكيد الحذف؟', none: 'ما فيه أخبار بعد. اضغط «خبر جديد» وابدأ.', none_f: 'ما فيه نتائج لهذا البحث.',
  back: 'رجوع', save: 'حفظ', saving: 'جاري الحفظ…', saved: 'تم الحفظ', deleted: 'تم الحذف', sure_leave: 'عندك تغييرات ما انحفظت. تبي تطلع؟',
  brand: 'العلامة', date: 'التاريخ', status: 'الحالة', title: 'العنوان', summary: 'الملخص (يظهر على البطاقة)', body: 'نص الخبر',
  ar_s: 'بالعربي', en_s: 'بالإنجليزي', sec_ar: 'النص العربي', sec_en: 'النص الإنجليزي', img: 'صورة الخبر', img_h: 'اختياري. إذا ما رفعت صورة تظهر صورة العلامة الافتراضية. JPG أو PNG أو WebP، وتتصغّر تلقائيًا قبل الرفع.',
  img_pick: 'اختر صورة', img_change: 'تغيير الصورة', img_rm: 'إزالة', img_up: 'جاري الرفع…', img_none: 'بدون صورة', preview: 'معاينة تقريبية', prev_h: 'الشكل النهائي على الموقع قد يختلف قليلًا.',
  read_more: 'اقرأ المزيد ←', pw_t: 'تغيير كلمة المرور', pw_old: 'كلمة المرور الحالية', pw_new: 'كلمة المرور الجديدة', pw_done: 'تم تغيير كلمة المرور',
  load: 'جاري التحميل…',
  leads: 'الطلبات', lead_none: 'ما وصل أي طلب بعد.', lead_none_f: 'ما فيه نتائج لهذا الفلتر.', lead_new: 'جديد', lead_done: 'تم التعامل', lead_mark: 'تم التعامل', lead_reopen: 'إعادة فتح',
  lead_all_t: 'كل الأنواع', lead_ref: 'رقم الطلب', lead_phone: 'الجوال', lead_email: 'البريد', lead_company: 'الشركة', lead_msg: 'التفاصيل',
  lt: {sale: 'عرض علامة للبيع', intl: 'جلب علامة عالمية', partner: 'اقتراح شراكة', contact: 'تواصل معنا', site: 'موقع للإيجار', quote: 'طلب عرض سعر'},
  lf: {brand: 'اسم العلامة', city: 'المدينة', country: 'بلد المنشأ', district: 'الحي', area: 'المساحة (م²)', link: 'رابط العقار', date: 'تاريخ المناسبة', guests: 'عدد الحضور', budget: 'الميزانية', brands: 'العلامات المطلوبة'},
  e: {bad_token: 'رمز الإعداد غير صحيح', bad_user: 'اسم المستخدم غير مقبول', weak_password: 'كلمة المرور ضعيفة: 10 أحرف على الأقل وفيها حرف ورقم', mismatch: 'كلمتا المرور غير متطابقتين',
   bad_login: 'اسم المستخدم أو كلمة المرور غير صحيحة', locked: 'محاولات كثيرة. حاول بعد {m} دقيقة.', setup_done: 'الإعداد تم من قبل. سجّل الدخول.', not_setup: 'لازم تنشئ الحساب أول.',
   auth_required: 'انتهت الجلسة. سجّل الدخول من جديد.', bad_csrf: 'انتهت صلاحية الصفحة. أعد تحميلها وحاول مرة ثانية.', bad_origin: 'طلب مرفوض.',
   invalid: 'في حقل بياناته غير صحيحة.', too_long: 'النص أطول من المسموح ({max} حرف).', need_title: 'اكتب عنوان الخبر بالعربي أو بالإنجليزي.', not_found: 'العنصر غير موجود.',
   limit: 'وصلت الحد الأقصى المسموح.', upload_big: 'الصورة كبيرة جدًا حتى بعد الضغط. جرّب صورة أصغر.', upload_type: 'نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP.', upload_dims: 'أبعاد الصورة كبيرة جدًا.',
   upload_failed: 'فشل رفع الصورة.', server: 'خطأ في الخادم.', network: 'تعذّر الاتصال بالخادم.', too_big: 'الطلب كبير جدًا.', bad_request: 'طلب غير صحيح.', method: 'طلب غير صحيح.'}
 },
 en: {
  app: 'News control panel', news: 'News', pass_nav: 'Password', site: 'View site', logout: 'Sign out', lang: 'العربية',
  setup_t: 'Set up the control panel', setup_p: 'First time? Create the admin account. The setup code is inside api/config.php on the hosting.',
  tok: 'Setup code', user: 'Username', user_h: 'Lowercase English letters and digits only, 3 to 32', pass: 'Password', pass_h: 'At least 10 characters, with a letter and a digit',
  pass2: 'Confirm password', create: 'Create account', login_t: 'Sign in', login: 'Sign in',
  total: 'Total', pub: 'Published', draft: 'Draft', new: 'New story', search: 'Search stories', all_b: 'All brands', all_s: 'All statuses',
  edit: 'Edit', del: 'Delete', del_ok: 'Confirm delete?', none: 'No stories yet. Press “New story” to start.', none_f: 'Nothing matches this search.',
  back: 'Back', save: 'Save', saving: 'Saving…', saved: 'Saved', deleted: 'Deleted', sure_leave: 'You have unsaved changes. Leave anyway?',
  brand: 'Brand', date: 'Date', status: 'Status', title: 'Title', summary: 'Summary (shown on the card)', body: 'Story text',
  ar_s: 'Arabic', en_s: 'English', sec_ar: 'Arabic text', sec_en: 'English text', img: 'Story image', img_h: 'Optional. Without one the brand default image is used. JPG, PNG or WebP, resized automatically before upload.',
  img_pick: 'Choose image', img_change: 'Change image', img_rm: 'Remove', img_up: 'Uploading…', img_none: 'No image', preview: 'Approximate preview', prev_h: 'The final look on the website may differ slightly.',
  read_more: 'Read more →', pw_t: 'Change password', pw_old: 'Current password', pw_new: 'New password', pw_done: 'Password changed',
  load: 'Loading…',
  leads: 'Requests', lead_none: 'No requests yet.', lead_none_f: 'Nothing matches this filter.', lead_new: 'New', lead_done: 'Handled', lead_mark: 'Mark handled', lead_reopen: 'Reopen',
  lead_all_t: 'All types', lead_ref: 'Reference', lead_phone: 'Mobile', lead_email: 'Email', lead_company: 'Company', lead_msg: 'Details',
  lt: {sale: 'Brand for sale', intl: 'International brand', partner: 'Partnership', contact: 'Contact us', site: 'Site for rent', quote: 'Quote request'},
  lf: {brand: 'Brand', city: 'City', country: 'Country of origin', district: 'District', area: 'Area (m²)', link: 'Property link', date: 'Event date', guests: 'Guests', budget: 'Budget', brands: 'Brands required'},
  e: {bad_token: 'The setup code is wrong', bad_user: 'That username is not allowed', weak_password: 'Weak password: at least 10 characters, with a letter and a digit', mismatch: 'The passwords do not match',
   bad_login: 'Wrong username or password', locked: 'Too many attempts. Try again in {m} min.', setup_done: 'Setup was already done. Sign in.', not_setup: 'Create the account first.',
   auth_required: 'Session ended. Please sign in again.', bad_csrf: 'This page expired. Reload it and try again.', bad_origin: 'Request refused.',
   invalid: 'One of the fields is not valid.', too_long: 'Text is too long (max {max} characters).', need_title: 'Write a title in Arabic or English.', not_found: 'Item not found.',
   limit: 'Limit reached.', upload_big: 'The image is still too large after compression. Try a smaller one.', upload_type: 'Unsupported image type. Use JPG, PNG or WebP.', upload_dims: 'The image dimensions are too large.',
   upload_failed: 'Image upload failed.', server: 'Server error.', network: 'Could not reach the server.', too_big: 'Request too large.', bad_request: 'Bad request.', method: 'Bad request.'}
 }
};
const S = {lang: 'ar', csrf: '', setup: false, auth: false, user: '', site: '', maxUpload: 5242880, news: [], view: 'list', leads: [], lf: {s: 'all', t: 'all'}, f: {q: '', b: 'all', s: 'all'}, ed: null, dirty: false, pvLang: 'ar', busy: false, ready: false};
try { const l = localStorage.getItem('bbl'); if (l === 'en' || l === 'ar') S.lang = l; } catch (e) {}
const T = k => TR[S.lang][k];
const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? o[k] : ''));
const root = document.getElementById('root'), toastEl = document.getElementById('toast');

/* ---------- tiny DOM helper (no innerHTML: all text is set as text) ---------- */
function add(e, kids) { for (const k of kids) { if (k == null || k === false) continue; if (Array.isArray(k)) add(e, k); else e.append(k.nodeType ? k : document.createTextNode(String(k))); } }
function h(tag, props, ...kids) {
  const e = document.createElement(tag); let val;
  for (const k in (props || {})) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (k === 'value') val = v;
    else if (k === 'disabled' || k === 'checked' || k === 'selected') e[k] = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); if (val !== undefined) e.value = val; return e;
}
function toast(msg, err) { const d = h('div', {class: err ? 'err' : ''}, msg); toastEl.replaceChildren(d); setTimeout(() => { if (d.parentNode) d.remove(); }, 3500); }
const brName = (id, l) => (BR.find(b => b.id === id) || BR[0])[l || S.lang];
const pickT = (o, l) => (o && (o[l || S.lang] || o.en || o.ar)) || '';
const fmtDate = (d, l) => { try { return new Date(d + 'T00:00:00').toLocaleDateString(l === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {day: 'numeric', month: 'short', year: 'numeric'}); } catch (e) { return d; } };
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function errMsg(e) {
  const code = e && e.code || 'server', m = TR[S.lang].e[code] || TR[S.lang].e.server;
  return fmt(m, {m: Math.max(1, Math.ceil(((e && e.retry) || 60) / 60)), max: e && e.max, mb: Math.round(S.maxUpload / 1048576)});
}

/* ---------- API ---------- */
async function api(a, opt) {
  opt = opt || {};
  const init = {method: opt.body !== undefined || opt.form || opt.raw ? 'POST' : 'GET', credentials: 'same-origin', headers: {'X-CSRF-Token': S.csrf}};
  if (opt.raw) { init.method = 'POST'; init.headers['Content-Type'] = opt.raw.type; init.body = opt.raw; } else if (opt.form) init.body = opt.form; else if (opt.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opt.body); }
  let r, j;
  try { r = await fetch(API + '?a=' + a, init); j = await r.json(); } catch (e) { const x = new Error('network'); x.code = 'network'; throw x; }
  if (!j || j.ok !== true) {
    const x = new Error(j && j.error || 'server'); x.code = (j && j.error) || 'server'; x.field = j && j.field; x.max = j && j.max; x.retry = j && j.retry;
    if (x.code === 'auth_required' && S.auth) { S.auth = false; render(); }
    throw x;
  }
  return j;
}
async function loadState() {
  const j = await api('state');
  Object.assign(S, {setup: j.setup, auth: j.auth, user: j.user || '', csrf: j.csrf, site: j.site || '', maxUpload: j.maxUpload || S.maxUpload, ready: true});
}
async function loadNews() { S.news = (await api('list')).news; try { S.leads = (await api('leads')).leads; } catch (e) { S.leads = []; } }

/* ---------- image: shrink in the browser (max 1600px, under ~900 KB) before upload ---------- */
async function shrink(file) {
  const bad = c => { const x = new Error(c); x.code = c; return x; };
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw bad('upload_type');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(bad('upload_type')); i.src = url; });
    const w = img.naturalWidth, hh = img.naturalHeight;
    if (!w || !hh || w * hh > 60e6) throw bad('upload_type');
    const sc = Math.min(1, 1600 / Math.max(w, hh)), cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(hh * sc));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, cw, ch);
    const toB = (type, q) => new Promise(r => c.toBlob(r, type, q));
    let b = await toB('image/webp', 0.85);
    if (!b || b.type !== 'image/webp') {
      g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'source-over';
      b = await toB('image/jpeg', 0.85);
    }
    for (let q = 0.75; b && b.size > 900000 && q > 0.3; q -= 0.1) b = await toB(b.type, q);
    if (!b) throw bad('upload_failed');
    if (b.size > 1000000) throw bad('upload_big');
    return b;
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- pieces ---------- */
const logo = cls => h('img', {class: cls || 'lg', src: 'logo.png', alt: 'Blessings Basket'});
const field = (label, input, hint, extra) => h('label', {class: 'fld'}, h('span', {class: 'lb'}, label), input, hint ? h('small', {class: 'hint'}, hint) : null, extra);
function setLang(l) { S.lang = l; try { localStorage.setItem('bbl', l); } catch (e) {} render(); }
const langBtn = cls => h('button', {class: cls || 'btn sm', type: 'button', onclick: () => setLang(S.lang === 'ar' ? 'en' : 'ar')}, T('lang'));

function authCard(title, sub, form, errEl) {
  return h('div', {class: 'auth'}, h('div', {class: 'ac'}, logo(), h('h1', null, title), h('p', {class: 'sub'}, sub), form, errEl, h('div', {class: 'tl'}, langBtn())));
}
async function submitGuard(btn, er, fn) {
  if (S.busy) return; S.busy = true; btn.disabled = true; er.textContent = '';
  try { await fn(); } catch (e) { er.textContent = errMsg(e); if (e.code === 'bad_csrf') loadState().catch(() => {}); } finally { S.busy = false; btn.disabled = false; }
}

function setupView() {
  const er = h('p', {class: 'er', role: 'alert'});
  const tok = h('input', {type: 'password', autocomplete: 'off', class: 'ltr', required: true});
  const us = h('input', {type: 'text', autocomplete: 'username', class: 'ltr', required: true, autocapitalize: 'none', spellcheck: 'false'});
  const p1 = h('input', {type: 'password', autocomplete: 'new-password', class: 'ltr', required: true});
  const p2 = h('input', {type: 'password', autocomplete: 'new-password', class: 'ltr', required: true});
  const btn = h('button', {class: 'btn pr', type: 'submit'}, T('create'));
  const form = h('form', {onsubmit: ev => { ev.preventDefault(); submitGuard(btn, er, async () => {
    if (p1.value !== p2.value) { const x = new Error('mismatch'); x.code = 'mismatch'; throw x; }
    const j = await api('setup', {body: {token: tok.value.trim(), user: us.value, password: p1.value}});
    S.csrf = j.csrf; S.auth = true; S.setup = true; S.user = j.user; await loadNews(); S.view = 'list'; render();
  }); }}, field(T('tok'), tok), field(T('user'), us, T('user_h')), field(T('pass'), p1, T('pass_h')), field(T('pass2'), p2), btn);
  return authCard(T('setup_t'), T('setup_p'), form, er);
}
function loginView() {
  const er = h('p', {class: 'er', role: 'alert'});
  const us = h('input', {type: 'text', autocomplete: 'username', class: 'ltr', required: true, autocapitalize: 'none', spellcheck: 'false'});
  const pw = h('input', {type: 'password', autocomplete: 'current-password', class: 'ltr', required: true});
  const btn = h('button', {class: 'btn pr', type: 'submit'}, T('login'));
  const form = h('form', {onsubmit: ev => { ev.preventDefault(); submitGuard(btn, er, async () => {
    const j = await api('login', {body: {user: us.value, password: pw.value}});
    S.csrf = j.csrf; S.auth = true; S.user = j.user; await loadNews(); S.view = 'list'; render();
  }); }}, field(T('user'), us), field(T('pass'), pw), btn);
  return authCard(T('login_t'), T('app'), form, er);
}

function shell(main) {
  const nav = (id, label) => h('button', {class: 'nv', type: 'button', 'aria-current': S.view === id || (id === 'list' && S.view === 'edit') ? 'page' : null, onclick: () => go(id)}, label);
  const side = h('aside', {class: 'sb'}, h('div', {class: 'brand'}, logo('')), h('h2', null, T('app')),
    nav('list', T('news')), nav('leads', T('leads') + (S.leads.some(l => l.st === 'new') ? ' (' + S.leads.filter(l => l.st === 'new').length + ')' : '')), nav('pass', T('pass_nav')),
    S.site ? h('a', {class: 'nv', href: S.site, target: '_blank', rel: 'noopener'}, T('site') + ' ↗') : null,
    h('div', {class: 'sp'}), h('div', {class: 'who'}, S.user), langBtn('btn sm gh'),
    h('button', {class: 'btn sm gh', type: 'button', onclick: async () => { try { await api('logout', {body: {}}); } catch (e) {} S.auth = false; S.news = []; await loadState().catch(() => {}); render(); }}, T('logout')));
  return h('div', {class: 'shell'}, side, h('main', {class: 'main'}, main));
}
function go(v) {
  if (S.view === 'edit' && S.dirty && !confirm(T('sure_leave'))) return;
  S.view = v; S.ed = null; S.dirty = false; render();
}

/* ---------- list ---------- */
function listView() {
  const q = S.f.q.trim().toLowerCase();
  const rows = S.news.filter(n => (S.f.b === 'all' || n.b === +S.f.b) && (S.f.s === 'all' || n.st === S.f.s) && (!q || JSON.stringify([n.t, n.x]).toLowerCase().includes(q)));
  const pb = S.news.filter(n => n.st === 'pub').length;
  const list = h('ul', {class: 'list'});
  const fill = () => {
    const r = S.news.filter(n => (S.f.b === 'all' || n.b === +S.f.b) && (S.f.s === 'all' || n.st === S.f.s) && (!S.f.q.trim() || JSON.stringify([n.t, n.x]).toLowerCase().includes(S.f.q.trim().toLowerCase())));
    list.replaceChildren(...(r.length ? r.map(rowItem) : [h('li', {class: 'empty'}, S.news.length ? T('none_f') : T('none'))]));
  };
  const sel = (opts, cur, on) => { const s = h('select', {onchange: e => on(e.target.value)}, opts.map(([v, l]) => h('option', {value: v}, l))); s.value = String(cur); return s; };
  const view = h('div', null,
    h('div', {class: 'top'}, h('h1', null, T('news')), h('button', {class: 'btn pr', type: 'button', onclick: () => { S.ed = blank(); S.dirty = false; S.view = 'edit'; render(); }}, '+ ' + T('new'))),
    h('div', {class: 'stats'}, stat(S.news.length, T('total')), stat(pb, T('pub')), stat(S.news.length - pb, T('draft'))),
    h('div', {class: 'filters'},
      h('input', {type: 'search', placeholder: T('search'), value: S.f.q, oninput: e => { S.f.q = e.target.value; fill(); }}),
      sel([['all', T('all_b')], ...BR.map(b => [b.id, b[S.lang]])], S.f.b, v => { S.f.b = v; fill(); }),
      sel([['all', T('all_s')], ['pub', T('pub')], ['draft', T('draft')]], S.f.s, v => { S.f.s = v; fill(); })),
    list);
  fill(); void rows; return view;
}
const stat = (n, l) => h('div', {class: 'stat'}, h('b', null, n), h('span', null, l));
function rowItem(n) {
  const cls = n.b < 0 ? 'sg' : 's' + n.b;
  const del = h('button', {class: 'btn sm dg', type: 'button'}, T('del'));
  let t;
  del.onclick = async () => {
    if (!del.classList.contains('cf')) { del.classList.add('cf'); del.textContent = T('del_ok'); t = setTimeout(() => { del.classList.remove('cf'); del.textContent = T('del'); }, 3500); return; }
    clearTimeout(t); del.disabled = true;
    try { await api('delete', {body: {id: n.id}}); S.news = S.news.filter(x => x.id !== n.id); toast(T('deleted')); render(); } catch (e) { toast(errMsg(e), true); del.disabled = false; }
  };
  return h('li', {class: 'it'},
    h('div', {class: 'th ' + cls}, n.imgUrl ? h('img', {src: n.imgUrl, alt: ''}) : brName(n.b)),
    h('div', null, h('div', {class: 'ti'}, pickT(n.t) || '—'), h('div', {class: 'mt'}, h('span', null, brName(n.b)), h('span', null, '·'), h('span', null, fmtDate(n.d, S.lang)), h('span', {class: 'chip ' + (n.st === 'pub' ? 'pb' : 'dr')}, n.st === 'pub' ? T('pub') : T('draft')))),
    h('div', {class: 'ac2'}, h('button', {class: 'btn sm', type: 'button', onclick: () => { S.ed = JSON.parse(JSON.stringify(n)); S.dirty = false; S.view = 'edit'; render(); }}, T('edit')), del));
}

/* ---------- editor ---------- */
const blank = () => ({id: '', b: -1, d: today(), st: 'pub', t: {ar: '', en: ''}, x: {ar: '', en: ''}, bd: {ar: '', en: ''}, img: '', imgUrl: ''});
function previewCard(s, l) {
  const cls = s.b < 0 ? 'sg' : 's' + s.b;
  return h('div', {class: 'nc ' + cls, dir: l === 'ar' ? 'rtl' : 'ltr'},
    h('div', {class: 'im'}, s.imgUrl ? h('img', {src: s.imgUrl, alt: ''}) : h('span', null, brName(s.b, l))),
    h('div', {class: 'tx'}, h('div', {class: 'mt'}, h('span', {class: 'pill'}, brName(s.b, l)), h('span', null, fmtDate(s.d, l))),
      h('h5', null, pickT(s.t, l) || '…'), h('p', null, pickT(s.x, l)), h('span', {class: 'go'}, TR[l].read_more)));
}
function editView() {
  const s = S.ed, mb = Math.round(S.maxUpload / 1048576);
  const pvBox = h('div'), tabs = h('div', {class: 'tabs'});
  const paintPv = () => { pvBox.replaceChildren(previewCard(s, S.pvLang)); tabs.replaceChildren(...['ar', 'en'].map(l => h('button', {type: 'button', 'aria-pressed': S.pvLang === l, onclick: () => { S.pvLang = l; paintPv(); }}, l === 'ar' ? 'AR' : 'EN'))); };
  const touch = () => { S.dirty = true; paintPv(); };
  const txt = (key, lang, max, multi, rows) => {
    const el = multi ? h('textarea', {rows: rows || 3, maxlength: max, dir: lang === 'ar' ? 'rtl' : 'ltr', id: 'f_' + key + '_' + lang}) : h('input', {type: 'text', maxlength: max, dir: lang === 'ar' ? 'rtl' : 'ltr', id: 'f_' + key + '_' + lang});
    el.value = s[key][lang];
    const cnt = h('small', {class: 'cnt'}, s[key][lang].length + ' / ' + max);
    el.addEventListener('input', () => { s[key][lang] = el.value; cnt.textContent = el.value.length + ' / ' + max; el.classList.remove('bad'); touch(); });
    return field(T(key === 't' ? 'title' : key === 'x' ? 'summary' : 'body') + ' (' + T(lang + '_s') + ')', el, null, multi ? cnt : null);
  };
  const brand = h('select', {id: 'f_b', onchange: e => { s.b = +e.target.value; touch(); }}, BR.map(b => h('option', {value: b.id}, b[S.lang]))); brand.value = String(s.b);
  const date = h('input', {type: 'date', id: 'f_d', value: s.d, onchange: e => { s.d = e.target.value || today(); touch(); }});
  const stat_ = h('select', {id: 'f_s', onchange: e => { s.st = e.target.value; S.dirty = true; }}, h('option', {value: 'pub'}, T('pub')), h('option', {value: 'draft'}, T('draft'))); stat_.value = s.st;
  const er = h('p', {class: 'er', role: 'alert'});
  const file = h('input', {type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true});
  const imgPv = h('div', {class: 'pv'}), pick = h('button', {class: 'btn sm', type: 'button', onclick: () => file.click()}), rm = h('button', {class: 'btn sm dg', type: 'button', onclick: () => { s.img = ''; s.imgUrl = ''; paintImg(); touch(); }}, T('img_rm'));
  const paintImg = () => { imgPv.replaceChildren(s.imgUrl ? h('img', {src: s.imgUrl, alt: ''}) : T('img_none')); pick.textContent = s.imgUrl ? T('img_change') : T('img_pick'); rm.hidden = !s.imgUrl; };
  file.addEventListener('change', async () => {
    const f = file.files[0]; file.value = ''; if (!f) return; er.textContent = '';
    if (f.size > S.maxUpload) { er.textContent = errMsg({code: 'upload_big'}); return; }
    pick.disabled = true; pick.textContent = T('img_up');
    try { const blob = await shrink(f); const j = await api('upload', {raw: blob}); s.img = j.img; s.imgUrl = j.imgUrl; touch(); }
    catch (e) { er.textContent = errMsg(e); } finally { pick.disabled = false; paintImg(); }
  });
  const save = h('button', {class: 'btn pr', type: 'button'}, T('save'));
  save.onclick = async () => {
    if (S.busy) return; er.textContent = '';
    if (!s.t.ar.trim() && !s.t.en.trim()) { er.textContent = errMsg({code: 'need_title'}); const el = document.getElementById('f_t_ar'); if (el) { el.classList.add('bad'); el.focus(); } return; }
    S.busy = true; save.disabled = true; save.textContent = T('saving');
    try {
      const j = await api('save', {body: {story: {id: s.id || undefined, b: s.b, d: s.d, st: s.st, t: s.t, x: s.x, bd: s.bd, img: s.img}}});
      const i = S.news.findIndex(n => n.id === j.story.id); if (i >= 0) S.news[i] = j.story; else S.news.push(j.story);
      S.news.sort((a, b) => b.d.localeCompare(a.d) || String(b.u).localeCompare(String(a.u)));
      S.dirty = false; S.ed = null; S.view = 'list'; toast(T('saved')); render();
    } catch (e) {
      er.textContent = errMsg(e); if (e.field) { const el = document.getElementById('f_' + e.field); if (el) { el.classList.add('bad'); el.focus(); } }
      if (e.code === 'bad_csrf') loadState().catch(() => {});
    } finally { S.busy = false; save.disabled = false; save.textContent = T('save'); }
  };
  paintImg(); paintPv();
  return h('div', null,
    h('div', {class: 'top'}, h('h1', null, s.id ? T('edit') : T('new')), h('div', {class: 'row'}, h('button', {class: 'btn', type: 'button', onclick: () => go('list')}, T('back')), save)),
    h('div', {class: 'ed'},
      h('div', {class: 'fm'},
        h('div', {class: 'g2'}, field(T('brand'), brand), field(T('date'), date)),
        field(T('status'), stat_),
        h('div', {class: 'sec'}, T('sec_ar')), txt('t', 'ar', 150, false), txt('x', 'ar', 400, true, 3), txt('bd', 'ar', 8000, true, 8),
        h('div', {class: 'sec'}, T('sec_en')), txt('t', 'en', 150, false), txt('x', 'en', 400, true, 3), txt('bd', 'en', 8000, true, 8),
        h('div', {class: 'sec'}, T('img')), h('div', {class: 'imgb'}, imgPv, h('div', {class: 'row'}, pick, rm, file)), h('small', {class: 'hint'}, fmt(T('img_h'), {mb})),
        er),
      h('div', {class: 'pvw'}, h('div', {class: 'row'}, h('b', null, T('preview')), tabs), pvBox, h('small', null, T('prev_h')))));
}

/* ---------- requests (partnership / quote form) ---------- */
function leadCard(l) {
  const rows = [];
  const add2 = (k, v, href) => { if (v) rows.push(h('div', {class: 'lr'}, h('span', null, k), href ? h('a', {href, dir: 'ltr'}, v) : h('b', null, v))); };
  add2(T('lead_phone'), l.phone, 'tel:' + l.phone.replace(/[^0-9+]/g, ''));
  add2(T('lead_email'), l.email, l.email ? 'mailto:' + l.email : '');
  add2(T('lead_company'), l.company);
  for (const k of Object.keys(l.f || {})) {
    const v = k === 'brands' ? l.f[k].map(i => brName(i)).join('، ') : String(l.f[k]);
    if (k === 'link') add2(T('lf')[k], v, /^https?:\/\//i.test(v) ? v : ''); else add2(T('lf')[k] || k, v);
  }
  const st = h('button', {class: 'btn sm', type: 'button'}, l.st === 'new' ? T('lead_mark') : T('lead_reopen'));
  st.onclick = async () => { st.disabled = true; try { const n = l.st === 'new' ? 'done' : 'new'; await api('lead_set', {body: {id: l.id, st: n}}); l.st = n; render(); } catch (e) { toast(errMsg(e), true); st.disabled = false; } };
  const del = h('button', {class: 'btn sm dg', type: 'button'}, T('del')); let t;
  del.onclick = async () => {
    if (!del.classList.contains('cf')) { del.classList.add('cf'); del.textContent = T('del_ok'); t = setTimeout(() => { del.classList.remove('cf'); del.textContent = T('del'); }, 3500); return; }
    clearTimeout(t); del.disabled = true;
    try { await api('lead_del', {body: {id: l.id}}); S.leads = S.leads.filter(x => x.id !== l.id); toast(T('deleted')); render(); } catch (e) { toast(errMsg(e), true); del.disabled = false; }
  };
  const when = new Date(l.created * 1000).toLocaleString(S.lang === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-GB', {dateStyle: 'medium', timeStyle: 'short'});
  return h('li', {class: 'lc' + (l.st === 'new' ? ' nw' : '')},
    h('div', {class: 'lh'}, h('b', null, l.name), h('span', {class: 'chip ' + (l.st === 'new' ? 'dr' : 'pb')}, l.st === 'new' ? T('lead_new') : T('lead_done')),
      h('span', {class: 'chip'}, T('lt')[l.type] || l.type), h('small', null, T('lead_ref') + ' ' + l.ref + ' · ' + when)),
    h('div', {class: 'lg2'}, rows),
    l.message ? h('p', {class: 'lm'}, l.message) : null,
    h('div', {class: 'ac2'}, st, del));
}
function leadsView() {
  const list = h('ul', {class: 'list'});
  const fill = () => {
    const r = S.leads.filter(l => (S.lf.s === 'all' || l.st === S.lf.s) && (S.lf.t === 'all' || l.type === S.lf.t));
    list.replaceChildren(...(r.length ? r.map(leadCard) : [h('li', {class: 'empty'}, S.leads.length ? T('lead_none_f') : T('lead_none'))]));
  };
  const sel = (opts, cur, on) => { const s = h('select', {onchange: e => on(e.target.value)}, opts.map(([v, l]) => h('option', {value: v}, l))); s.value = String(cur); return s; };
  const nw = S.leads.filter(l => l.st === 'new').length;
  const view = h('div', null,
    h('div', {class: 'top'}, h('h1', null, T('leads'))),
    h('div', {class: 'stats'}, stat(S.leads.length, T('total')), stat(nw, T('lead_new')), stat(S.leads.length - nw, T('lead_done'))),
    h('div', {class: 'filters'},
      sel([['all', T('all_s')], ['new', T('lead_new')], ['done', T('lead_done')]], S.lf.s, v => { S.lf.s = v; fill(); }),
      sel([['all', T('lead_all_t')], ...Object.keys(T('lt')).map(k => [k, T('lt')[k]])], S.lf.t, v => { S.lf.t = v; fill(); })),
    list);
  fill(); return view;
}

/* ---------- password ---------- */
function passView() {
  const er = h('p', {class: 'er', role: 'alert'});
  const o = h('input', {type: 'password', autocomplete: 'current-password', class: 'ltr', required: true});
  const n1 = h('input', {type: 'password', autocomplete: 'new-password', class: 'ltr', required: true});
  const n2 = h('input', {type: 'password', autocomplete: 'new-password', class: 'ltr', required: true});
  const btn = h('button', {class: 'btn pr', type: 'submit'}, T('save'));
  const form = h('form', {class: 'pf', onsubmit: ev => { ev.preventDefault(); submitGuard(btn, er, async () => {
    if (n1.value !== n2.value) { const x = new Error('mismatch'); x.code = 'mismatch'; throw x; }
    const j = await api('password', {body: {old: o.value, new: n1.value}}); S.csrf = j.csrf; o.value = n1.value = n2.value = ''; toast(T('pw_done'));
  }); }}, field(T('pw_old'), o), field(T('pass'), n1, T('pass_h')), field(T('pass2'), n2), btn, er);
  return h('div', null, h('div', {class: 'top'}, h('h1', null, T('pw_t'))), form);
}

/* ---------- main ---------- */
function render() {
  document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = T('app') + ' | Blessings Basket';
  let v;
  if (!S.ready) v = h('p', {class: 'boot'}, T('load'));
  else if (!S.setup) v = setupView();
  else if (!S.auth) v = loginView();
  else v = shell(S.view === 'edit' && S.ed ? editView() : S.view === 'pass' ? passView() : S.view === 'leads' ? leadsView() : listView());
  root.replaceChildren(v);
}
addEventListener('beforeunload', e => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });
(async () => {
  render();
  try { await loadState(); if (S.auth) await loadNews(); } catch (e) { toast(errMsg(e), true); S.ready = true; }
  render();
})();
})();
