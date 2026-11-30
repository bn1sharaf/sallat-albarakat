import re,sys
S='/tmp/claude-0/-home-user/44db6fbd-d9e5-53cb-8490-ae37a41afa11/scratchpad/'
SK='/root/.claude/skills/synced/56ddbf8d-4e3b-4a24-88ff-0508380c5395_9372f735-96aa-4784-9a18-4bbefa819580/10k-websites/templates/'
out=sys.argv[1]; nbytes=sys.argv[2]
L=open(S+'old.html',encoding='utf-8').read().split('\n')
g=lambda a,b:'\n'.join(L[a-1:b])
head=g(1,12).replace('<html lang="en" dir="ltr">','<html lang="ar" dir="rtl">')
head=head.replace('<title>Sallat Albarakat | سلة البركات</title>','<title>سلة البركات | Sallat Albarakat</title>\n<meta name="theme-color" content="#130D08">')
head=head.replace('family=Bricolage+Grotesque','family=Alexandria:wght@500;700;800&family=Bricolage+Grotesque',1)
head=head.replace('family=Fraunces:ital,opsz,wght@0,9..144,600;1,9..144,500','family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;1,9..144,500',1)
newsadm=g(127,167)
tpl=open(S+'old.html.tplcss',encoding='utf-8').read() if False else None
css=open(SK+'hero-scrub.css',encoding='utf-8').read()
css=re.sub(r'/\*!.*?\*/','',css,count=1,flags=re.S)
css=re.sub(r':root\{.*?\n\}','',css,count=1,flags=re.S)
css=css.replace('body{background:var(--canvas);color:var(--text-primary);font-family:var(--font-body);margin:0}','')
css=re.sub(r'\.chip\{.*?\}\n','',css,flags=re.S)
css=re.sub(r'(?<![\w-])\.ring\b','.hring',css)
sys.path.insert(0,S+'v2');import hsfix;css=hsfix.ignore_reduced_motion_css(hsfix.scrub_everywhere_css(css))
heroc=open(S+'build/design.css',encoding='utf-8').read().replace('@media (max-width:720px),(orientation:portrait) and (max-width:1024px),(orientation:portrait) and (pointer:coarse),(orientation:landscape) and (pointer:coarse) and (max-height:560px),(prefers-reduced-motion:reduce){.cue','@media (prefers-reduced-motion:reduce){.cue')
site=open(S+'v2/site.css',encoding='utf-8').read()
body=open(S+'v2/body.html',encoding='utf-8').read().replace('%%HERO%%',open(S+'build/hero.html',encoding='utf-8').read())
T=g(218,233)
en=("hk0:'Sallat Albarakat',hk1:'One Vision.',hk2:'Different Flavors.',hk2s:'Pizza, smash burgers, kanafeh, pasta and fine desserts.',hk3:'Endless Experiences.',hk4:'Five brands. One group.',"
 "ct_b:'Contact us',br_k:'Our brands',br_t:'Five worlds. <em>One table.</em>',br_p:'Each brand has its own look, its own voice and its own way of welcoming people. Scroll through them one by one.',"
 "st1:'food brands under one group',st2:'the year Pizza Inn\\'s story began',st3:'standard of quality across every brand',tb_t:'Every brand has a seat at our table.',ct_p:'Partnerships, media, or a question about one of our brands. We would love to hear from you.',")
ar=("hk0:'سلة البركات',hk1:'رؤية واحدة.',hk2:'نكهات متنوعة.',hk2s:'بيتزا وسماش برجر وكنافة وباستا وحلويات فاخرة.',hk3:'تجارب لا تنتهي.',hk4:'خمس علامات. مجموعة واحدة.',"
 "ct_b:'تواصل معنا',br_k:'علاماتنا',br_t:'خمسة عوالم. <em>سفرة واحدة.</em>',br_p:'لكل علامة شكلها وصوتها وطريقتها في الترحيب بضيوفها. مرّر وتعرّف عليها وحدة وحدة.',"
 "st1:'علامات غذائية تحت مجموعة واحدة',st2:'السنة اللي بدأت فيها حكاية بيتزا ان',st3:'معيار جودة واحد في كل علاماتنا',tb_t:'لكل علامة مكانها على سفرتنا.',ct_p:'شراكات، إعلام، أو سؤال عن إحدى علاماتنا. يسعدنا نسمع منك.',")
T=T.replace("const T={en:{","const T={en:{"+en,1).replace("ar:{n1:","ar:{"+ar+"n1:",1)
js=g(217,217)+'\n'+T+'\n'+g(235,254)+'\n'+g(255,255)+'\n'+open(S+'v2/main.js',encoding='utf-8').read()+'\n'+g(343,379)
hs=open(SK+'hero-scrub.js',encoding='utf-8').read()
hs=re.sub(r'/\*!.*?\*/','',hs,count=1,flags=re.S)
sys.path.insert(0,S+'v2');import hsfix;hs=hsfix.ignore_reduced_motion_js(hsfix.robust_fail(hsfix.scrub_everywhere_js(hsfix.fix(hs))))
init="""
(function(){var h=HeroScrub.init({src:'assets/hero-scrub.mp4',poster:'assets/hero-poster.jpg',bytes:%s,ring:'.hring'});
function resplit(){document.querySelectorAll('#hero [data-split]').forEach(function(e){delete e.dataset.splitDone});h.splitText()}
document.getElementById('lang').addEventListener('click',resplit);})();
"""%nbytes
html=head+'\n'+newsadm+'\n'+css+'\n'+heroc+'\n'+site+'\n</style>\n</head>\n<body>\n'+body+'\n<script>\n'+js+'\n</script>\n<script>'+hs+init+'</script>\n</body>\n</html>\n'
# Owner's choice: keep the full motion design even when the OS asks to reduce motion.
for q in ['@media (prefers-reduced-motion: reduce){','@media (prefers-reduced-motion:reduce){','@media(prefers-reduced-motion:reduce){']:
    html=html.replace(q,'@media (prefers-reduced-motion: kept-on-purpose){')
_r="const RED=matchMedia('(prefers-reduced-motion:reduce)').matches,"
assert _r in html; html=html.replace(_r,'const RED=false,')
import copytext as _c;html=_c.apply(html)
open(out,'w',encoding='utf-8').write(html)
print('ok',len(html))
