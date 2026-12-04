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
