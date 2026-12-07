(function () {
  // Header turns solid after scrolling past the top
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('solid', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  // Homepage hero slideshow
  var slides = Array.prototype.slice.call(document.querySelectorAll('.hero-slides .slide'));
  var dots = Array.prototype.slice.call(document.querySelectorAll('.hero-dots button'));
  if (slides.length > 1) {
    var cur = 0, timer = null;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function go(i) {
      slides[cur].classList.remove('active'); if (dots[cur]) dots[cur].classList.remove('active');
      cur = (i + slides.length) % slides.length;
      slides[cur].classList.add('active'); if (dots[cur]) dots[cur].classList.add('active');
    }
    function start() { if (!reduce) { clearInterval(timer); timer = setInterval(function () { go(cur + 1); }, 3000); } }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); start(); }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(timer); else start(); });
    start();
  }

  // Footer year
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  // Portfolio filters
  var figures = Array.prototype.slice.call(document.querySelectorAll('.gallery figure'));
  figures.forEach(function (f, i) { f._i = i; });
  var buttons = document.querySelectorAll('.filters button');
  // Justified rows: photos keep their shape and read strictly left to right in order
  function layout() {
    document.querySelectorAll('.gallery').forEach(function (g) {
      var W = g.clientWidth; if (!W) return;
      var small = window.innerWidth <= 860;
      var gap = small ? 6 : 10, target = small ? 170 : 340;
      var figs = figures.filter(function (f) { return g.contains(f) && !f.classList.contains('hide'); });
      var row = [], sum = 0;
      function place(items, h) {
        items.forEach(function (it) { it.f.style.width = (it.a * h) + 'px'; it.f.style.height = h + 'px'; });
      }
      figs.forEach(function (f) {
        var img = f.querySelector('img');
        var a = (+img.getAttribute('width')) / (+img.getAttribute('height')) || 1.5;
        g.appendChild(f); row.push({ f: f, a: a }); sum += a;
        var h = (W - gap * (row.length - 1)) / sum;
        if (h <= target) { place(row, Math.floor(h * 100) / 100 - 0.01); row = []; sum = 0; }
      });
      if (row.length) { var lh = (W - gap * (row.length - 1)) / sum; place(row, lh <= target * 1.5 ? Math.floor(lh * 100) / 100 - 0.01 : target); }
    });
  }
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 120); });
  function applyFilter(cat) {
    buttons.forEach(function (b) { b.classList.toggle('active', b.dataset.filter === cat); });
    figures.forEach(function (f) { f.classList.toggle('hide', cat !== 'all' && f.dataset.cat.split(' ').indexOf(cat) < 0); });
    var key = 'ord' + cat.charAt(0).toUpperCase() + cat.slice(1);
    function rank(f) { var o = f.dataset[key]; return (cat !== 'all' && o !== undefined) ? +o - 100000 : f._i; }
    figures.sort(function (a, b) { return rank(a) - rank(b); });
    layout();
  }
  layout();
  if (buttons.length) {
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        applyFilter(b.dataset.filter);
        history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '#' + b.dataset.filter);
      });
    });
    var hash = location.hash.replace('#', '');
    if (['wildlife', 'landscapes', 'macro', 'astro', 'travel'].indexOf(hash) > -1) applyFilter(hash);
    window.addEventListener('hashchange', function () { var h = location.hash.replace('#', ''); applyFilter(['wildlife', 'landscapes', 'macro', 'astro', 'travel'].indexOf(h) > -1 ? h : 'all'); });
  }

  // Lightbox
  var lb = document.getElementById('lightbox');
  if (!lb || !figures.length) return;
  var lbImg = lb.querySelector('img');
  
  var current = 0;
  function visible() { return figures.filter(function (f) { return !f.classList.contains('hide'); }); }
  function show(i) {
    var list = visible();
    current = (i + list.length) % list.length;
    var f = list[current];
    lbImg.src = f.dataset.full;
    lbImg.alt = f.dataset.title;
  }
  function open(f) {
    show(visible().indexOf(f));
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function close() {
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  figures.forEach(function (f) { f.addEventListener('click', function () { open(f); }); });
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  // Swipe on phones
  var x0 = null;
  lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  // Light deterrent against casual right-click saving
  document.addEventListener('contextmenu', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
})();
