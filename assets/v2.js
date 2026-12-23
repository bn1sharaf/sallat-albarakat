/* Blessings Basket — scroll-driven brand worlds (WebGL scenes + shader transitions + Lenis + GSAP).
   Pattern adapted from a reference scroll site: one fixed canvas, one scene per section,
   shader transitions between scenes, text blocks scrubbed by scroll, smooth wheel scrolling. */
import * as THREE from 'three';

const root = document.documentElement;
const { gsap, ScrollTrigger, CustomEase, Lenis } = window;

const Q = new URLSearchParams(location.search);
const isTouch = matchMedia('(hover: none)').matches;
const isMobile = innerWidth < 744;
const W = { w: innerWidth, h: innerHeight };
const V3 = THREE.Vector3, V2 = THREE.Vector2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const map = (v, a, b, c, d) => c + (v - a) * (d - c) / (b - a);
const ramp = (p, a, b) => b <= a ? (p >= a ? 1 : 0) : clamp((p - a) / (b - a), 0, 1);
const fract = x => x - Math.floor(x);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rtl = () => root.dir === 'rtl';

function fail(e) {
  console.error('[v2] falling back to the classic layout', e);
  root.classList.remove('v2');
  try { document.querySelector('.ldr')?.remove(); } catch (_) {}
  if (window.__legacyHero) window.__legacyHero();
}

async function boot() {
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create('customInOut', 'M0,0 C0.32,0.02 0,1 1,1');
  CustomEase.create('camInOut', 'M0,0 C0.1,0 0.1,0.1 0.5,0.5 0.9,0.9 0.9,1 1,1');

  /* ---------- renderer ---------- */
  const canvas = $('#gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 1.5);
  renderer.setPixelRatio(DPR);
  renderer.setSize(W.w, W.h);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const gU = { uTime: { value: 0 }, uResolution: { value: new V2(W.w, W.h) } };
  const rtOpts = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: true };
  const makeRT = () => new THREE.WebGLRenderTarget(W.w * DPR, W.h * DPR, rtOpts);
  const pointer = { gl: new V2(), px: new V2(-1, -1), moved: false };
  addEventListener('pointermove', e => {
    pointer.gl.set(e.clientX / W.w * 2 - 1, -(e.clientY / W.h) * 2 + 1);
    pointer.px.set(e.clientX, e.clientY); pointer.moved = true;
  }, { passive: true });

  /* ---------- assets ---------- */
  const manager = new THREE.LoadingManager();
  let loadedFrac = 0;
  manager.onProgress = (u, l, t) => { loadedFrac = l / t; };
  const texLoader = new THREE.TextureLoader(manager);
  const tex = (src, o = {}) => {
    const t = texLoader.load(src);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (o.repeat) t.wrapS = t.wrapT = o.mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
    return t;
  };
  const IMt = k => tex(IM[k]);
  const A = {};
  ['pz1', 'pz2', 'pz3', 'pz4', 'pz5', 'pz6', 'mascot', 'ch1', 'ch2', 'ch3', 'ch4', 'npull', 'nt1', 'nt2', 'dp1', 'dp2', 'dpbowl',
    'lj1', 'lj2', 'lj3', 'pilogo', 'chlogo', 'nlogo', 'dplogo', 'ljlogo'].forEach(k => A[k] = IMt(k));
  A.nkpat = tex(IM.nkpat, { repeat: true });
  A.lj4 = tex(IM.lj4, { repeat: true, mirror: true });
  [0, 1, 2, 3, 4].forEach(i => { A['b' + i] = tex('assets/brand-' + i + '.jpg'); });
  A.poster = tex('assets/hero-poster.jpg');

  /* hero video as a texture: loops quietly, the poster stands in until the first frame plays */
  const vid = document.createElement('video');
  vid.src = 'assets/hero-scrub.mp4'; vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
  vid.setAttribute('playsinline', ''); vid.setAttribute('muted', '');
  const vtex = new THREE.VideoTexture(vid); vtex.colorSpace = THREE.SRGBColorSpace;
  vtex.minFilter = THREE.LinearFilter; vtex.generateMipmaps = false;
  let vidOn = false;
  const tryPlay = () => { const pr = vid.play(); if (pr && pr.catch) pr.catch(() => {}); };
  vid.addEventListener('playing', () => { vidOn = true; });
  tryPlay();
  addEventListener('pointerdown', () => { if (!vidOn) tryPlay(); }, { once: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); else tryPlay(); });

  await new Promise(r => { const t0 = performance.now(); const chk = () => (loadedFrac >= 1 || performance.now() - t0 > 6000) ? r() : setTimeout(chk, 40); chk(); });
  try { await document.fonts.ready; } catch (_) {}

  /* ---------- shared GLSL ---------- */
  const FS_VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const NOISE = `
    float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(7.1,3.3);a*=.5;}return s;}`;

  /* soft round sprites: dust, flour, petals */
  function pointsMat({ color = 0xffffff, opacity = .3, size = 1, soft = .6, fall = 0 } = {}) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uSize: { value: size }, uSoft: { value: soft }, uScale: { value: W.h * DPR / 2 }, uTime: gU.uTime, uFall: { value: fall } },
      vertexShader: `attribute float aSize;attribute vec3 aRand;uniform float uSize,uScale,uTime,uFall;
        void main(){vec3 p=position;p.y-=uFall*uTime*(.4+aRand.x*.6);p.x+=sin(uTime*.3+aRand.y*6.28)*.35;p.y+=sin(uTime*.2+aRand.x*6.28)*.25;
        p.y=mod(p.y+aRand.z,aRand.z*2.)-aRand.z;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSize*aSize*uScale/-mv.z;}`,
      fragmentShader: `uniform vec3 uColor;uniform float uOpacity,uSoft;
        void main(){float d=length(gl_PointCoord-.5)*2.;float a=1.-smoothstep(1.-uSoft,1.,d);gl_FragColor=vec4(uColor,a*uOpacity);}`
    });
  }
  function pointsGeo(n, fn) {
    const pos = new Float32Array(n * 3), size = new Float32Array(n), rand = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const o = fn(i); pos.set(o.p, i * 3); size[i] = o.s; rand.set(o.r || [rnd(), rnd(), 40], i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 3));
    return g;
  }

  /* ---------- floating card (photo with a shaped mask and a soft shadow) ---------- */
  const cardGeo = new THREE.PlaneGeometry(1, 1);
  const PAD = 1.34;
  function cardMat(texture, asp, shape, cover) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, premultipliedAlpha: true,
      uniforms: { uMap: { value: texture }, uAsp: { value: asp }, uShape: { value: shape }, uPad: { value: PAD }, uCover: { value: new V2(cover[0], cover[1]) }, uOpacity: { value: 1 }, uTime: gU.uTime, uShine: { value: 0 } },
      vertexShader: 'varying vec2 vUv;varying float vNear;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;vNear=smoothstep(.5,2.4,d)*(1.-smoothstep(30.,44.,d));}',
      fragmentShader: `uniform sampler2D uMap;uniform float uAsp,uShape,uPad,uOpacity,uTime,uShine;uniform vec2 uCover;varying vec2 vUv;varying float vNear;
        float sdRR(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
        float sd(vec2 p){vec2 b=vec2(uAsp*.5,.5);
          if(uShape<.5)return sdRR(p,b,.065);
          if(uShape<1.5)return length(p)-min(b.x,b.y);
          float R=b.x,cy=.5-R;float dc=length(p-vec2(0.,cy))-R;
          float db=sdRR(p-vec2(0.,(cy-.5)*.5),vec2(R,(cy+.5)*.5),.03);
          return p.y>cy?dc:min(dc,db);}
        void main(){vec2 p=(vUv-.5)*uPad*vec2(uAsp,1.);float d=sd(p);float aa=fwidth(d)*1.1+1e-4;
          float inside=1.-smoothstep(-aa,aa,d);
          vec2 uv=p/vec2(uAsp,1.)+.5;uv=(uv-.5)*uCover+.5;
          vec3 c=texture2D(uMap,uv).rgb;
          c+=uShine*smoothstep(.15,0.,abs(uv.x-fract(uTime*.14+.2)*1.6+.3-uv.y*.5))*.14;
          float ds=sd(p-vec2(0.,-.04));float sh=(1.-smoothstep(-.03,.11,ds))*.42;
          float a=inside*uOpacity*vNear,sa=sh*(1.-inside)*uOpacity*vNear;
          gl_FragColor=vec4(c*a,a+sa);}`
    });
  }
  /* one card = mesh + motion params */
  function makeCard(key, { shape = 0, h = 1, x = 0, y = 0, z = 0, rot = 0, spin = 0, bob = .12, bobSpeed = .5, shine = 0, opacity = 1, aspect, texKey }) {
    const t = A[texKey || key]; const im = t.image;
    const tasp = (im && im.width) ? im.width / im.height : 1;
    const asp = aspect || (shape === 1 ? 1 : tasp);
    const cover = tasp > asp ? [asp / tasp, 1] : [1, tasp / asp];
    const m = new THREE.Mesh(cardGeo, cardMat(t, asp, shape, cover));
    m.material.uniforms.uOpacity.value = opacity; m.material.uniforms.uShine.value = shine;
    m.scale.set(h * asp * PAD, h * PAD, 1);
    m.userData = { x, y, z, rot, spin, bob, bobSpeed, ph: rnd() * 6.28, h, asp };
    m.position.set(x, y, z); m.rotation.z = rot;
    return m;
  }

  /* ---------- base scene ---------- */
  class Scn {
    constructor(name) {
      this.name = name; this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(40, W.w / W.h, .1, 200);
      this.rt = makeRT(); this.p = 0; this.active = false; this.vignette = .5;
      this.sm = new V2();
    }
    smoothMouse(nd) { this.sm.lerp(pointer.gl, Math.min(1, .04 * nd)); }
    resize() { this.camera.aspect = W.w / W.h; this.camera.updateProjectionMatrix(); this.rt.setSize(W.w * DPR, W.h * DPR); this.layout && this.layout(); }
    buildScroll(layer, opts = {}) {
      const st = Object.assign({ start: 'top top+=35%', end: 'bottom top-=35%' }, opts);
      this.tw = gsap.timeline({ paused: true, scrollTrigger: { trigger: '.js-' + this.name, start: st.start, end: st.end, scrub: 1.2 } })
        .fromTo(this, { p: 0 }, { p: 1, immediateRender: false, ease: 'none', duration: 1 });
      if (layer) this.tw.set(layer, { autoAlpha: 1 }, .001).set(layer, { autoAlpha: opts.keep ? 1 : 0 }, .999);
    }
  }

  /* full-screen quad that paints the brand backdrop */
  const BG_FRAG = `uniform float uTime,uAsp,uP,uCx;uniform int uStyle;uniform vec3 uC1,uC2,uC3;uniform sampler2D uPat;varying vec2 vUv;
    ${NOISE}
    void main(){vec2 p=(vUv-.5)*vec2(uAsp,1.);vec3 col=uC1;
      if(uStyle==0){vec2 c=p-vec2(uCx,0.);float a=atan(c.y,c.x),r=length(c);
        float s=sin(a*9.+uTime*.16+uP*2.4);float rays=smoothstep(-.03,.03,s);
        col=mix(uC1,uC2,rays*.6);col+=uC3*(.22/(r+.28))*.12;col*=.82+.18*smoothstep(1.3,0.,r);}
      else if(uStyle==1){mat2 R=mat2(.7071,-.7071,.7071,.7071);vec2 q=R*(p*3.2+vec2(uTime*.16,uTime*.1+uP*1.5));
        float ck=mod(floor(q.x)+floor(q.y),2.);col=mix(uC1,uC2,ck*.7);
        float band=smoothstep(.07,0.,abs(p.y*.75+p.x*.38-.12+sin(uTime*.25)*.03));col=mix(col,uC3,band*.10);
        col*=.8+.2*smoothstep(1.4,0.,length(p));}
      else if(uStyle==2){vec2 q=p*1.7+vec2(uTime*.018,-uTime*.014+uP*.25);float m=texture2D(uPat,q).r;
        col=mix(uC1,uC2,smoothstep(.3,.62,m)*.8);
        col+=uC3*pow(max(0.,1.-length(p-vec2(uCx,-.05))*.85),2.)*.34;}
      else if(uStyle==3){vec2 q=p*1.5;float n=fbm(q+vec2(uTime*.05,uP)+fbm(q*1.6-uTime*.04));
        col=mix(uC1,uC2,smoothstep(.28,.8,n));col+=uC3*smoothstep(.6,.78,n)*.10;
        vec2 g=p*5.+vec2(uTime*.05,0.);col=mix(col,uC3,smoothstep(.0,.02,.5-abs(fract(g.x)-.5))*.0);}
      else if(uStyle==4){vec2 q=p*.85+vec2(uTime*.012,uTime*.008+uP*.1);vec3 t=texture2D(uPat,q).rgb;
        col=mix(uC1,mix(uC1,t,.55),.9);col=mix(col,uC2,smoothstep(1.2,.2,length(p-vec2(uCx,0.)))*.35);}
      else{vec2 q=p*1.05;float n=fbm(q+vec2(uTime*.035,-uTime*.028)+fbm(q*1.7+uTime*.025));
        col=mix(uC1,uC2,smoothstep(.25,.85,n));col+=uC3*pow(smoothstep(.5,.92,fbm(q*2.2-uTime*.05)),2.)*.16;}
      col*=1.-.35*smoothstep(.55,1.25,length(p*vec2(.8,1.)));
      gl_FragColor=vec4(col,1.);}`;
  function backdrop(style, c1, c2, c3, pat) {
    const m = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uTime: gU.uTime, uAsp: { value: W.w / W.h }, uP: { value: 0 }, uCx: { value: 0 }, uStyle: { value: style }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uC3: { value: new THREE.Color(c3) }, uPat: { value: pat || A.nkpat } },
      vertexShader: FS_VERT, fragmentShader: BG_FRAG
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.frustumCulled = false; mesh.renderOrder = -10; return mesh;
  }

  /* ======================= S0 — the group (video) ======================= */
  class SHero extends Scn {
    constructor() {
      super('sec-0'); this.vignette = .55;
      const sc = this.scene;
      this.mat = new THREE.MeshBasicMaterial({ map: A.poster, toneMapped: false, fog: false });
      this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
      this.plane.position.z = -10; sc.add(this.plane);
      this.dark = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        uniforms: { uK: { value: .4 } }, vertexShader: FS_VERT,
        fragmentShader: 'uniform float uK;varying vec2 vUv;void main(){float g=smoothstep(.75,.0,vUv.y);float t=smoothstep(.5,1.,vUv.y);gl_FragColor=vec4(.04,.025,.012,clamp(g*.78*uK*2.2+t*.28+uK*.25,0.,.95));}'
      }));
      this.dark.frustumCulled = false; this.dark.renderOrder = 5; sc.add(this.dark);
      const pg = pointsGeo(isMobile ? 90 : 200, () => ({ p: [rr(-9, 9), rr(-6, 6), rr(-8, 2)], s: rr(.05, .24), r: [rnd(), rnd(), 9] }));
      this.dust = new THREE.Points(pg, pointsMat({ color: 0xffd9a8, opacity: .5, soft: .9, fall: -.12 })); this.dust.frustumCulled = false; sc.add(this.dust);
      this.camZ = 8; this.layout();
    }
    layout() {
      const d = 18, vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(20)), vw = vh * (W.w / W.h);
      const va = 1600 / 900, cover = Math.max(vw / vh / va, 1) * 1.08;
      this.plane.scale.set(vh * va * cover, vh * cover, 1);
    }
    update(dt, nd) {
      this.smoothMouse(nd);
      if (vidOn && this.mat.map !== vtex) { this.mat.map = vtex; this.mat.needsUpdate = true; }
      const e = this.p * this.p * (3 - 2 * this.p);
      const c = this.camera;
      c.position.set(this.sm.x * .35, this.sm.y * .2, lerp(8, 3.2, e));
      c.lookAt(this.sm.x * .1, this.sm.y * .05, -10);
      this.dark.material.uniforms.uK.value = lerp(.35, .72, ramp(this.p, .05, .5));
      this.dust.rotation.y = gU.uTime.value * .01;
    }
  }

  /* ======================= brand scenes ======================= */
  const BR = [
    { style: 0, c: [0xB81D24, 0x8E1218, 0xFFC10E], fg: 0xFFC10E, hero: ['b0', 2, 4.5], fall: .15,
      items: [['pz1', 1, 2.0, .16, .52, 1.2, .12], ['pz2', 1, 1.5, .93, -.55, 1.0, -.1], ['pz3', 1, 1.3, .08, -.72, .4, .1], ['pz4', 1, 1.0, .95, .66, -1.2, -.08],
      ['pz5', 1, 1.9, -.55, -.78, -4, .06], ['pz6', 1, 1.2, -.5, .8, -5.5, -.05], ['mascot', 2, 2.3, .9, .08, 1.9, 0]] },
    { style: 1, c: [0x1A2DAA, 0x14238C, 0xFFFFFF], fg: 0xffffff, hero: ['b1', 0, 4.5], fall: .1,
      items: [['ch1', 0, 2.3, .14, .55, 1.3, .05], ['ch2', 0, 2.0, .94, -.5, 1.0, -.06], ['ch3', 0, 1.7, .06, -.72, .2, .05], ['ch4', 0, 1.6, .96, .66, -1.1, -.04],
      ['chlogo', 0, 1.5, -.55, .78, -4, 0], ['ch2', 0, 1.3, -.5, -.8, -5.5, 0]] },
    { style: 2, c: [0x8E3A1C, 0x7A3015, 0xFFB522], fg: 0xFFB522, hero: ['b2', 2, 4.5], fall: .12,
      items: [['npull', 0, 1.7, .18, .58, 1.1, .04], ['nt1', 0, 1.6, .93, -.55, .9, -.05], ['nt2', 0, 1.5, .08, -.72, .1, .05], ['nlogo', 0, 1.2, .94, .68, -1.0, 0],
      ['nlogo', 0, 1.0, -.55, .78, -5, 0], ['nt2', 0, 1.3, -.5, -.8, -5.5, 0]] },
    { style: 3, c: [0x2C3319, 0x3A4521, 0xD8AE4E], fg: 0xD8AE4E, hero: ['b3', 0, 4.5], fall: .35,
      items: [['dp1', 0, 2.3, .14, .55, 1.3, .05], ['dpbowl', 1, 2.0, .94, -.5, 1.0, 0], ['dp2', 0, 1.9, .06, -.72, .2, -.04], ['dplogo', 1, 1.4, .95, .66, -1.1, 0],
      ['dp1', 0, 1.4, -.55, .78, -5, 0], ['dpbowl', 1, 1.3, -.5, -.8, -5.5, 0]] },
    { style: 4, c: [0xE8D6C4, 0xD6BBA4, 0x55182A], fg: 0x8A2C46, hero: ['b4', 2, 4.5], fall: .22,
      items: [['lj1', 0, 1.6, .2, .6, 1.1, .04], ['lj2', 0, 1.5, .93, -.55, .9, -.05], ['lj3', 0, 1.5, .1, -.72, .1, .05], ['lj4', 0, 1.6, .94, .68, -1.0, 0],
      ['ljlogo', 0, 1.3, -.55, .78, -5, 0], ['lj2', 0, 1.2, -.5, -.8, -5.5, 0]] }
  ];
  class SBrand extends Scn {
    constructor(i) {
      super('sec-' + (i + 1)); this.i = i; const B = this.B = BR[i]; this.vignette = i === 4 ? .35 : .5;
      const sc = this.scene;
      this.bg = backdrop(B.style, B.c[0], B.c[1], B.c[2], i === 4 ? A.lj4 : A.nkpat); sc.add(this.bg);
      // hero photo
      const [hk, hs, hh] = B.hero; const t = A[hk]; const asp = t.image.width / t.image.height;
      this.hero = makeCard(hk, { shape: hs, h: hh, x: 3, y: 0, z: -1, bob: .1, bobSpeed: .35, shine: 1 });
      this.heroBase = hh; sc.add(this.hero);
      // floating items
      this.items = B.items.map(([k, sh, h, fx, fy, z, r]) => {
        const m = makeCard(k, { shape: sh, h, x: 0, y: 0, z, rot: (r || 0) + rr(-.08, .08), spin: sh === 1 && i === 0 ? rr(.05, .12) * (rnd() < .5 ? -1 : 1) : 0, bob: rr(.1, .22), bobSpeed: rr(.35, .7), shine: 0 });
        m.userData.fx = fx; m.userData.fy = fy; sc.add(m); return m;
      });
      // dust, flour, petals
      const col = i === 4 ? 0xf6c4cf : (B.fg || 0xffffff);
      const pg = pointsGeo(isMobile ? 70 : 150, () => ({ p: [rr(-9, 9), rr(-5, 5), rr(-7, 3)], s: rr(.04, .2), r: [rnd(), rnd(), 6] }));
      this.dust = new THREE.Points(pg, pointsMat({ color: col, opacity: i === 4 ? .5 : .38, soft: .9, fall: B.fall })); this.dust.frustumCulled = false; sc.add(this.dust);
      this.layout();
    }
    layout() {
      const asp = W.w / W.h, port = asp < .95;
      this.port = port;
      const d = 10, vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(20)), vw = vh * asp;
      this.sx = port ? .5 : clamp(asp / 1.78, .62, 1);
      const hh = this.B.hero[2];
      this.heroH = port ? vh * .5 : Math.min(hh, vh * .8);
      this.heroX = port ? 0 : .575 * Math.tan(.3491) * 7.7 * asp;
      this.heroY = port ? vh * .12 : 0;
      this.bg.material.uniforms.uAsp.value = asp;
    }
    update(dt, nd) {
      this.smoothMouse(nd);
      const side = rtl() ? -1 : 1, T = gU.uTime.value, e = this.p * this.p * (3 - 2 * this.p);
      const c = this.camera;
      c.position.set(this.sm.x * .5, this.sm.y * .32, lerp(9, 4.4, e));
      c.lookAt(this.sm.x * .15, this.sm.y * .1, -2);
      const u = this.bg.material.uniforms; u.uP.value = this.p; u.uCx.value = (this.port ? 0 : this.heroX * .1) * side;
      // hero photo: tilts toward the pointer, drifts with scroll
      const h = this.hero, hd = h.userData, k = this.heroH / hd.h;
      h.scale.set(hd.h * hd.asp * PAD * k, hd.h * PAD * k, 1);
      h.position.set(this.heroX * side, this.heroY + (this.p - .5) * -.9 + Math.sin(T * .35) * .12, -1);
      h.rotation.set(-this.sm.y * .08 + Math.sin(T * .3) * .02, this.sm.x * .14 * -1 + Math.sin(T * .27) * .03, Math.sin(T * .22) * .012);
      // floating items
      for (const m of this.items) {
        const d = m.userData, dist = 6.7 - d.z, hH = Math.tan(.3491) * dist, hW = hH * (W.w / W.h);
        m.visible = !this.port; m.position.set(d.fx * hW * side + Math.sin(T * d.bobSpeed * .7 + d.ph) * .12, d.fy * hH * (this.port ? .8 : .92) + Math.sin(T * d.bobSpeed + d.ph) * d.bob, d.z);
        m.rotation.z = d.rot + Math.sin(T * .3 + d.ph) * .05 + d.spin * T;
        m.rotation.y = this.sm.x * -.08 * (d.z > -2 ? 1 : .3);
        m.material.uniforms.uOpacity.value = d.z < -3 ? .55 : 1;
        const kk = this.port ? .55 : 1; m.scale.set(d.h * d.asp * PAD * kk, d.h * PAD * kk, 1);
      }
      this.dust.rotation.y = T * .01;
    }
  }

  /* ======================= S6 — the group, closing scene ======================= */
  class SGroup extends Scn {
    constructor() {
      super('sec-6'); this.vignette = .5;
      const sc = this.scene;
      this.bg = backdrop(5, 0x130D08, 0x2a1a0e, 0xF37A20); sc.add(this.bg);
      const logos = [['pilogo', 0, 1.1], ['chlogo', 0, 1.5], ['nlogo', 0, 1.2], ['dplogo', 1, 1.5], ['ljlogo', 0, 1.35]];
      this.logos = logos.map(([k, sh, h], i) => {
        const m = makeCard(k, { shape: sh, h, shine: 1 }); m.userData.a = i / 5 * Math.PI * 2; sc.add(m); return m;
      });
      const pg = pointsGeo(isMobile ? 100 : 220, () => ({ p: [rr(-10, 10), rr(-6, 6), rr(-8, 3)], s: rr(.04, .2), r: [rnd(), rnd(), 7] }));
      this.dust = new THREE.Points(pg, pointsMat({ color: 0xffc98f, opacity: .45, soft: .9, fall: -.1 })); this.dust.frustumCulled = false; sc.add(this.dust);
    }
    update(dt, nd) {
      this.smoothMouse(nd);
      const T = gU.uTime.value, c = this.camera, asp = W.w / W.h;
      c.position.set(this.sm.x * .4, this.sm.y * .25, lerp(9.5, 7, this.p));
      c.lookAt(0, 0, -2);
      const rx = (asp < 1 ? 2.2 : 5.4), ry = (asp < 1 ? 3.2 : 2.3);
      this.logos.forEach(m => {
        const d = m.userData, a = d.a + T * .09 + this.p * 1.6;
        m.position.set(Math.cos(a) * rx, Math.sin(a) * ry * .9, -2.5 + Math.sin(a) * 1.8);
        m.rotation.z = Math.sin(T * .3 + d.ph) * .08;
        const s = (asp < 1 ? .6 : 1);
        m.scale.set(d.h * d.asp * PAD * s, d.h * PAD * s, 1);
        m.material.uniforms.uOpacity.value = .55 + .45 * (Math.sin(a) * .5 + .5);
      });
      this.dust.rotation.y = T * .012;
    }
  }

  /* ---------- transitions (circle reveal, tilted wipe, lens ripple) ---------- */
  const PRE = 'varying vec2 vUv;uniform sampler2D uFromScene,uToScene;uniform float uProgress,uTime;uniform vec2 uResolution;float map(float v,float a,float b,float c,float d){return c+(v-a)*(d-c)/(b-a);}';
  const SH_CIRCLE = PRE + `uniform float uRevealSmoothness;uniform vec2 uOrigin;
    void main(){vec4 f=texture2D(uFromScene,vUv),t=texture2D(uToScene,vUv);float asp=uResolution.x/uResolution.y;
      vec2 co=(vUv-uOrigin)*vec2(asp,1.);float dist=length(co);float far=length(max(uOrigin,1.-uOrigin)*vec2(asp,1.));
      float rad=map(uProgress,0.,1.,-uRevealSmoothness,far+uRevealSmoothness);
      float noiseEdge=(1.-dot(f.rgb,vec3(.2125,.7154,.0721)))*.3;float rs=max(uRevealSmoothness-noiseEdge,.02);
      dist=smoothstep(rad-rs,rad+rs,dist);gl_FragColor=mix(f,t,1.-dist);}`;
  const SH_TILT = PRE + `uniform float uAngle,uLineAnimationDuration;mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
    void main(){vec3 f=texture2D(uFromScene,vUv).rgb,t=texture2D(uToScene,vUv).rgb;vec2 m=vUv;m.x=1.-m.x;m*=vec2(-1.,1.);
      float ang=map(clamp(uProgress,0.,uLineAnimationDuration),0.,uLineAnimationDuration,uAngle,0.);
      vec2 co=rot(ang)*m;float g=smoothstep(-.001,.001,co.y-uProgress);gl_FragColor=vec4(mix(f,t,1.-g),1.);}`;
  const SH_MAG = PRE + `uniform vec2 uOrigin;uniform float uRevealSmoothness,uDistortionToAmount,uDistortionExponent,uBeginUndistort,uNoiseScale,uNoiseStrength,uNoiseSpeed,
    uZoomInEndPoint,uZoomMinScale,uZoomMaxScale,uZoomRadiusEndPoint,uRippleAmplitude,uRippleSpeed,uRippleFrequency,uRippleSmoothness,uRipplePadding,uStartUnripple,uRippleStart,uRippleShakeEnd,uRippleShakeAmount;
    vec2 pinch(vec2 uv,vec2 o,float dis,float ex,float pr,float ns,float na,float nsp){vec2 p=uv-o;float a=atan(p.x,p.y);float d=sqrt(dot(p,p));
      float am=-dis-pr*map(sin((p.x+p.y)*ns+uTime*nsp),-1.,1.,0.,na);d=d*(1.+am*pow(d,ex));return o+vec2(sin(a),cos(a))*d;}
    vec2 ripple(vec2 uvs,vec2 o,float pr){vec2 r=uvs-uOrigin;r.x*=uResolution.x/uResolution.y;float rl=length(r);
      float amp=map(clamp(pr,uStartUnripple,1.),uStartUnripple,1.,uRippleAmplitude,0.)*smoothstep(0.,uRippleStart,pr);
      float sh=map(clamp(pr,0.,uRippleShakeEnd),0.,uRippleShakeEnd,uRippleShakeAmount,0.);
      vec2 f=((r/max(rl,1e-4))+o)*cos(rl*uRippleFrequency-uTime*uRippleSpeed+sh)*amp;
      float fac=1.-smoothstep(uRipplePadding,uRipplePadding+uRippleSmoothness,length(r));return mix(f,vec2(0.),fac);}
    void main(){float e=uProgress;float asp=uResolution.x/uResolution.y;float res=max(asp,1.);
      vec2 co=vUv-uOrigin;co.x*=asp;float dist=length(co);float far=length(max(uOrigin,1.-uOrigin)*vec2(asp,1.));
      float rad=map(e,0.,1.,0.,far);dist=smoothstep(rad-uRevealSmoothness*2.,rad-uRevealSmoothness,dist);
      vec2 rip=ripple(vUv,uOrigin,e);float dTo=map(clamp(e,uBeginUndistort,1.),uBeginUndistort,1.,uDistortionToAmount,0.);
      vec2 s2p=pinch(vUv,uOrigin,dTo,uDistortionExponent,1.-e,uNoiseScale,uNoiseStrength,uNoiseSpeed);
      float sc=map(clamp(e,0.,uZoomInEndPoint),0.,uZoomInEndPoint,1.,1./uZoomMaxScale);
      vec3 s1=texture2D(uFromScene,(vUv-uOrigin)*sc+uOrigin).rgb;
      vec2 z2=s2p-uOrigin;float r2=length(z2*vec2(asp,1.));float zin=map(e,0.,1.,uZoomMinScale,1.);
      float sr=map(clamp(r2,0.,rad),0.,rad*uZoomRadiusEndPoint+1e-4,zin,1.);vec2 rt=rip;z2/=min(sr,1.);rt/=min(sr,1.);z2+=uOrigin;
      vec3 s2=texture2D(uToScene,z2+rt).rgb;gl_FragColor=vec4(mix(s1,s2,1.-dist),1.);}`;
  const transMat = (frag, extra) => new THREE.ShaderMaterial({
    vertexShader: FS_VERT, fragmentShader: frag, depthTest: false, depthWrite: false,
    uniforms: Object.assign({ uFromScene: { value: null }, uToScene: { value: null }, uProgress: { value: 0 }, uTime: gU.uTime, uResolution: gU.uResolution }, extra)
  });
  class Transition {
    constructor(from, to, mat, opts = {}) {
      this.from = from; this.to = to; this.mat = mat;
      const o = Object.assign({ start: 'bottom top+=75%', end: 'top top-=75%' }, opts);
      mat.uniforms.uFromScene.value = from.rt.texture; mat.uniforms.uToScene.value = to.rt.texture;
      this.timeline = gsap.timeline({ paused: true, scrollTrigger: { trigger: '.js-' + from.name, endTrigger: '.js-' + to.name, start: o.start, end: o.end, scrub: 1.2 } });
      this.build();
    }
    build() { this.timeline.fromTo(this.mat.uniforms.uProgress, { value: 0 }, { value: 1, duration: 1, ease: 'none' }, 0); }
    get p() { return this.timeline.progress(); }
    onResize() {}
  }
  class MagTransition extends Transition {
    constructor(from, to, mat) { super(from, to, mat, { start: 'bottom top+=120%', end: 'top top-=100%' }); }
    build() {
      const d = this.dom = { m: $('.js-magnifier'), inner: $('.js-mag-inner'), cross: $('.js-mag-cross'), c1: $('.js-mag-c1'), c2: $('.js-mag-c2'), label: $('.js-mag-label') };
      this.onResize(true);
      const u = this.mat.uniforms.uProgress;
      this.timeline.fromTo(u, { value: 0 }, { value: () => this.stop, duration: .33, ease: 'sine.out' }, 0)
        .fromTo(d.m, { autoAlpha: 0 }, { autoAlpha: 1, duration: .1, ease: 'sine.out' }, 0)
        .fromTo(d.cross, { scale: 0, transformOrigin: 'center' }, { scale: 1, duration: .3, ease: 'sine.out' }, 0)
        .fromTo(d.c1, { rotate: 33, scale: 0, transformOrigin: 'center' }, { rotate: 0, scale: 1, duration: .35, ease: 'sine.out' }, 0)
        .fromTo(d.c2, { rotate: -33, scale: 0, transformOrigin: 'center' }, { rotate: 0, scale: 1, duration: .35, ease: 'sine.out' }, .05)
        .fromTo(d.label, { autoAlpha: 0 }, { autoAlpha: 1, duration: .1, ease: 'sine.out' }, .2)
        .to(d.label, { autoAlpha: 0, duration: .05, ease: 'sine.out' }, .5)
        .to(d.m, { autoAlpha: 0, duration: .1, ease: 'sine.out' }, .5)
        .to(d.m, { scale: 2, duration: .15, ease: 'sine.in' }, .5)
        .to(u, { value: 1, duration: .5, ease: 'sine.in' }, .5);
    }
    onResize(first) {
      const d = this.dom; if (!d) return;
      const layer = $('.js-ui-2'); const vis = layer.style.visibility; layer.style.visibility = 'hidden';
      d.m.style.left = (rtl() ? 29 : 71) + '%';
      const prev = gsap.getProperty(d.m, 'scale') || 1; gsap.set(d.m, { scale: 1 });
      const r = d.m.getBoundingClientRect();
      this.mat.uniforms.uOrigin.value.set(r.x / W.w, (W.h - r.y) / W.h);
      const n = d.inner.getBoundingClientRect().width;
      this.stop = W.w / W.h > 1 ? n / W.w / 2 * .78 : n / W.h / 2 * .87;
      gsap.set(d.m, { scale: prev }); layer.style.visibility = vis;
      if (!first) this.timeline.invalidate();
    }
  }

  /* ---------- cursor fluid (distorts the final image where the pointer passes) ---------- */
  class Fluid {
    constructor() {
      const res = isMobile ? 128 : 224;
      const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping };
      const asp = W.w / W.h; this.res = new V2(Math.round(res * Math.max(asp, 1)), Math.round(res / Math.min(asp, 1)));
      const mk = () => new THREE.WebGLRenderTarget(this.res.x, this.res.y, o);
      this.vel = [mk(), mk()]; this.pres = [mk(), mk()]; this.div = mk();
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.scene = new THREE.Scene(); this.scene.add(this.quad);
      const tx = { value: new V2(1 / this.res.x, 1 / this.res.y) };
      const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: 'varying vec2 vUv;uniform vec2 uTexel;' + f, uniforms: Object.assign({ uTexel: tx }, u), depthTest: false });
      this.mAdv = M('uniform sampler2D uVel;uniform float uDt;void main(){vec2 v=texture2D(uVel,vUv).xy;gl_FragColor=vec4(texture2D(uVel,vUv-v*uDt*uTexel).xy*.968,0.,1.);}', { uVel: { value: null }, uDt: { value: 1 } });
      this.mSplat = M('uniform sampler2D uVel;uniform vec2 uPoint,uForce;uniform float uRadius,uAsp;void main(){vec2 d=vUv-uPoint;d.x*=uAsp;float s=exp(-dot(d,d)/(uRadius*uRadius));gl_FragColor=vec4(texture2D(uVel,vUv).xy+uForce*s,0.,1.);}', { uVel: { value: null }, uPoint: { value: new V2() }, uForce: { value: new V2() }, uRadius: { value: .05 }, uAsp: { value: asp } });
      this.mDiv = M('uniform sampler2D uVel;void main(){float l=texture2D(uVel,vUv-vec2(uTexel.x,0.)).x,r=texture2D(uVel,vUv+vec2(uTexel.x,0.)).x,b=texture2D(uVel,vUv-vec2(0.,uTexel.y)).y,t=texture2D(uVel,vUv+vec2(0.,uTexel.y)).y;gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.);}', { uVel: { value: null } });
      this.mJac = M('uniform sampler2D uP,uDiv;void main(){float l=texture2D(uP,vUv-vec2(uTexel.x,0.)).x,r=texture2D(uP,vUv+vec2(uTexel.x,0.)).x,b=texture2D(uP,vUv-vec2(0.,uTexel.y)).x,t=texture2D(uP,vUv+vec2(0.,uTexel.y)).x;float d=texture2D(uDiv,vUv).x;gl_FragColor=vec4((l+r+b+t-d)*.25*.991,0.,0.,1.);}', { uP: { value: null }, uDiv: { value: null } });
      this.mGrad = M('uniform sampler2D uP,uVel;void main(){float l=texture2D(uP,vUv-vec2(uTexel.x,0.)).x,r=texture2D(uP,vUv+vec2(uTexel.x,0.)).x,b=texture2D(uP,vUv-vec2(0.,uTexel.y)).x,t=texture2D(uP,vUv+vec2(0.,uTexel.y)).x;gl_FragColor=vec4(texture2D(uVel,vUv).xy-.5*vec2(r-l,t-b),0.,1.);}', { uP: { value: null }, uVel: { value: null } });
      this.last = new V2(-1, -1);
    }
    pass(m, t) { this.quad.material = m; renderer.setRenderTarget(t); renderer.render(this.scene, this.cam); }
    swap(a) { const t = a[0]; a[0] = a[1]; a[1] = t; }
    update(nd) {
      this.mAdv.uniforms.uVel.value = this.vel[0].texture; this.mAdv.uniforms.uDt.value = nd; this.pass(this.mAdv, this.vel[1]); this.swap(this.vel);
      if (pointer.moved && this.last.x >= 0) {
        const dx = (pointer.px.x - this.last.x) / W.w, dy = -(pointer.px.y - this.last.y) / W.h;
        if (Math.abs(dx) + Math.abs(dy) > 0) {
          const u = this.mSplat.uniforms; u.uVel.value = this.vel[0].texture; u.uPoint.value.set(pointer.px.x / W.w, 1 - pointer.px.y / W.h); u.uForce.value.set(dx * 500, dy * 500);
          this.pass(this.mSplat, this.vel[1]); this.swap(this.vel);
        }
      }
      if (pointer.px.x >= 0) this.last.copy(pointer.px);
      pointer.moved = false;
      this.mDiv.uniforms.uVel.value = this.vel[0].texture; this.pass(this.mDiv, this.div);
      this.mJac.uniforms.uDiv.value = this.div.texture;
      for (let i = 0; i < 8; i++) { this.mJac.uniforms.uP.value = this.pres[0].texture; this.pass(this.mJac, this.pres[1]); this.swap(this.pres); }
      this.mGrad.uniforms.uP.value = this.pres[0].texture; this.mGrad.uniforms.uVel.value = this.vel[0].texture; this.pass(this.mGrad, this.vel[1]); this.swap(this.vel);
    }
    get texture() { return this.vel[0].texture; }
  }

  /* ---------- final pass: fluid warp + chromatic aberration + vignette + grain ---------- */
  const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: FS_VERT, depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, tFluid: { value: null }, uTime: gU.uTime, uResolution: gU.uResolution, uVignette: { value: .5 }, uVigColor: { value: new THREE.Color(0x0e0907) }, uGrain: { value: .06 }, uCA: { value: -.03 * 1.4 }, uFluid: { value: 1 } },
    fragmentShader: `varying vec2 vUv;uniform sampler2D tScene,tFluid;uniform float uTime,uVignette,uGrain,uCA,uFluid;uniform vec2 uResolution;uniform vec3 uVigColor;
      float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 softLight(vec3 a,vec3 b){return mix(2.*a*b+a*a*(1.-2.*b),sqrt(a)*(2.*b-1.)+2.*a*(1.-b),step(.5,b));}
      void main(){vec2 fl=texture2D(tFluid,vUv).xy*uFluid;float fm=length(fl);vec2 uv=vUv-(fm>1e-4?fl/fm:vec2(0.))*min(fm,1.)*.02;
        vec2 d=uv-.5;float r2=dot(d,d);vec3 c=vec3(0.),ws=vec3(0.);
        for(int i=0;i<5;i++){float t=float(i)/4.;vec2 o=d*(1.+uCA*r2*t);vec3 w=vec3(1.-t,1.-abs(t-.5)*2.,t);c+=texture2D(tScene,.5+o).rgb*w;ws+=w;}
        c/=ws;c+=min(fm,1.)*.03;c=clamp(c,0.,1.);c=pow(c,vec3(1./2.2));
        float v=smoothstep(.9,.2,length(vUv-.5)*1.15);c=mix(uVigColor,c,mix(1.,v,uVignette));
        float g=hash(vUv*uResolution+fract(uTime*7.3)*91.);c=mix(c,softLight(c,vec3(g)),uGrain*2.);
        gl_FragColor=vec4(c,1.);}`
  }));
  const postScene = new THREE.Scene(); postScene.add(post);
  const transScene = new THREE.Scene(); const transQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); transScene.add(transQuad);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  let compRT = makeRT();

  /* ---------- scenes + scroll ---------- */
  const s0 = new SHero(), sb = [0, 1, 2, 3, 4].map(i => new SBrand(i)), s6 = new SGroup();
  const scenes = [s0, ...sb, s6];
  const layers = scenes.map((_, i) => $('.js-ui-' + i));
  scenes.forEach(s => { s.camera.updateProjectionMatrix(); });

  const lenis = new Lenis({ duration: 1.7, easing: t => 1 - Math.pow(1 - t, 3), smoothWheel: true });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  history.scrollRestoration = 'manual';
  if (!/^#brand-/.test(location.hash)) scrollTo(0, 0);

  s0.buildScroll(layers[0], { start: 'top top', end: 'bottom top-=35%' });
  sb.forEach((s, i) => s.buildScroll(layers[i + 1]));
  s6.buildScroll(layers[6], { end: 'bottom top', keep: true });

  const T = [
    new Transition(s0, sb[0], transMat(SH_CIRCLE, { uRevealSmoothness: { value: .4 }, uOrigin: { value: new V2(.5, .45) } })),
    new Transition(sb[0], sb[1], transMat(SH_TILT, { uAngle: { value: .23 }, uLineAnimationDuration: { value: .98 } })),
    null,
    new Transition(sb[2], sb[3], transMat(SH_CIRCLE, { uRevealSmoothness: { value: .35 }, uOrigin: { value: new V2(.22, .3) } })),
    new Transition(sb[3], sb[4], transMat(SH_TILT, { uAngle: { value: -.2 }, uLineAnimationDuration: { value: .98 } })),
    new Transition(sb[4], s6, transMat(SH_CIRCLE, { uRevealSmoothness: { value: .5 }, uOrigin: { value: new V2(.5, .5) } }))
  ];
  const magU = { uOrigin: { value: new V2() }, uRevealSmoothness: { value: .03 }, uDistortionToAmount: { value: .6 }, uDistortionExponent: { value: 2 }, uBeginUndistort: { value: .35 }, uNoiseScale: { value: 10 }, uNoiseStrength: { value: .217 }, uNoiseSpeed: { value: 1.793 }, uZoomInEndPoint: { value: 1 }, uZoomMinScale: { value: .62 }, uZoomMaxScale: { value: 2 }, uZoomRadiusEndPoint: { value: .457 }, uRippleAmplitude: { value: .01 }, uRippleSpeed: { value: 6 }, uRippleFrequency: { value: 20 }, uRipplePadding: { value: .02 }, uRippleSmoothness: { value: .1 }, uStartUnripple: { value: .7 }, uRippleShakeEnd: { value: .5 }, uRippleShakeAmount: { value: 10 }, uRippleStart: { value: .2 } };
  T[2] = new MagTransition(sb[1], sb[2], transMat(SH_MAG, magU));
  const fluid = isTouch ? null : new Fluid();

  /* ---------- text blocks scrubbed by scroll ---------- */
  const fadeUp = (tl, els, pos, st = .1) => tl.fromTo(els, { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'customInOut', stagger: st }, pos);
  class Block {
    constructor(el, win, build, opts = {}) {
      this.el = el; this.win = win; this.start = opts.start || 0;
      this.tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      build(this.tl, el);
      this.tl.progress(1).progress(0);
    }
    set(p) {
      const [a, b, c, d] = this.win;
      this.tl.progress(this.start + ramp(p, a, b) * (.5 - this.start) + ramp(p, c, d) * .5);
    }
  }
  const outHalf = (tl, els) => { tl.addLabel('half', '>').to(els, { y: -28, autoAlpha: 0, duration: tl.labels.half, ease: 'sine.in' }); };
  const blocks = [[], [], [], [], [], [], []];

  { // hero
    const a = $('.js-ha'), b = $('.js-hb');
    const ha = new Block(a, [0, 0, .08, .24], (tl, el) => {
      const els = [...el.querySelectorAll('.eyebrow, h1, .lede, .btns')];
      fadeUp(tl, els, 0, .12); outHalf(tl, els);
    });
    const hb = new Block(b, [.38, .5, .72, .86], (tl, el) => { const t = el.querySelector('.t'); fadeUp(tl, t, 0); outHalf(tl, t); });
    blocks[0] = [ha, hb];
    window.__ha = ha;
  }
  sb.forEach((s, i) => {
    const el = $('.js-ui-' + (i + 1) + ' .bw');
    const win = [.1, .27, .74, .9];
    blocks[i + 1] = [new Block(el, win, (tl, el) => {
      const top = el.querySelector('.b-top'), nm = el.querySelector('.b-name'), tg = el.querySelector('.b-tag'), ds = el.querySelector('.b-desc'), ac = el.querySelector('.b-act');
      const sgn = () => (rtl() ? -1 : 1);
      tl.set(el.querySelector('.in'), { perspective: 900 }, 0)
        .fromTo(top, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: 'customInOut' }, 0)
        .fromTo(nm, { x: () => -sgn() * W.w * .08, rotateY: () => sgn() * 38, z: -300, autoAlpha: 0, transformOrigin: () => (rtl() ? '100% 50%' : '0% 50%') }, { x: 0, rotateY: 0, z: 0, autoAlpha: 1, duration: 1.2, ease: 'power3.out' }, .08)
        .fromTo([tg, ds, ac], { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'customInOut', stagger: .12 }, .3);
      tl.addLabel('half', '>')
        .to([top, tg, ds, ac], { y: -26, autoAlpha: 0, duration: tl.labels.half * .8, ease: 'sine.in', stagger: .04 }, 'half')
        .to(nm, { x: () => sgn() * W.w * .08, rotateY: () => -sgn() * 38, z: -300, autoAlpha: 0, duration: tl.labels.half, ease: 'sine.in' }, 'half');
    })];
  });
  blocks[6] = [new Block($('.js-gb'), [.15, .32, .76, .94], (tl, el) => {
    const els = [...el.querySelectorAll('.eyebrow, .t, .p, .btns')]; fadeUp(tl, els, 0, .12); outHalf(tl, els);
  })];

  /* ---------- scroll cue, rail, magnetic buttons ---------- */
  const cue = $('.js-cue');
  const rail = $('#rail'), railA = $$('#rail a');

  /* ---------- the loop ---------- */
  let lastT = performance.now(), animateUI = false, vig = .5, curIdx = 0, onscreen = true;
  function frame() {
    if (!onscreen) return;
    const now = performance.now(); const dt = Math.min((now - lastT) / 1000, .1); lastT = now;
    const nd = dt / .016;
    gU.uTime.value += dt;
    let idx = 0; while (idx < T.length && T[idx].p >= 1) idx++;
    let pair = null, single = scenes[idx];
    if (idx < T.length && T[idx].p > 0) pair = [T[idx], scenes[idx], scenes[idx + 1]];
    const live = pair ? [pair[1], pair[2]] : [single];
    scenes.forEach(s => { s.active = live.includes(s); });
    for (const s of live) s.update(dt, nd);
    // text
    scenes.forEach((s, i) => { if (i === 0 && !animateUI) return; for (const b of blocks[i]) b.set(s.p); });
    // rail + nav state
    const dom = pair ? (pair[0].p > .5 ? idx + 1 : idx) : idx;
    if (dom !== curIdx) { curIdx = dom; rail.classList.toggle('on', dom >= 1 && dom <= 5); railA.forEach((a, j) => a.classList.toggle('act', j === dom - 1)); root.dataset.scene = dom; }
    // render
    if (fluid) fluid.update(nd);
    if (pair) {
      for (const s of live) { renderer.setRenderTarget(s.rt); renderer.render(s.scene, s.camera); }
      transQuad.material = pair[0].mat; renderer.setRenderTarget(compRT); renderer.render(transScene, orthoCam);
      post.material.uniforms.tScene.value = compRT.texture;
      vig = lerp(pair[1].vignette, pair[2].vignette, pair[0].mat.uniforms.uProgress.value);
    } else {
      renderer.setRenderTarget(single.rt); renderer.render(single.scene, single.camera);
      post.material.uniforms.tScene.value = single.rt.texture; vig = single.vignette;
    }
    post.material.uniforms.uVignette.value = vig;
    post.material.uniforms.uFluid.value = fluid ? 1 : 0;
    post.material.uniforms.tFluid.value = fluid ? fluid.texture : single.rt.texture;
    renderer.setRenderTarget(null); renderer.render(postScene, orthoCam);
  }
  gsap.ticker.add(frame);

  // stop drawing once the page has scrolled past the last scene (the rest is regular content)
  ScrollTrigger.create({
    trigger: '.js-sec-6', start: 'bottom top', end: 'bottom top',
    onEnter: () => { onscreen = false; canvas.style.visibility = 'hidden'; root.classList.add('past'); },
    onLeaveBack: () => { onscreen = true; lastT = performance.now(); canvas.style.visibility = ''; root.classList.remove('past'); }
  });

  /* ---------- loader + intro ---------- */
  const ldr = $('.ldr'), arc = $('.js-arc'), pct = $('.js-pct');
  const prog = { v: 0 };
  const intro = () => {
    lenis.stop(); root.classList.add('lock');
    const ha = blocks[0][0];
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.fromTo(ha.tl, { progress: 0 }, { progress: .5, duration: 2.6 }, .45)
      .fromTo('.js-cue', { y: '3rem', autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.4 }, 2.2)
      .call(() => { animateUI = true; root.classList.remove('lock'); lenis.start(); root.classList.add('ready'); }, null, 2);
  };
  gsap.to(prog, { v: 100, duration: .8, ease: 'power2.out', onUpdate() { arc.style.strokeDashoffset = 301.6 * (1 - prog.v / 100); pct.textContent = Math.round(prog.v); } });
  if (Q.has('nointro')) { ldr.remove(); animateUI = true; ha_show(); }
  else {
    lenis.stop(); root.classList.add('lock');
    gsap.timeline({ delay: .9, defaults: { duration: .3, ease: 'power3.inOut' } })
      .to('.js-ring', { autoAlpha: 0, scale: .96, duration: .7 }, 0)
      .to(ldr, { autoAlpha: 0, duration: .7 }, .3)
      .set(ldr, { pointerEvents: 'none' }, 1)
      .call(intro, null, .5);
  }
  function ha_show() { blocks[0][0].tl.progress(.5); gsap.set('.js-cue', { autoAlpha: 1 }); root.classList.add('ready'); }
  cue && ScrollTrigger.create({ trigger: '.js-sec-0', start: 'top top', end: '+=240', scrub: true, onUpdate: s => { cue.style.opacity = 1 - s.progress * 1.6; } });

  /* ---------- navigation: map anchors to scenes ---------- */
  const secTop = i => $('.js-sec-' + i).getBoundingClientRect().top + scrollY;
  const secH = i => $('.js-sec-' + i).offsetHeight;
  const sceneY = i => i === 0 ? 0 : secTop(i) + secH(i) * .26 - innerHeight * .35 + innerHeight * .35; // text fully shown
  function goTo(href) {
    let m;
    if (href === '#hero') return lenis.scrollTo(0, { duration: 2.6 });
    if (href === '#brands') return lenis.scrollTo(secTop(1) + secH(1) * .34, { duration: 2.8 });
    if ((m = href.match(/^#b([0-4])$/))) return lenis.scrollTo(secTop(+m[1] + 1) + secH(+m[1] + 1) * .34, { duration: 2.6 });
    const el = $(href); if (!el) return;
    lenis.scrollTo(el, { offset: href === '#contact' ? 0 : -70, duration: 2.2 });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const href = a.getAttribute('href'); if (!href || href === '#' || /^#brand-/.test(href) || href === '#admin') return;
    if (!$(href) && !/^#(hero|brands|b[0-4])$/.test(href)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', false);
    goTo(href);
  }, true);
  // smooth programmatic scrolls from the existing form code go through lenis
  const sIV = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (o) { if (o && typeof o === 'object' && o.behavior === 'smooth') { lenis.scrollTo(this, { offset: o.block === 'center' ? -innerHeight * .3 : -80, duration: 1.6 }); } else sIV.call(this, o); };
  // dialogs scroll on their own
  const sm = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () { lenis.stop(); this.setAttribute('data-lenis-prevent', ''); sm.call(this); };
  document.addEventListener('close', e => { if (e.target.tagName === 'DIALOG') lenis.start(); }, true);
  if (/^#brand-/.test(location.hash)) { /* deep link: the page opens on the brand page */ }

  /* ---------- magnetic buttons + custom cursor + marquee ---------- */
  if (!isTouch) {
    const mag = el => {
      const xt = gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), yt = gsap.quickTo(el, 'y', { duration: .5, ease: 'power3' });
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); xt((e.clientX - r.left - r.width / 2) * .28); yt((e.clientY - r.top - r.height / 2) * .38); });
      el.addEventListener('pointerleave', () => { xt(0); yt(0); });
    };
    const magAll = () => $$('.vb, .btn, .rail a, .bb .b-act a').forEach(el => { if (!el.dataset.mg) { el.dataset.mg = 1; mag(el); } });
    magAll(); new MutationObserver(magAll).observe(document.body, { childList: true, subtree: true });
    const cur = $('.vcur'); const cx = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); cur.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerover', e => cur.classList.toggle('hot', !!e.target.closest('a,button,.ptype,.nc')), true);
  }

  /* ---------- content sections below the scenes: scroll-driven motion ---------- */
  function contentMotion() {
    $$('#about .pl, #partner .ptype, .nc').forEach((el, i) => {
      gsap.fromTo(el, { y: 70, rotate: (i % 2 ? 1 : -1) * 1.2 }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 105%', end: 'top 70%', scrub: .8 } });
    });
    $$('#contact .ring').forEach((r, i) => gsap.to(r, { rotate: i ? -140 : 140, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom top', scrub: 1 } }));
    gsap.fromTo('#contact .big', { xPercent: rtl() ? 8 : -8 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'top 30%', scrub: 1 } });
    gsap.to('#about', { backgroundPositionY: '30%', ease: 'none', scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'bottom top', scrub: 1 } });
  }
  contentMotion();

  /* ---------- resize / language ---------- */
  let rz;
  addEventListener('resize', () => {
    W.w = innerWidth; W.h = innerHeight; renderer.setSize(W.w, W.h); gU.uResolution.value.set(W.w, W.h);
    scenes.forEach(s => s.resize()); compRT.setSize(W.w * DPR, W.h * DPR);
    clearTimeout(rz); rz = setTimeout(() => { T[2].onResize(); ScrollTrigger.refresh(); }, 120);
  });
  new MutationObserver(() => { T[2].onResize(); setTimeout(() => ScrollTrigger.refresh(), 60); }).observe(root, { attributes: true, attributeFilter: ['dir'] });
  scenes.forEach(s => s.resize());
  ScrollTrigger.refresh();
  window.__app = { scenes, T, lenis, blocks, ScrollTrigger };
  root.classList.add('glready');
}

if (root.classList.contains('v2')) (async () => {
  try { await boot(); } catch (e) { fail(e); }
})();
