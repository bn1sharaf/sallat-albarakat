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
