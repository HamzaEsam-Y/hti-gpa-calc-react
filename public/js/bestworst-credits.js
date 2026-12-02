/* bestworst-credits.js - ساعات المقرر في أداة أفضل/أسوأ سيناريو تُقفل تلقائياً
   لمقررات الكتالوج بنفس منطق الحاسبة الرئيسية (الكاتالوج هو المصدر)، فتبقى
   الساعات مطابقة للائحة ولا يمكن تغييرها يدوياً لمادة معروفة. */
(function () {
  function lockRow(row) {
    if (!row || !row.querySelector) return;
    var input = row.querySelector('input[type="text"]');
    var sel = row.querySelector("select");
    if (!input || !sel) return;
    var code = "";
    try { code = (typeof extractCourseCode === "function") ? extractCourseCode(input.value || "") : ""; } catch (e) { code = ""; }
    var cat = null;
    try {
      if (code && typeof COURSE_CATALOG !== "undefined") {
        cat = COURSE_CATALOG.find(function (c) {
          return !c.isCustom && String(c.code).toUpperCase() === String(code).toUpperCase();
        });
      }
    } catch (e) { cat = null; }

    if (cat && cat.credits) {
      var val = String(cat.credits);
      if (!sel.querySelector('option[value="' + val + '"]')) {
        var o = document.createElement("option");
        o.value = val;
        o.textContent = val + " ساعة";
        sel.appendChild(o);
      }
      if (sel.value !== val) sel.value = val;
      sel.disabled = true;
      sel.title = "ساعات المقرر ثابتة حسب الكتالوج";
    } else {
      sel.disabled = false;
      sel.title = "";
    }
  }

  function lockAll() {
    var rows = document.querySelectorAll("#bestWorstCoursesTable tr");
    for (var i = 0; i < rows.length; i++) lockRow(rows[i]);
  }

  function start() {
    var tbody = document.getElementById("bestWorstCoursesTable");
    if (!tbody) return;
    tbody.addEventListener("input", function (e) {
      var tr = e.target.closest ? e.target.closest("tr") : null;
      if (tr) setTimeout(function () { lockRow(tr); }, 0);
    }, true);
    tbody.addEventListener("change", function (e) {
      var tr = e.target.closest ? e.target.closest("tr") : null;
      if (tr) lockRow(tr);
    }, true);
    new MutationObserver(function () { lockAll(); }).observe(tbody, { childList: true });
    lockAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
