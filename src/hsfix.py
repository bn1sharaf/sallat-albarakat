OLD = "this.loadHeroBlob().catch(function () { self.failVideo(); });"
NEW = "this.loadHeroBlob().catch(function () { self.directVideo(); });"
ANCHOR = "  HeroScrub.prototype.failVideo = function () {"
DIRECT = """  // Fallback when the blob fetch fails (file://, blocked fetch): point the
  // video straight at the file so the scrub still works.
  HeroScrub.prototype.directVideo = function () {
    var self = this, v = this.video;
    if (!v || this.directTried) return self.failVideo();
    this.directTried = true;
    v.preload = 'auto'; v.src = this.src; v.load();
    v.addEventListener('canplay', function () {
      self.requestSeek(self.heroProgress() * v.duration);
      self.stage && self.stage.classList.add('video-ready');
    }, { once: true });
  };

"""


def fix(hs):
    assert OLD in hs and ANCHOR in hs
    return hs.replace(OLD, NEW).replace(ANCHOR, DIRECT + ANCHOR, 1)


SIZE_GATES = [
    "'(max-width: 720px)',\n",
    "'(orientation: portrait) and (max-width: 1024px)',\n",
    "'(orientation: portrait) and (pointer: coarse)',\n",
    "'(orientation: landscape) and (pointer: coarse) and (max-height: 560px)',\n",
]


def scrub_everywhere_js(hs):
    """Keep the scroll scrub on phones and narrow windows; only reduced motion stays static."""
    for g in SIZE_GATES:
        i = hs.index(g)
        j = hs.rindex('\n', 0, i) + 1
        hs = hs[:j] + hs[i + len(g):]
    return hs


def scrub_everywhere_css(css):
    import re
    for q in ['(max-width: 720px)', '(orientation: portrait) and (max-width: 1024px)',
              '(orientation: portrait) and (pointer: coarse)',
              '(orientation: landscape) and (pointer: coarse) and (max-height: 560px)']:
        pat = re.escape('@media ' + q + '{') + r'\n.*?\n.*?\n\}\n'
        css, n = re.subn(pat, '', css, count=1, flags=re.S)
        assert n == 1, q
    return css


FAIL_HEAD = "  HeroScrub.prototype.failVideo = function () {\n    if (this.failed) return;\n"


def robust_fail(hs):
    """Any video failure (blob blocked, decode error) tries the direct file once before giving up."""
    assert FAIL_HEAD in hs
    return hs.replace(FAIL_HEAD, FAIL_HEAD + "    if (!this.directTried && this.video) { this.directVideo(); return; }\n", 1)


def ignore_reduced_motion_js(hs):
    """The hero scrub is driven by the visitor's own scrolling, so keep it even with OS 'reduce motion' on."""
    g = "    '(prefers-reduced-motion: reduce)'\n"
    assert g in hs
    hs = hs.replace(g, "", 1)
    for s in ["if (e.matches) self.pinToFinalStates();\n      else ", "if (mq.matches) this.pinToFinalStates();"]:
        assert s in hs, s
        hs = hs.replace(s, "/* reduced motion: hero scrub kept on purpose */", 1)
    return hs


def ignore_reduced_motion_css(css):
    import re
    pat = re.escape('@media (prefers-reduced-motion: reduce){') + r'\n  #hero\{height:auto\}.*?\n\}\n'
    css, n = re.subn(pat, '', css, count=1, flags=re.S)
    assert n == 1
    return css
