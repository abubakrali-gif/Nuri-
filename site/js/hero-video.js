// Hero background video.
// Landscape clip on wide screens, portrait clip on tall ones. Add ?hero=landscape,
// ?hero=portrait or ?hero=photo to the URL to force one for comparison.
// While a clip plays, scrolling fades the indoor photo in over it (see .hero--video in site.css).
// The video only downloads when it's going to play: reduced motion, Save-Data and
// slow connections keep the still photo.
(function () {
  "use strict";
  var video = document.getElementById("hero-video");
  if (!video) return;
  var box = video.parentElement;
  var hero = video.closest(".hero");
  var CLIPS = {
    landscape: { webm: "assets/video/hero-landscape.webm", mp4: "assets/video/hero-landscape.mp4", poster: "assets/video/hero-landscape-poster.jpg" },
    portrait: { webm: "assets/video/hero-portrait.webm", mp4: "assets/video/hero-portrait.mp4", poster: "assets/video/hero-portrait-poster.jpg" }
  };

  var forced = new URLSearchParams(location.search).get("hero");
  var conn = navigator.connection || {};
  var skip = forced === "photo" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || "");
  if (skip) return;

  var portraitMq = window.matchMedia("(orientation: portrait)");
  var current = null;

  function pick() { return CLIPS[forced] ? forced : (portraitMq.matches ? "portrait" : "landscape"); }

  function load() {
    var which = pick();
    if (which === current) return;
    current = which;
    var c = CLIPS[which];
    video.pause();
    while (video.firstChild) video.removeChild(video.firstChild);
    [["webm", 'video/webm; codecs="vp9"'], ["mp4", "video/mp4"]].forEach(function (s) {
      var el = document.createElement("source"); el.src = c[s[0]]; el.type = s[1]; video.appendChild(el);
    });
    video.poster = c.poster;
    box.classList.add("has-video");
    hero.classList.add("hero--video");
    document.body.classList.add("on-video");
    video.load();
    var p = video.play(); if (p && p.catch) p.catch(function () {});
  }

  load();

  // Scroll progress through the hero drives the outdoor-to-indoor crossfade.
  var ticking = false;
  function progress() {
    ticking = false;
    var run = hero.offsetHeight - window.innerHeight;
    var p = run > 0 ? Math.min(1, Math.max(0, -hero.getBoundingClientRect().top / run)) : 0;
    var q = Math.min(1, Math.max(0, (p - 0.45) / 0.15));
    hero.style.setProperty("--p", p.toFixed(3));
    hero.style.setProperty("--q", q.toFixed(3));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  progress();

  if (portraitMq.addEventListener) portraitMq.addEventListener("change", load);

  // Don't decode video that's scrolled out of view.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        else video.pause();
      });
    }).observe(video);
  }
})();
