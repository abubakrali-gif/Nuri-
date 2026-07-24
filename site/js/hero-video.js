// Hero background video loader.
//
// The <video> ships with no src so nothing downloads until we decide it's
// appropriate. The poster paints immediately either way, so the hero always
// looks complete — the video is a pure enhancement on top of it.
(function () {
  "use strict";

  const video = document.getElementById("hero-video");
  if (!video) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Respect data-saver mode and very slow connections — on a metered Kenyan
  // mobile plan a 2.7MB autoplaying background video is a real cost.
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn && conn.saveData);
  const slowNetwork = Boolean(conn && /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ""));

  if (reduceMotion || saveData || slowNetwork) {
    // Poster only. Nothing further to load.
    return;
  }

  const isSmall = window.matchMedia("(max-width: 760px)").matches;
  const prefix = isSmall ? "mobile" : "desktop";

  // WebM/VP9 first (smaller, royalty-free), H.264 MP4 as the universal
  // fallback. The browser picks the first source it can actually decode.
  const candidates = [
    { src: video.getAttribute("data-" + prefix + "-webm"), type: 'video/webm; codecs="vp9"' },
    { src: video.getAttribute("data-" + prefix + "-mp4"), type: "video/mp4" },
  ].filter((c) => c.src);

  if (!candidates.length) return;

  candidates.forEach((c) => {
    const source = document.createElement("source");
    source.src = c.src;
    source.type = c.type;
    video.appendChild(source);
  });

  video.preload = "auto";
  video.load();

  // Some browsers reject autoplay despite muted+playsinline; the poster
  // remains visible in that case, which is an acceptable outcome.
  const attempt = video.play();
  if (attempt && typeof attempt.catch === "function") {
    attempt.catch(() => {
      /* Autoplay blocked — poster stands in. */
    });
  }

  // Don't burn cycles decoding video that isn't on screen.
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const p = video.play();
            if (p && typeof p.catch === "function") p.catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.05 }
    );
    io.observe(video);
  }
})();
