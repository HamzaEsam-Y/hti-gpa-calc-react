// Tab strip: edge fade + gentle auto-cycle. It pauses only while a finger is on the strip itself
// and picks up again 5s after the finger lifts. Scrolling the page does not stop it.
// (Ported from the fixed copy; the strip is #tabs-scroller in the header markup.)
export function initTabStrip() {
  var strip = document.getElementById("tabs-scroller");
  if (!strip) return () => {};

  function updateFade() {
    var max = strip.scrollWidth - strip.clientWidth;
    if (max <= 2) {
      strip.classList.remove("has-more-left", "has-more-right");
      return;
    }
    var pos = Math.abs(strip.scrollLeft); /* RTL: 0 = right edge, max = left edge */
    strip.classList.toggle("has-more-left", pos < max - 2);
    strip.classList.toggle("has-more-right", pos > 2);
  }

  strip.addEventListener("scroll", updateFade, { passive: true });
  window.addEventListener("resize", updateFade);
  updateFade();

  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  var max = strip.scrollWidth - strip.clientWidth;
  if (reduce || max < 50) {
    return () => {
      strip.removeEventListener("scroll", updateFade);
      window.removeEventListener("resize", updateFade);
    };
  }

  var RESUME_MS = 5000;   /* how long after the finger lifts the cycle picks up */
  var STEP_MS = 700;      /* glide time to the next tab */
  var HOLD_MS = 950;      /* pause on each tab */
  var TICK_MS = 30;       /* timer driven, so the strip keeps moving while the page is being scrolled */

  var ticker = null, holdTimer = null, resumeTimer = null;
  var paused = false, onStrip = false;
  var startX = 0, startY = 0;

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  var stops = [];
  (function buildStops() {
    var sRect = strip.getBoundingClientRect();
    var view = strip.clientWidth;
    var tabs = strip.querySelectorAll(".tab-btn");
    for (var i = 0; i < tabs.length; i++) {
      var r = tabs[i].getBoundingClientRect();
      var center = (sRect.right - r.right) + r.width / 2; /* distance from the start edge, RTL */
      var target = Math.round(Math.max(0, Math.min(max, center - view / 2)));
      if (!stops.length || Math.abs(target - stops[stops.length - 1]) > 12) stops.push(target);
    }
    if (stops.length < 3) {
      stops = [0, Math.round(max / 3), Math.round((2 * max) / 3), max];
    }
  })();

  var idx = 0, cur = 0;

  function clearTimers() {
    if (ticker) { clearTimeout(ticker); ticker = null; }
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
  }

  function glideTo(target, done) {
    var from = cur, t0 = Date.now();
    function tick() {
      if (paused) { ticker = null; return; }
      var p = Math.min(1, (Date.now() - t0) / STEP_MS);
      cur = from + (target - from) * ease(p);
      strip.scrollLeft = -cur;
      if (p < 1) {
        ticker = setTimeout(tick, TICK_MS);
      } else {
        ticker = null;
        cur = target;
        strip.scrollLeft = -cur;
        updateFade();
        done();
      }
    }
    tick();
  }

  function step() {
    if (paused) return;
    glideTo(stops[idx], function () {
      if (paused) return;
      holdTimer = setTimeout(function () {
        if (paused) return;
        idx = (idx + 1) % stops.length;
        step();
      }, HOLD_MS);
    });
  }

  function nearestIndex() {
    var best = 0, bd = Infinity;
    for (var i = 0; i < stops.length; i++) {
      var d = Math.abs(stops[i] - cur);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function pause() {
    if (paused) return;
    paused = true;
    clearTimers();
    cur = Math.abs(strip.scrollLeft);
  }

  function resumeNow() {
    if (!paused) return;
    clearTimers();
    paused = false;
    cur = Math.abs(strip.scrollLeft);
    idx = (nearestIndex() + 1) % stops.length;
    step();
  }

  function resumeLater() {
    if (!paused) return;
    if (resumeTimer) clearTimeout(resumeTimer);
    resumeTimer = setTimeout(function () {
      resumeTimer = null;
      resumeNow();
    }, RESUME_MS);
  }

  /* only a finger that lands on the strip itself pauses the cycle */
  function onTouchStart(e) {
    var t = e.touches && e.touches[0];
    onStrip = true;
    if (t) { startX = t.clientX; startY = t.clientY; }
    pause();
  }
  function onPointerDown(e) {
    onStrip = true;
    startX = e.clientX; startY = e.clientY;
    pause();
  }

  /* a finger that starts on the strip and then scrolls the page is not a strip touch: carry on at once */
  function checkGesture(x, y) {
    if (!onStrip || !paused) return;
    var dy = y - startY, dx = x - startX;
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      onStrip = false;
      resumeNow();
    }
  }
  function onTouchMove(e) {
    var t = e.touches && e.touches[0];
    if (t) checkGesture(t.clientX, t.clientY);
  }
  function onPointerMove(e) { checkGesture(e.clientX, e.clientY); }
  function onEndLater() { onStrip = false; resumeLater(); }
  function onEndNow() { onStrip = false; resumeNow(); }
  function onWheel() { pause(); resumeLater(); }

  strip.addEventListener("touchstart", onTouchStart, { passive: true });
  strip.addEventListener("pointerdown", onPointerDown, { passive: true });
  strip.addEventListener("touchmove", onTouchMove, { passive: true });
  strip.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("touchend", onEndLater, { passive: true });
  window.addEventListener("pointerup", onEndLater, { passive: true });
  window.addEventListener("touchcancel", onEndNow, { passive: true });
  window.addEventListener("pointercancel", onEndNow, { passive: true });
  strip.addEventListener("wheel", onWheel, { passive: true });

  holdTimer = setTimeout(step, 900);

  return () => {
    clearTimers();
    strip.removeEventListener("scroll", updateFade);
    window.removeEventListener("resize", updateFade);
    strip.removeEventListener("touchstart", onTouchStart);
    strip.removeEventListener("pointerdown", onPointerDown);
    strip.removeEventListener("touchmove", onTouchMove);
    strip.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("touchend", onEndLater);
    window.removeEventListener("pointerup", onEndLater);
    window.removeEventListener("touchcancel", onEndNow);
    window.removeEventListener("pointercancel", onEndNow);
    strip.removeEventListener("wheel", onWheel);
  };
}
