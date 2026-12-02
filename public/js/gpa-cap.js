// Keep every GPA entry within the 0–4 scale, including dynamically created fields.
(() => {
  const isGpaInput = (input) => input instanceof HTMLInputElement &&
    (input.matches("[data-gpa-limit]") || input.id === "prevGpaPageInput");

  const clampGpaInput = (input) => {
    if (!isGpaInput(input)) return;
    input.min = "0";
    input.max = "4";
    const value = Number.parseFloat(input.value);
    if (Number.isFinite(value) && value > 4) input.value = "4";
  };

  const removeQuickCalcButton = () => {
    document.querySelectorAll("button[onclick]")
      .forEach((button) => {
        if (button.getAttribute("onclick") === "skipProfileSetup()") button.remove();
      });
  };

  document.addEventListener("click", (event) => {
    const button = event.target.closest?.("button[onclick]");
    if (button?.getAttribute("onclick") === "skipProfileSetup()") {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("input", (event) => clampGpaInput(event.target), true);
  document.addEventListener("change", (event) => clampGpaInput(event.target), true);

  const clampExisting = () => document.querySelectorAll("input[data-gpa-limit], #prevGpaPageInput")
    .forEach(clampGpaInput);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", clampExisting, { once: true });
  } else {
    clampExisting();
  }

  const observeDom = () => {
    clampExisting();
    removeQuickCalcButton();
    new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof Element) {
          if (isGpaInput(node)) clampGpaInput(node);
          node.querySelectorAll?.("input[data-gpa-limit], #prevGpaPageInput").forEach(clampGpaInput);
          if (node.matches?.("button[onclick]") && node.getAttribute("onclick") === "skipProfileSetup()") node.remove();
          node.querySelectorAll?.("button[onclick]").forEach((button) => {
            if (button.getAttribute("onclick") === "skipProfileSetup()") button.remove();
          });
        }
      }));
    }).observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeDom, { once: true });
  } else {
    observeDom();
  }
})();

// When the student picks a different year (2, 3 or 4) in the profile form, always show the
// completed-courses page. A stale saved "already confirmed" flag used to skip it silently.
window.addEventListener("load", () => {
  const original = window.saveProfileData;
  if (typeof original !== "function" || original.__pastCoursesWrapped) return;
  const KEY = "hti_past_confirmed_batches";
  const text = (id) => (document.getElementById(id)?.textContent || "").trim();
  const wrapped = function () {
    const before = text("displayStudentBatch");
    const wanted = (document.getElementById("modalStudentBatch")?.value || "").trim();
    const firstYear = (typeof ALL_BATCHES !== "undefined" && ALL_BATCHES[0]) || "";
    let saved = null;
    let cleared = false;
    const closeBtn = document.getElementById("closeProfileModalBtn");
    const isRegistration = !!closeBtn && closeBtn.classList.contains("hidden");
    if (wanted && (wanted !== before || isRegistration) && wanted !== firstYear) {
      try { saved = localStorage.getItem(KEY); localStorage.removeItem(KEY); cleared = true; } catch (e) {}
    }
    const result = original.apply(this, arguments);
    if (cleared && text("displayStudentBatch") !== wanted && saved !== null) {
      try { localStorage.setItem(KEY, saved); } catch (e) {}
    }
    return result;
  };
  wrapped.__pastCoursesWrapped = true;
  window.saveProfileData = wrapped;
});

// Current-year courses section on the completed-courses page (years 2, 3 and 4).
// Unticked by default. Ticked courses count as earned hours (no grade) and stay out of the GPA table.
window.addEventListener("load", () => {
  const origRender = window.renderPastCoursesChecklist;
  const origCounters = window.updatePastModalCounters;
  const origSave = window.savePastCoursesSelection;
  const origPrevPage = window.openPrevGpaPage;
  if (typeof origRender !== "function" || origRender.__cyWrapped) return;

  const batchName = () => (document.getElementById("displayStudentBatch")?.innerText || "").trim();

  window.renderPastCoursesChecklist = function (currentBatch) {
    const result = origRender.apply(this, arguments);
    try {
      const idx = ALL_BATCHES.indexOf(currentBatch);
      const container = document.getElementById("pastCoursesListContainer");
      if (idx < 1 || !container) return result;
      const level = String(idx + 1);
      const recorded = {};
      ALL_BATCHES.slice(0, idx).forEach((b) => SEMESTER_CONFIGS.forEach((s) => {
        ((allYearsCourses[b] && allYearsCourses[b][s.id]) || []).forEach((c) => {
          const code = extractCourseCode(c.searchVal);
          if (code) recorded[code] = c.grade;
        });
      }));
      const list = COURSE_CATALOG.filter((c) => {
        if (c.type !== "إجباري") return false;
        const m = c.code.match(/\d{3}/);
        return m && m[0].charAt(0) === level;
      });
      if (!list.length) return result;
      const total = list.reduce((s, c) => s + c.credits, 0);
      const section = document.createElement("div");
      section.id = "currentYearSection";
      section.className = "bg-white p-4 sm:p-5 rounded-2xl border border-sky-200 shadow-2xs space-y-3";
      section.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-sky-100">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded-lg bg-sky-600 text-white font-black text-xs flex items-center justify-center">${level}</span>
            <h4 class="text-sm font-extrabold text-slate-800">مواد سنتك الحالية (${currentBatch})</h4>
          </div>
          <span class="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-lg">${list.length} مقررات · ${total} ساعة</span>
        </div>
        <p class="text-[11px] font-bold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">علّم فقط المواد التي أنهيتها فعلاً من سنتك الحالية (مثل الفصل الأول). غير المعلّمة تظل متاحة للتسجيل.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>`;
      const grid = section.querySelector(".grid");
      list.forEach((c) => {
        const checked = (c.code in recorded) && recorded[c.code] !== "F";
        const safe = c.code.replace(/\s+/g, "_");
        const label = document.createElement("label");
        label.className = "past-course-row flex items-center justify-between gap-2 p-2.5 bg-slate-50 hover:bg-sky-50/50 rounded-xl border border-slate-200 hover:border-sky-300 transition cursor-pointer select-none";
        label.dataset.search = `${c.code} ${c.codeAr || ""} ${c.nameAr} ${c.nameEn}`;
        label.innerHTML = `
          <div class="flex items-center gap-2.5 overflow-hidden">
            <input type="checkbox" id="cy_chk_${safe}" data-code="${c.code}" data-credits="${c.credits}" onchange="updatePastModalCounters()" ${checked ? "checked" : ""} class="cy-course-checkbox w-4 h-4 text-sky-600 rounded cursor-pointer shrink-0">
            <div class="truncate">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-mono font-black text-slate-800 text-[11px] bg-white px-1.5 py-0.5 rounded border border-slate-200" dir="ltr">${c.code}</span>
                <strong class="text-xs text-slate-800 truncate">${c.nameAr}</strong>
              </div>
              <span class="text-[9px] text-slate-400 font-medium block truncate" dir="ltr">${c.nameEn}</span>
            </div>
          </div>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200 shrink-0">${c.credits} س</span>`;
        grid.appendChild(label);
      });
      const electiveSection = Array.from(container.children).find((child) =>
        child.querySelector?.("h4")?.textContent?.includes("المقررات الاختيارية التخصصية")
      );
      if (electiveSection) container.insertBefore(section, electiveSection);
      else container.appendChild(section);
      window.updatePastModalCounters();
    } catch (e) { console.error(e); }
    return result;
  };
  window.renderPastCoursesChecklist.__cyWrapped = true;

  window.updatePastModalCounters = function () {
    const result = origCounters.apply(this, arguments);
    let h = 0, n = 0;
    document.querySelectorAll(".cy-course-checkbox:checked").forEach((chk) => {
      n++; h += parseInt(chk.dataset.credits) || 3;
    });
    const hEl = document.getElementById("pastModalHoursCount");
    const cEl = document.getElementById("pastModalCoursesCount");
    if (hEl) hEl.innerText = (parseInt(hEl.innerText) || 0) + h;
    if (cEl) cEl.innerText = (parseInt(cEl.innerText) || 0) + n;
    return result;
  };

  window.savePastCoursesSelection = function () {
    const picked = Array.from(document.querySelectorAll(".cy-course-checkbox:checked"))
      .map((chk) => ({ code: chk.dataset.code, credits: parseInt(chk.dataset.credits) || 3 }));
    const batch = batchName();
    const idx = ALL_BATCHES.indexOf(batch);
    const modal = document.getElementById("past-courses-modal");
    window.__cyExtra = { hours: picked.reduce((s, p) => s + p.credits, 0), count: picked.length };
    const result = origSave.apply(this, arguments);
    const saved = modal && modal.classList.contains("hidden");
    if (!saved || idx < 1) { window.__cyExtra = null; return result; }
    try {
      const target = ALL_BATCHES[idx - 1];
      if (!allYearsCourses[target]) allYearsCourses[target] = { term_1: [], term_2: [], summer_term: [] };
      picked.forEach((p) => {
        const cat = COURSE_CATALOG.find((c) => c.code.toUpperCase() === p.code.toUpperCase());
        const sched = (typeof STANDARD_COURSE_SCHEDULE !== "undefined" && STANDARD_COURSE_SCHEDULE[p.code]) || {};
        const sem = allYearsCourses[target][sched.semId] ? sched.semId : "term_1";
        allYearsCourses[target][sem].push({
          searchVal: cat ? `${cat.code} - ${cat.nameAr} (${cat.nameEn})` : p.code,
          credits: p.credits, grade: "", gradeConfirmed: false, isRetake: false
        });
      });
      const hoursInput = document.getElementById("prevHoursInput");
      if (hoursInput && window.__cyExtra.hours) {
        hoursInput.value = (parseFloat(hoursInput.value) || 0) + window.__cyExtra.hours;
      }
      if (typeof handlePrevDataInput === "function") handlePrevDataInput(false);
      recalculateAll();
      autoSaveAll();
    } catch (e) { console.error(e); }
    return result;
  };

  window.openPrevGpaPage = function (earnedHours, coursesCount) {
    const x = window.__cyExtra || { hours: 0, count: 0 };
    window.__cyExtra = null;
    return origPrevPage.call(this, earnedHours + x.hours, coursesCount + x.count);
  };
});


// Hide the previous quality-points card without changing the value used in calculations.
window.addEventListener("load", () => {
  const display = document.getElementById("prevPointsDisplay");
  const card = display?.parentElement?.parentElement;
  if (card) card.style.display = "none";
});

// CGPA card grade labels follow the HTI CS bylaw letter scale.
// Bylaw letter points: A+ 4.00, A 3.70, A- 3.40, B+ 3.20, B 3.00, B- 2.80, C+ 2.60,
// C 2.40, C- 2.20, D+ 2.00, D 1.50, D- 1.00, F 0. Each card band starts at its letter's
// point value. The top band A+ is reserved for 4.00; A covers 3.70-3.99. Any CGPA under 2.00 keeps the probation wording.
//
// The number shown on the card never crosses a threshold that the real CGPA has not
// reached. Every bylaw rule sits on a two-decimal point (2.00 the warning and graduation
// line, 3.00 and 1.00 the credit caps, 3.70 the A band), but the real CGPA is points ÷
// hours: 1.9954 is under 2.00 while plain rounding prints "2.00" and reads as passing,
// and 3.695 would print "3.70" under a band that starts at 3.70. Rounding stays as usual
// except when it would jump over a threshold the real value has not reached; then the
// card shows the value just below it (1.9954 -> 1.99, 3.695 -> 3.69). Warnings, credit
// caps and bands keep comparing the real CGPA, so no threshold itself moves.
(function () {
  // اسم التقدير في كارت المعدل يأتي من GRADE_FULL_NAMES (config.js) وحده، حتى لا تختلف
  // تسمية الشريط عن بقية الموقع (السجل، حاسبة الإعادة، الأدوات). التقييم بالإنذار يُضاف
  // للمعدلات تحت 2.00 لأنه وصف حالة من اللائحة (المادة 21)، لا اسم تقدير.
  var gradeName = function (letter) {
    try {
      if (typeof GRADE_FULL_NAMES !== "undefined" && GRADE_FULL_NAMES && GRADE_FULL_NAMES[letter]) {
        return GRADE_FULL_NAMES[letter];
      }
    } catch (e) { }
    return letter;
  };
  // [الحد الأدنى, الحرف, نص الشرح, هل يظهر وصف الإنذار]
  var BANDS = [
    [4.00, "A+", "أداء أكاديمي استثنائي وممتاز جداً 🌟", false],
    [3.70, "A", "معدل ممتاز وقريب من القمة 🌟", false],
    [3.40, "A-", "معدل ممتاز وقريب من القمة 🌟", false],
    [3.20, "B+", "معدل جيد جداً ومؤهل لمرتبة الشرف 👏", false],
    [3.00, "B", "معدل جيد جداً، ومحتاج شوية مجهود للوصول للمرتبة الأعلى 👏", false],
    [2.80, "B-", "معدل جيد جداً منخفض 👍", false],
    [2.60, "C+", "معدل جيد مرتفع 👍", false],
    [2.40, "C", "معدل مستقر في النطاق الجيد 👍", false],
    [2.20, "C-", "معدل في نهاية النطاق الجيد، حاول ترفعه 💪", false],
    [2.00, "D+", "فوق الحد الأدنى للتخرج مباشرة ⚠️", false],
    [1.50, "D", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true],
    [1.00, "D-", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true],
    [-1, "F", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true]
  ];
  var bandLabel = function (band) {
    return gradeName(band[1]) + (band[3] ? " / إنذار أكاديمي" : "");
  };
  // Every two-decimal threshold the site compares a CGPA against: bylaw Arts. 14 and 21
  // (1.00, 2.00, 3.00) and the letter bands above (1.50 through 4.00). The 3.60 step left
  // in main.js's old label code is superseded by these bands, so it is not one.
  var THRESHOLDS = [1.00, 1.50, 2.00, 2.20, 2.40, 2.60, 2.80, 3.00, 3.20, 3.40, 3.70, 4.00];
  var displayCgpa = function (v) {
    v = Math.round(v * 1e9) / 1e9;
    var r = Math.round(v * 100) / 100;
    for (var i = 0; i < THRESHOLDS.length; i++) {
      var t = THRESHOLDS[i];
      if (v < t && r >= t) r = Math.round((t - 0.01) * 100) / 100;
    }
    return r;
  };
  window._displayCgpa = displayCgpa;
  // Real CGPA from the engine (main.js stores points ÷ hours, rounded only at 9 decimals).
  var realCgpa = function () {
    var calc = window.lastCgpaCalc;
    if (!calc || typeof calc.cgpa !== "number" || !isFinite(calc.cgpa) || !(calc.hours > 0)) return null;
    return calc.cgpa;
  };
  var bandFor = function (v) {
    for (var i = 0; i < BANDS.length; i++) {
      if (v >= BANDS[i][0]) return BANDS[i];
    }
    return BANDS[BANDS.length - 1];
  };
  var apply = function () {
    var L = document.getElementById("cgpaGradeLetter");
    var T = document.getElementById("cgpaEstimateText");
    var D = document.getElementById("cumulativeGpaDisplay");
    if (!L || !T || !D) return;
    var truth = realCgpa();
    if (truth !== null) {
      var shown = displayCgpa(truth).toFixed(2);
      if (D.textContent.trim() !== shown) D.textContent = shown;
    }
    var v = parseFloat(D.textContent);
    if (!(v > 0)) return; // no courses yet: keep main.js's empty state ("-")
    var band = bandFor(v);
    var label = bandLabel(band);
    if (L.textContent !== label) L.textContent = label;
    if (T.textContent !== band[2]) T.textContent = band[2];
  };
  // نفس الدالة متاحة لأي شاشة أخرى (السجل، الأدوات) حتى تُطبق قاعدة العرض واحدة في كل مكان.
  window._gpaDisplay = displayCgpa;
  // شريط تقدير المعدل من نفس مصدر أسماء التقديرات (GRADE_FULL_NAMES) لكل من يسأل.
  window._cgpaBandFor = function (v) {
    var band = bandFor(v);
    return { label: bandLabel(band), text: band[2] };
  };
  // The "كيف حُسب هذا المعدل؟" box repeats the CGPA as points ÷ hours; keep that number
  // equal to the card so the two lines on screen never disagree.
  var syncExplanation = function () {
    var box = document.getElementById("calcExplanationText");
    var D = document.getElementById("cumulativeGpaDisplay");
    if (!box || !D) return;
    var strong = box.querySelector("strong");
    if (!strong) return;
    var shown = D.textContent.trim();
    if (shown && strong.textContent.trim() !== shown) strong.textContent = shown;
  };
  window.addEventListener("load", function () {
    ["cgpaGradeLetter", "cgpaEstimateText", "cumulativeGpaDisplay"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) new MutationObserver(apply).observe(el, { childList: true, characterData: true, subtree: true });
    });
    var explain = document.getElementById("calcExplanationText");
    if (explain) new MutationObserver(syncExplanation).observe(explain, { childList: true, characterData: true, subtree: true });
    apply();
  });
})();

// التدريب الصيفي: الأهلية تُراجع بعد كل إعادة حساب، وليس عند التعليم فقط (المادة 22).
// لو نزلت الساعات المكتسبة تحت 30 تُزال علامات التدريب تلقائياً، وإزالة الأولى تُزيل الثانية معها.
// يعمل مؤجلاً بعد انتهاء سلسلة الحسابات حتى لا يتأثر بالحالات الوسيطة أثناء الاستعادة أو التراجع.
window.addEventListener("load", () => {
  const origRecalc = window.recalculateAll;
  if (typeof origRecalc !== "function" || origRecalc.__summerTrainingGuard) return;
  let scheduled = false;
  const enforce = () => {
    scheduled = false;
    const earnedEl = document.getElementById("gradEarnedHours");
    if (!earnedEl) return;
    const earned = parseInt(earnedEl.innerText) || 0;
    const cb1 = document.getElementById("checkSummerTrain1");
    const cb2 = document.getElementById("checkSummerTrain2");
    const t1 = !!(cb1 && cb1.checked);
    const t2 = !!(cb2 && cb2.checked);
    const keep1 = t1 && earned >= 30;
    const keep2 = t2 && keep1;
    if (keep1 === t1 && keep2 === t2) return;
    if (cb1) cb1.checked = keep1;
    if (cb2) cb2.checked = keep2;
    try {
      if (typeof summerTrainingState !== "undefined" && summerTrainingState) {
        summerTrainingState.train1 = keep1;
        summerTrainingState.train2 = keep2;
      }
    } catch (e) { console.error(e); }
    origRecalc.call(window);
    if (typeof autoSaveAll === "function") autoSaveAll();
    // الإزالة التلقائية تُدمَج في خطوة التاريخ التي سبببها (مثل حذف المقرر)
    // حتى يسترجعها التراجع معها بخطوة واحدة بدل لقطة منفصلة غير متسقة.
    try {
      if (typeof historyManager !== "undefined" && historyManager && typeof historyManager.amendTopSnapshot === "function") {
        historyManager.amendTopSnapshot();
      }
    } catch (e) { console.error(e); }
  };
  const wrapped = function () {
    const result = origRecalc.apply(this, arguments);
    if (!scheduled) {
      scheduled = true;
      setTimeout(() => {
        try { enforce(); } catch (e) { console.error(e); }
      }, 0);
    }
    return result;
  };
  wrapped.__summerTrainingGuard = true;
  window.recalculateAll = wrapped;
  try { enforce(); } catch (e) { console.error(e); }
});

// Previous-CGPA field: show at most two decimals. The year-advance step and restored saves
// can put a long value (e.g. 3.1235) in the field. Round it like the card does
// (never across a bylaw threshold the real value has not reached) before every recalculation.
// A field the student is typing in is left alone.
window.addEventListener("load", () => {
  const origRecalc = window.recalculateAll;
  if (typeof origRecalc !== "function" || origRecalc.__prevGpa2dp) return;
  const tidy = () => {
    const el = document.getElementById("prevGpaInput");
    if (!el || document.activeElement === el) return;
    const raw = String(el.value || "");
    const dot = raw.indexOf(".");
    if (dot < 0 || raw.length - dot - 1 <= 2) return;
    const v = parseFloat(raw);
    if (!Number.isFinite(v) || v < 0) return;
    const r = typeof window._displayCgpa === "function"
      ? window._displayCgpa(v)
      : Math.round(v * 100) / 100;
    el.value = r.toFixed(2);
  };
  const wrapped = function () {
    try { tidy(); } catch (e) { console.error(e); }
    return origRecalc.apply(this, arguments);
  };
  wrapped.__prevGpa2dp = true;
  window.recalculateAll = wrapped;
});
