// Scroll-triggered reveal + scroll-scrubbed headline fill.
// Pure IntersectionObserver / scroll-position math — no external animation
// library, so there is nothing to fail to load over a slow connection.
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let observer = null;

  function observe(el) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      el.classList.add("in-view");
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
      );
    }
    observer.observe(el);
  }

  // Re-scan the document for [data-reveal]/[data-reveal-group] elements
  // that don't yet have a "seen" marker (e.g. cards inserted after a
  // fetch()) and start observing them. Exposed so other scripts can call
  // it once they've injected new markup.
  window.__reobserveReveal = function () {
    document
      .querySelectorAll("[data-reveal]:not([data-reveal-seen]), [data-reveal-group]:not([data-reveal-seen])")
      .forEach((el) => {
        el.setAttribute("data-reveal-seen", "");
        observe(el);
      });
  };

  window.__reobserveReveal();

  // Scroll-scrubbed fill: progress goes 0 -> 1 as the element travels from
  // the bottom to the vertical center of the viewport.
  const fillTargets = document.querySelectorAll(".fill-on-scroll");

  if (fillTargets.length && !reduceMotion) {
    let ticking = false;

    const update = () => {
      const vh = window.innerHeight;
      fillTargets.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const start = vh * 0.9;
        const end = vh * 0.35;
        const progress = (start - rect.top) / (start - end);
        el.style.setProperty("--fill", Math.min(1, Math.max(0, progress)).toFixed(3));
      });
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
  }
})();
