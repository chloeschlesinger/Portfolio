(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // reveal on scroll
  var els = [].slice.call(document.querySelectorAll('.rv'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  // the dog runs in when the landscape scrolls into view; click her to run again
  var land = document.querySelector('.land'), dog = land && land.querySelector('.dog');
  function run() { if (!dog || calm) return; dog.classList.remove('run'); void dog.offsetWidth; dog.classList.add('run'); }
  if (land && 'IntersectionObserver' in window) {
    var lo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(); lo.disconnect(); } });
    }, { threshold: 0.6 });
    lo.observe(land);
  }
  if (dog) dog.addEventListener('click', run);

  // lightbox
  var lb = document.querySelector('.lb'), lbi = lb && lb.querySelector('img');
  var zoomables = [].slice.call(document.querySelectorAll('.masonry img, .row img, .board img, .stack img')), cur = -1;
  function show(i) {
    cur = (i + zoomables.length) % zoomables.length;
    lbi.src = zoomables[cur].src; lbi.alt = zoomables[cur].alt; lb.classList.add('on');
    lb.classList.toggle('big', !!zoomables[cur].closest('.board')); lb.scrollTo(0, 0);
  }
  function hide() { lb.classList.remove('on', 'big'); }
  if (lb) {
    zoomables.forEach(function (im, i) { im.addEventListener('click', function () { show(i); }); });
    lb.addEventListener('click', hide);
    addEventListener('keydown', function (e) {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') hide();
      if (e.key === 'ArrowRight') show(cur + 1);
      if (e.key === 'ArrowLeft') show(cur - 1);
    });
  }

  // tab title when you wander off
  var title = document.title;
  document.addEventListener('visibilitychange', function () {
    document.title = document.hidden ? 'Still here. Chloe, Art Director' : title;
  });

  // hello to anyone who opens the console
  try { console.log('%cHi. Looking for an art director?', 'font:700 16px sans-serif;color:#B8323A', '\ncschlesinger3@gmail.com'); } catch (x) {}
})();
