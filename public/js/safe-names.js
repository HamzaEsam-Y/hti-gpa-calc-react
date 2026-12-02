/* safe-names.js - custom course names/codes: no HTML, no broken quotes.
   1) Cleans localStorage before the app reads it.
   2) Cleans text typed in course search boxes before any other handler runs.
   3) Makes the "+ add" box work for names with apostrophes/backslashes. */
(function () {
  function clean(s) {
    return String(s).replace(/</g, "\u2039").replace(/>/g, "\u203A").replace(/"/g, "\u201D");
  }
  function walk(v) {
    if (typeof v === "string") { var c = clean(v); if (c !== v) changed = true; return c; }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") { var o = {}; Object.keys(v).forEach(function (k) { o[k] = walk(v[k]); }); return o; }
    return v;
  }
  var changed = false;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i), raw = localStorage.getItem(k);
      if (!raw || !/[<>"]/.test(raw)) continue;
      var parsed;
      try { parsed = JSON.parse(raw); } catch (e) { continue; }
      if (typeof parsed !== "object" || parsed === null) continue;
      changed = false;
      var out = walk(parsed);
      if (changed) localStorage.setItem(k, JSON.stringify(out));
    }
  } catch (e) { console.error("safe-names storage clean failed", e); }

  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || !t.id || !(/^search_/.test(t.id) || t.id === "pastCoursesSearchInput")) return;
    if (/[<>"]/.test(t.value)) t.value = clean(t.value);
  }, true);

  window.addEventListener("load", function () {
    try {
      if (typeof COURSE_CATALOG !== "undefined") {
        COURSE_CATALOG.forEach(function (c) {
          if (!c.isCustom) return;
          ["code", "codeAr", "nameAr", "nameEn"].forEach(function (f) { if (typeof c[f] === "string") c[f] = clean(c[f]); });
        });
      }
    } catch (e) {}
    if (typeof window.handleCourseSearchInput !== "function") return;
    var orig = window.handleCourseSearchInput;
    window.handleCourseSearchInput = function (e, rowId, isBestWorst) {
      var r = orig.apply(this, arguments);
      try {
        var box = document.getElementById("autocomplete_" + rowId);
        var el = box && box.querySelector('[onclick^="addCustomCourseFromSearch"]');
        if (el) {
          var q = (e.target.value || "").trim();
          el.removeAttribute("onclick");
          el.addEventListener("click", function () { addCustomCourseFromSearch(rowId, q, !!isBestWorst); });
        }
      } catch (err) { console.error(err); }
      return r;
    };
  });
})();
