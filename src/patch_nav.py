import sys
S = sys.argv[1]
b = open(S + '/body.html').read()
if 'id="burger"' not in b:
    b = b.replace(' <a class="btn" href="#contact" data-i="ct_b"></a>\n</header>',
                  ' <a class="btn" href="#contact" data-i="ct_b"></a>\n <button class="burger" id="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>\n</header>', 1)
    assert 'id="burger"' in b
    open(S + '/body.html', 'w').write(b)

c = open(S + '/site.css').read()
if '.burger' not in c:
    c += """
.nav .burger{display:none;width:44px;height:44px;border:1px solid var(--line);border-radius:99px;place-content:center;gap:6px;background:transparent;cursor:pointer}
.nav .burger i{display:block;width:18px;height:2px;background:var(--cream);border-radius:2px;transition:transform .35s var(--eo)}
.nav.open .burger i:first-child{transform:translateY(4px) rotate(45deg)}.nav.open .burger i:last-child{transform:translateY(-4px) rotate(-45deg)}
@media(max-width:900px){.nav .burger{display:grid}.nav .lang{margin-inline-start:auto}
 .nav ul{position:absolute;inset:100% 12px auto;display:grid;gap:4px;margin:8px 0 0;padding:14px;background:rgba(19,13,8,.97);border:1px solid var(--line);border-radius:20px;font-size:20px;opacity:0;visibility:hidden;transform:translateY(-8px);transition:opacity .3s,transform .3s var(--eo),visibility .3s}
 .nav ul a{display:block;padding:12px 10px;opacity:1}
 .nav.open ul{opacity:1;visibility:visible;transform:none}
 .nav.open{background:rgba(19,13,8,.97)}}
"""
    open(S + '/site.css', 'w').write(c)

j = open(S + '/main.js').read()
if 'burger' not in j:
    j = j.replace("setLang('ar');", """const NAV=$('#nav'),BG=$('#burger');
BG.onclick=()=>{const o=NAV.classList.toggle('open');BG.setAttribute('aria-expanded',o)};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1),t=id&&document.getElementById(id);if(!t)return;e.preventDefault();NAV.classList.remove('open');BG.setAttribute('aria-expanded',false);
 window.scrollTo({top:id=='hero'?0:t.getBoundingClientRect().top+scrollY-(id=='brands'||id=='contact'?0:70),behavior:RED?'auto':'smooth'})});
setLang('ar');""")
    open(S + '/main.js', 'w').write(j)
print('patched')
