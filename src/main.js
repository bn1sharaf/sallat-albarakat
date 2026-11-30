$$('[data-img]').forEach(e=>e.src=IM[e.dataset.img]);document.documentElement.style.setProperty('--pat','url('+IM.nkpat+')');
let lang='ar';
const LOGO=['pilogo','chlogo','nlogo','dplogo','ljlogo'];
const SCENE=['assets/brand-0.jpg','assets/brand-1.jpg','assets/brand-2.jpg','assets/brand-3.jpg','assets/brand-4.jpg'];
const SFALL=['pz1','ch1','npull','dp1','lj1'];
const THUMB=[['pz4','pz5','mascot'],['ch2','ch3','ch4'],['nt1','nt2'],['dp2','dpbowl'],['lj2','lj4','lj3']];
const chs=$('#chs');
chs.innerHTML=[0,1,2,3,4].map(i=>`<article class="ch s${i}" id="b${i}" aria-labelledby="bh${i}"><div class="in">
 <div class="txt"><div class="top rv"><img class="logo" src="${IM[LOGO[i]]}" alt=""><span class="idx">0${i+1} / 05</span></div>
 <h3 class="rv" style="--i:1" id="bh${i}" data-i="b${i}n"></h3><p class="tag rv" style="--i:2" data-i="b${i}t"></p><p class="desc rv" style="--i:3" data-i="b${i}d"></p>
 <div class="thumbs rv" style="--i:4">${THUMB[i].map(k=>`<img src="${IM[k]}" alt="" loading="lazy">`).join('')}</div></div>
 <div class="scene rv" style="--i:1"><img src="${SCENE[i]}" alt="" loading="lazy" data-fb="${SFALL[i]}"></div>
 <span class="big" aria-hidden="true" data-i="b${i}n"></span></div></article>`).join('');
$$('.scene img').forEach(im=>im.addEventListener('error',()=>{if(im.dataset.fb){im.src=IM[im.dataset.fb];im.dataset.fb=''}}));
const CH=$$('.ch');
$('#mq').innerHTML=[0,1].map(()=>[0,1,2,3,4].map(i=>`<span class="f${i}">${T.en['b'+i+'n']}<i></i></span>`).join('')).join('');
let stateW=[];
function txt(){$$('[data-i]').forEach(e=>{const v=T[lang][e.dataset.i];if(v!==undefined)e.innerHTML=v});
 const s=$('#state');s.innerHTML=s.textContent.split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');stateW=$$('#state .w');news();onScroll()}
const RED=matchMedia('(prefers-reduced-motion:reduce)').matches,MOB=()=>innerWidth<=860;
const nav=$('#nav'),prog=$('.prog'),hero=$('#hero'),tbl=$('#tableimg');let tk=false;
function onScroll(){if(tk)return;tk=true;requestAnimationFrame(()=>{tk=false;const y=scrollY,vh=innerHeight;
 nav.classList.toggle('solid',y>Math.max(80,hero.offsetHeight-vh-40));
 {const hp=y/Math.max(1,hero.offsetHeight-vh),f=$('#hero .hfirst');if(f)f.style.setProperty('--fo',(1-Math.min(1,Math.max(0,(hp-.015)/.06))).toFixed(3))}
 prog.style.setProperty('--p',(y/Math.max(1,document.documentElement.scrollHeight-vh)).toFixed(4));
 if(RED)return;
 if(!MOB())CH.forEach((c,i)=>{const n=CH[i+1],inn=c.firstElementChild;let k=0;if(n){const t=n.getBoundingClientRect().top;k=Math.min(1,Math.max(0,1-t/vh))}
  inn.style.setProperty('--sc',(1-k*.08).toFixed(4));inn.style.setProperty('--br',(1-k*.45).toFixed(3));
  const r=c.getBoundingClientRect(),p=(vh-r.top)/(vh+r.height);c.querySelector('.scene img').style.setProperty('--py',(-p*12).toFixed(2)+'%')});
 if(stateW.length){const r=$('#state').getBoundingClientRect(),p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));const n=Math.round(p*stateW.length);stateW.forEach((w,j)=>w.classList.toggle('lit',j<n))}
 if(tbl){const r=tbl.parentElement.getBoundingClientRect();if(r.top<vh&&r.bottom>0)tbl.style.setProperty('--py',((r.top/vh)*-8).toFixed(2)+'%')}
})}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
CH.forEach(c=>new IntersectionObserver(es=>{if(es[0].isIntersecting)c.classList.add('on')},{threshold:.3}).observe(c));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});$$('.rev').forEach(e=>io.observe(e));
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const el=e.target,to=+el.dataset.count,w=String(el.textContent).length;if(RED)return;const t0=performance.now(),dur=1600;
 (function f(t){const k=Math.min(1,Math.max(0,(t-t0)/dur)),v=Math.round(to*(1-Math.pow(1-k,4)));el.textContent=String(v).padStart(w,'0');if(k<1)requestAnimationFrame(f)})(t0)}),{threshold:.6});$$('[data-count]').forEach(e=>cio.observe(e));
function setLang(l){lang=l;document.documentElement.lang=l;document.documentElement.dir=l=='ar'?'rtl':'ltr';$('#lang').textContent=l=='ar'?'English':'العربية';txt()}
$('#lang').onclick=()=>setLang(lang=='en'?'ar':'en');
$('#nf').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;nflt=b.dataset.f=='all'||b.dataset.f=='g'?b.dataset.f:+b.dataset.f;news()};
$('#ng').onclick=e=>{const c=e.target.closest('[data-n]');if(c)story(+c.dataset.n)};
$('#nm').onclick=e=>{if(e.target===$('#nm')||e.target.closest('.x'))$('#nm').close()};
const NAV=$('#nav'),BG=$('#burger');
BG.onclick=()=>{const o=NAV.classList.toggle('open');BG.setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1),t=id&&document.getElementById(id);if(!t)return;e.preventDefault();NAV.classList.remove('open');BG.setAttribute('aria-expanded',false);
 window.scrollTo({top:id=='hero'?0:t.getBoundingClientRect().top+scrollY-(id=='brands'||id=='contact'?0:70),behavior:RED?'auto':'smooth'})});
setLang('ar');
