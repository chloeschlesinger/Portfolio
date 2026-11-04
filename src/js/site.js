(function () {
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wide = window.matchMedia("(min-width: 900px)");

  /* every page opens at the top, unless the link asked for a spot (like #contact) */
  try { history.scrollRestoration = "manual"; } catch (e) {}
  if (!location.hash) window.scrollTo(0, 0);

  /* ---------- fit big words to the width of the page ---------- */
  function fitAll() {
    document.querySelectorAll(".fit").forEach(function (el) {
      var spans = el.querySelectorAll(":scope > span");
      if (!spans.length) return;
      var avail = el.clientWidth;
      if (!avail) return;
      var cur = parseFloat(getComputedStyle(el).fontSize);
      var widest = 0;
      spans.forEach(function (s) { widest = Math.max(widest, s.getBoundingClientRect().width); });
      if (!widest) return;
      var size = cur * (avail / widest) * 0.995;
      el.style.fontSize = size + "px";
    });
    var hero = document.querySelector(".hero");
    var mono = hero && hero.querySelector(".monument");
    if (mono) hero.style.setProperty("--mono-h", mono.offsetHeight + "px");
  }

  /* ---------- the hero reel: posters swap under the name as you scroll ---------- */
  var hero = document.querySelector("[data-reel]");
  var frames = hero ? [].slice.call(hero.querySelectorAll(".frame")) : [];
  var nowEl = hero && hero.querySelector("[data-now]");
  var current = -1;
  function show(i) {
    if (i === current || !frames[i]) return;
    current = i;
    frames.forEach(function (f, j) { f.classList.toggle("is-on", j === i); f.setAttribute("tabindex", j === i ? "0" : "-1"); });
    hero.style.setProperty("--field", frames[i].dataset.field || "");
    if (nowEl) nowEl.textContent = frames[i].dataset.label || "";
  }
  var timer = null;
  function setupReel() {
    if (!hero || !frames.length) return;
    clearInterval(timer);
    var stage = hero.querySelector(".hero-stage");
    if (wide.matches && frames.length > 1) {
      hero.style.height = (100 + (frames.length - 1) * 55) + "svh";
      stage.style.position = "sticky";
      stage.style.top = "0";
      onScroll();
    } else {
      hero.style.height = "";
      stage.style.position = "";
      show(0);
      if (!reduce && frames.length > 1) {
        timer = setInterval(function () { show((current + 1) % frames.length); }, 3600);
      }
    }
  }
  function onScroll() {
    if (!hero || !wide.matches || frames.length < 2) return;
    var r = hero.getBoundingClientRect();
    var travel = hero.offsetHeight - window.innerHeight;
    var p = Math.min(1, Math.max(0, -r.top / Math.max(1, travel)));
    show(Math.min(frames.length - 1, Math.floor(p * frames.length * 0.999)));
  }
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- "what is Chloe doing right now" (Boulder time) ---------- */
  var clock = document.querySelector("[data-clock]");
  var what = document.querySelector("[data-status]");
  function tick() {
    if (!clock) return;
    var now = new Date();
    var t, h;
    try {
      t = now.toLocaleTimeString("en-US", { timeZone: "America/Denver", hour: "numeric", minute: "2-digit" });
      h = +now.toLocaleString("en-US", { timeZone: "America/Denver", hour: "numeric", hour12: false }) % 24;
    } catch (e) { t = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); h = now.getHours(); }
    clock.textContent = "It's " + t + " in Boulder.";
    var doing =
      h < 6 ? "Chloe is asleep, or getting way too invested in a new hobby." :
      h < 11 ? "Chloe is probably exploring somewhere new." :
      h < 14 ? "Chloe is probably trying a new recipe." :
      h < 18 ? "Chloe has probably stopped everything to say hi to a dog." :
      h < 23 ? "Chloe is probably watching a movie. Likely The Shining." :
      "Chloe is asleep, or getting way too invested in a new hobby.";
    if (what) what.textContent = doing;
  }
  tick();
  setInterval(tick, 30000);

  /* ---------- entrances: each part of a section rises in turn ---------- */
  var rise = [].slice.call(document.querySelectorAll("[data-rise]"));
  var groups = new Map();
  rise.forEach(function (el) {
    var k = el.parentElement;
    var n = groups.get(k) || 0;
    el.style.setProperty("--d", (Math.min(n, 4) * 0.075) + "s");
    groups.set(k, n + 1);
  });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rise.forEach(function (el) { io.observe(el); });
  } else {
    rise.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- start ---------- */
  function start() {
    fitAll();
    setupReel();
    requestAnimationFrame(function () { doc.classList.add("ready"); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  setTimeout(function () { if (!doc.classList.contains("ready")) start(); }, 1500);
  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { fitAll(); setupReel(); }, 120); });
  if (wide.addEventListener) wide.addEventListener("change", setupReel);
})();
