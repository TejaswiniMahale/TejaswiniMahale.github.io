(function () {
  var root = document.documentElement;

  // theme toggle
  var themeBtn = document.getElementById('themeToggle');
  function syncThemeLabel() {
    var dark = root.getAttribute('data-theme') !== 'light';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  }
  syncThemeLabel();
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    syncThemeLabel();
  });

  // mobile menu
  var menuBtn = document.getElementById('menuToggle');
  var menu = document.getElementById('mobileMenu');
  function closeMenu() { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.setAttribute('aria-label', 'Open menu'); }
  menuBtn.addEventListener('click', function () {
    var open = menu.hidden;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); menuBtn.focus(); } });

  document.getElementById('year').textContent = new Date().getFullYear();

  // counters
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function runCount(el) {
    var to = +el.dataset.to;
    if (reduce || document.hidden) { el.textContent = to; return; }
    var start = performance.now(), dur = 1200;
    (function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  // reveal on scroll
  var revealTargets = document.querySelectorAll('.project, .card, .num, .tl__card, .how__item, .story p, .steps__list li');
  revealTargets.forEach(function (el) { el.classList.add('reveal'); });
  function showAll() {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
    document.querySelectorAll('.count').forEach(function (el) { el.textContent = el.dataset.to; });
  }
  if ('IntersectionObserver' in window && !document.hidden) {
    var ioFired = false;
    // safety net: if the observer never reports (background tab, odd browser), show everything
    setTimeout(function () { if (!ioFired) showAll(); }, 1500);
    var io = new IntersectionObserver(function (entries) {
      ioFired = true;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        en.target.querySelectorAll && en.target.querySelectorAll('.count').forEach(runCount);
        if (en.target.classList.contains('count')) runCount(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.15 });
    revealTargets.forEach(function (el) { io.observe(el); });
    document.querySelectorAll('.stats .count').forEach(function (el) { io.observe(el); });
  } else {
    showAll();
  }

  // project galleries + lightbox
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCap = document.getElementById('lbCap');
  var lbCount = document.getElementById('lbCount');
  var lbGallery = null, lbOpener = null;

  function Gallery(root) {
    this.root = root;
    this.name = root.getAttribute('data-name');
    this.thumbs = Array.prototype.slice.call(root.querySelectorAll('.gallery__thumb'));
    this.main = root.querySelector('.gallery__main img');
    this.cap = root.querySelector('.gallery__text');
    this.count = root.querySelector('.gallery__cap .mono');
    this.i = 0;
    var self = this;
    this.thumbs.forEach(function (t, i) { t.addEventListener('click', function () { self.show(i); }); });
    root.querySelector('.gallery__arrow--prev').addEventListener('click', function () { self.show(self.i - 1); });
    root.querySelector('.gallery__arrow--next').addEventListener('click', function () { self.show(self.i + 1); });
    root.querySelector('.gallery__main').addEventListener('click', function (e) { openLightbox(self, e.currentTarget); });
    // swipe on touch screens
    var x0 = null;
    root.querySelector('.gallery__stage').addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.querySelector('.gallery__stage').addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) self.show(self.i + (dx < 0 ? 1 : -1));
    });
  }
  Gallery.prototype.item = function (i) {
    var t = this.thumbs[i];
    return { src: t.getAttribute('data-full'), cap: t.getAttribute('data-cap') };
  };
  Gallery.prototype.show = function (i) {
    var n = this.thumbs.length;
    this.i = (i + n) % n;
    var it = this.item(this.i), img = this.main;
    img.classList.add('is-loading');
    var pre = new Image();
    pre.onload = pre.onerror = function () { img.src = it.src; img.classList.remove('is-loading'); };
    pre.src = it.src;
    img.alt = this.name + ': ' + it.cap;
    this.cap.textContent = it.cap;
    this.count.textContent = (this.i + 1) + ' / ' + n;
    var self = this;
    this.thumbs.forEach(function (t, k) { if (k === self.i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    if (lbGallery === this) paintLightbox();
  };
  function paintLightbox() {
    var g = lbGallery, it = g.item(g.i);
    lbImg.src = it.src;
    lbImg.alt = g.name + ': ' + it.cap;
    lbCap.textContent = it.cap;
    lbCount.textContent = g.name + ' · ' + (g.i + 1) + ' / ' + g.thumbs.length;
  }
  function openLightbox(g, opener) {
    if (!lb || typeof lb.showModal !== 'function') { window.open(g.item(g.i).src, '_blank', 'noopener'); return; }
    lbGallery = g; lbOpener = opener;
    paintLightbox();
    lb.showModal();
    document.getElementById('lbClose').focus();
  }
  if (lb) {
    document.getElementById('lbClose').addEventListener('click', function () { lb.close(); });
    document.getElementById('lbPrev').addEventListener('click', function () { lbGallery.show(lbGallery.i - 1); });
    document.getElementById('lbNext').addEventListener('click', function () { lbGallery.show(lbGallery.i + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lightbox__inner')) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); lbGallery.show(lbGallery.i - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); lbGallery.show(lbGallery.i + 1); }
    });
    lb.addEventListener('close', function () { lbGallery = null; if (lbOpener) lbOpener.focus(); });
  }
  document.querySelectorAll('.gallery').forEach(function (g) { new Gallery(g); });

  // live probes: time a tiny request to each product from the visitor's browser
  var probes = document.querySelectorAll('.probe');
  probes.forEach(function (p) {
    var bars = p.querySelector('.probe__bars');
    for (var i = 0; i < 20; i++) bars.appendChild(document.createElement('i'));
  });
  function paint(p, ms, ok) {
    var cells = p.querySelectorAll('.probe__bars i');
    var lit = ok ? Math.max(4, 20 - Math.round(ms / 60)) : 0;
    cells.forEach(function (c, i) {
      c.style.background = i < lit ? (ms < 600 ? 'var(--accent)' : '#f5a524') : (ok ? 'var(--line-2)' : '#5a1f22');
    });
  }
  function probe(p) {
    var out = p.querySelector('.probe__ms');
    p.classList.remove('is-up', 'is-down');
    out.textContent = '···';
    var url = p.dataset.url + (p.dataset.url.indexOf('?') > -1 ? '&' : '?') + 't=' + Date.now();
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = setTimeout(function () { ctrl && ctrl.abort(); }, 8000);
    var t0 = performance.now();
    fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctrl && ctrl.signal })
      .then(function () {
        var ms = Math.round(performance.now() - t0);
        out.textContent = ms + ' ms';
        p.classList.add('is-up');
        paint(p, ms, true);
      })
      .catch(function () {
        out.textContent = 'offline';
        p.classList.add('is-down');
        paint(p, 0, false);
      })
      .finally(function () { clearTimeout(timer); });
  }
  function probeAll() { probes.forEach(probe); }
  probeAll();
  var re = document.getElementById('recheck');
  re.addEventListener('click', function () {
    re.disabled = true;
    probeAll();
    setTimeout(function () { re.disabled = false; }, 3000);
  });
})();
