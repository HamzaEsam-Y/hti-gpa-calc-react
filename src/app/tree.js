import { COURSE_CATALOG, normalizeSearchText, extractCourseCode } from "../engine/catalog.js";
import { ALL_BATCHES, SEMESTER_CONFIGS } from "../engine/config.js";

function highlightMatch(text, query) { return text; }

function getStudentPassedCoursesSet(state) {
  const passed = new Set();
  const batchIdx = ALL_BATCHES.indexOf(state.batch || "الفرقة الأولى");
  ALL_BATCHES.forEach((b) => {
    const semData = state.allYearsCourses[b] || {};
    const isPriorBatchRec = ALL_BATCHES.indexOf(b) < batchIdx;
    SEMESTER_CONFIGS.forEach((sem) => {
      (semData[sem.id] || []).forEach((c) => {
        if (c.grade !== "F" && c.grade !== "W" && (c.grade || isPriorBatchRec)) {
          const code = extractCourseCode(c.searchVal);
          if (code) passed.add(code);
        }
      });
    });
  });
  return passed;
}
function getStudentFailedCoursesSet(state, passedSet) {
  const failed = new Set();
  ALL_BATCHES.forEach((b) => {
    const semData = state.allYearsCourses[b] || {};
    SEMESTER_CONFIGS.forEach((sem) => {
      (semData[sem.id] || []).forEach((c) => {
        if (c.grade === "F") { const code = extractCourseCode(c.searchVal); if (code && !passedSet.has(code)) failed.add(code); }
      });
    });
  });
  return failed;
}

    function renderCoursesTree(filterQuery = "") {
      const grid = document.getElementById("coursesTreeGrid");
      if (!grid) return;
      grid.innerHTML = "";

      const normFilter = normalizeSearchText(filterQuery);

      const filtered = COURSE_CATALOG.filter(c => {
        if (!normFilter) return true;
        const prereqCourse = (c.prereq && c.prereq !== '-' && c.prereq !== 'To be determined')
          ? COURSE_CATALOG.find(other => other.code.toUpperCase() === c.prereq.toUpperCase())
          : null;
        const prereqNameAr = prereqCourse ? prereqCourse.nameAr : '';

        return (
          normalizeSearchText(c.code).includes(normFilter) ||
          normalizeSearchText(c.codeAr).includes(normFilter) ||
          normalizeSearchText(c.nameAr).includes(normFilter) ||
          normalizeSearchText(c.nameEn).includes(normFilter) ||
          normalizeSearchText(c.prereq).includes(normFilter) ||
          normalizeSearchText(prereqNameAr).includes(normFilter)
        );
      });

      document.getElementById("totalTreeCount").innerText = filtered.length;

      if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm font-bold">لا توجد مادة تطابق بحثك في الشجرة الأكاديمية</div>`;
        return;
      }

      filtered.forEach(course => {
        // حساب المواد التي تفتحها هذه المادة (التي تجعل هذه المادة متطلباً لها)
        const unlockedCourses = COURSE_CATALOG.filter(other => {
          if (!other.prereq || other.prereq === "-") return false;
          // التحقق مما إذا كان كود هذه المادة مذكوراً في متطلبات المادة الأخرى
          return other.prereq.toUpperCase().includes(course.code.toUpperCase());
        });

        const card = document.createElement("div");
        card.className = "bg-white rounded-2xl p-5 shadow-sm border border-slate-200/90 hover:border-teal-400 transition-all flex flex-col justify-between";

        const typeBadge = course.type === "إجباري"
          ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">إجباري</span>`
          : `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">اختياري</span>`;

        // تجهيز عرض المتطلب السابق بالاسم والكود
        let prereqHtml = "";
        if (!course.prereq || course.prereq === "-") {
          prereqHtml = `<span class="text-slate-400 font-medium text-xs">لا يوجد (مقرر استهلالي)</span>`;
        } else if (course.prereq === "To be determined") {
          prereqHtml = `<span class="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-xs">يُحدد لاحقاً</span>`;
        } else {
          const prereqCourse = COURSE_CATALOG.find(c => c.code.toUpperCase() === course.prereq.toUpperCase());
          if (prereqCourse) {
            prereqHtml = `
              <span class="inline-flex items-center gap-1.5 bg-rose-50 text-rose-900 border border-rose-200 text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm" title="${prereqCourse.nameEn}">
                <span class="font-mono text-rose-700 font-black" dir="ltr">${highlightMatch(prereqCourse.code, filterQuery)}</span>
                <span class="text-rose-950 font-extrabold">${highlightMatch(prereqCourse.nameAr, filterQuery)}</span>
              </span>
            `;
          } else {
            prereqHtml = `<span class="font-mono font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-xs" dir="ltr">${course.prereq}</span>`;
          }
        }

        let unlockedHtml = "";
        if (unlockedCourses.length > 0) {
          unlockedHtml = `
            <div class="mt-3 pt-3 border-t border-slate-100">
              <span class="block text-[11px] font-extrabold text-teal-800 mb-1.5 flex items-center gap-1">
                <i data-lucide="unlock" class="w-3.5 h-3.5"></i>
                <span>تفتح لك بعد اجتيازها (${unlockedCourses.length} مقررات):</span>
              </span>
              <div class="flex flex-wrap gap-1.5">
                ${unlockedCourses.map(u => `
                  <span class="inline-flex items-center gap-1 bg-teal-50 text-teal-900 border border-teal-200 text-[10px] font-bold px-2 py-1 rounded-lg" title="${u.nameAr}">
                    <span class="font-mono text-teal-700 font-black" dir="ltr">${u.code}</span>
                    <span class="truncate max-w-[130px]">${u.nameAr}</span>
                  </span>
                `).join('')}
              </div>
            </div>
          `;
        } else {
          unlockedHtml = `
            <div class="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-400 italic">
              لا توجد مقررات تالية مباشرة (أو مقرر تخرج / اختياري نهائي).
            </div>
          `;
        }

        card.innerHTML = `
          <div>
            <div class="flex items-start justify-between gap-2 mb-2">
              <div class="flex items-center gap-2">
                <span class="font-mono font-black text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 text-xs" dir="ltr">${highlightMatch(course.code, filterQuery)}</span>
                <span class="font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded text-[11px]">${highlightMatch(course.codeAr, filterQuery)}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">${course.credits} ساعات</span>
                ${typeBadge}
              </div>
            </div>

            <h4 class="text-sm font-extrabold text-slate-900 mb-0.5">${highlightMatch(course.nameAr, filterQuery)}</h4>
            <p class="text-xs text-slate-500 font-medium mb-3" dir="ltr">${highlightMatch(course.nameEn, filterQuery)}</p>

            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-xs">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-slate-500 font-semibold shrink-0">المتطلب السابق اللازم:</span>
                ${prereqHtml}
              </div>
            </div>
          </div>

          ${unlockedHtml}
        `;
        grid.appendChild(card);
      });
      if (window.lucide) window.lucide.createIcons();
    }

    function renderVisualPrerequisitesGraph(state, filterQuery = "") {
      const container = document.getElementById("coursesVisualGraphContainer");
      if (!container) return;
      container.innerHTML = "";

      const normFilter = normalizeSearchText(filterQuery);
      const passedSet = getStudentPassedCoursesSet(state);
      const failedSet = getStudentFailedCoursesSet(state, passedSet);
      let matchedTotal = 0;

      // تقسيم المقررات لمستويات أكاديمية (Level 100, 200, 300, 400)
      const levels = [
        { id: "100", title: "المستوى التأسيسي (100) — مقررات الفرقة الأولى", badge: "bg-emerald-100 text-emerald-800 border-emerald-300" },
        { id: "200", title: "المستوى الوسيط (200) — مقررات الفرقة الثانية", badge: "bg-blue-100 text-blue-800 border-blue-300" },
        { id: "300", title: "المستوى المتقدم (300) — مقررات الفرقة الثالثة", badge: "bg-indigo-100 text-indigo-800 border-indigo-300" },
        { id: "400", title: "مستوى التخصص والتخرج (400) — مقررات الفرقة الرابعة", badge: "bg-purple-100 text-purple-800 border-purple-300" }
      ];

      levels.forEach(lvl => {
        // فلترة مقررات هذا المستوى
        const lvlCourses = COURSE_CATALOG.filter(c => {
          const m = c.code.match(/\d{3}/);
          const cLvl = m ? m[0].charAt(0) + "00" : "100";
          if (cLvl !== lvl.id) return false;

          if (!normFilter) return true;
          return (
            normalizeSearchText(c.code).includes(normFilter) ||
            normalizeSearchText(c.codeAr).includes(normFilter) ||
            normalizeSearchText(c.nameAr).includes(normFilter) ||
            normalizeSearchText(c.nameEn).includes(normFilter) ||
            normalizeSearchText(c.prereq).includes(normFilter)
          );
        });

        matchedTotal += lvlCourses.length;
        if (lvlCourses.length === 0) return;

        const levelSection = document.createElement("div");
        levelSection.className = "bg-white p-5 rounded-3xl border border-slate-200/90 shadow-sm space-y-4";

        levelSection.innerHTML = `
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2.5">
              <span class="w-8 h-8 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shadow-xs">${lvl.id}</span>
              <div>
                <h4 class="font-black text-slate-900 text-sm sm:text-base">${lvl.title}</h4>
                <p class="text-[11px] text-slate-500">خريطة تسلسل المقررات وتصنيف حالتها بناءً على سجلك الفعلي</p>
              </div>
            </div>
            <span class="text-xs font-bold px-3 py-1 rounded-xl border ${lvl.badge}">${lvlCourses.length} مقررات</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            ${lvlCourses.map(c => {
              const isPassed = passedSet.has(c.code.toUpperCase());
              const prereqCode = (c.prereq && c.prereq !== "-" && c.prereq !== "To be determined") ? c.prereq.toUpperCase() : null;
              const isPrereqPassed = !prereqCode || passedSet.has(prereqCode);
              const isFailed = !isPassed && failedSet.has(c.code.toUpperCase());
              const isUnlocked = !isPassed && !isFailed && isPrereqPassed;
              const isLocked = !isPassed && !isFailed && !isPrereqPassed;

              let cardBorderClass = "border-slate-200 bg-slate-50/70 opacity-80 hover:opacity-100";
              let statusBadge = '<span class="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">مغلقة 🔒</span>';

              if (isPassed) {
                cardBorderClass = "border-emerald-300 bg-emerald-50/50 shadow-xs hover:border-emerald-500";
                statusBadge = '<span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">مجتازة بنجاح ✓</span>';
              } else if (isFailed) {
                cardBorderClass = "border-rose-300 bg-rose-50/60 shadow-xs hover:border-rose-500";
                statusBadge = '<span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300">راسب - يحتاج إعادة ⚠️</span>';
              } else if (isUnlocked) {
                cardBorderClass = "border-amber-300 bg-amber-50/40 shadow-xs hover:border-amber-500 ring-2 ring-amber-400/20";
                statusBadge = '<span class="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">جاهزة للتسجيل 🚀</span>';
              }

              const prereqCourseObj = prereqCode ? COURSE_CATALOG.find(cat => cat.code.toUpperCase() === prereqCode) : null;
              const prereqDisplay = prereqCode 
                ? `<span class="text-rose-700 font-bold">${prereqCode} ${prereqCourseObj ? '(' + prereqCourseObj.nameAr + ')' : ''}</span>`
                : '<span class="text-slate-400 font-medium">لا يوجد (مقرر استهلالي)</span>';

              return `
                <div class="p-3.5 rounded-2xl border transition-all ${cardBorderClass} flex flex-col justify-between group">
                  <div>
                    <div class="flex items-center justify-between gap-1.5 mb-1.5">
                      <span class="font-mono text-xs font-black text-slate-900 bg-white px-2 py-0.5 rounded-lg border border-slate-200" dir="ltr">${c.code}</span>
                      ${statusBadge}
                    </div>
                    <h5 class="text-xs font-black text-slate-900 group-hover:text-teal-700 transition-colors">${c.nameAr}</h5>
                    <p class="text-[10px] text-slate-500 font-medium mb-2.5 truncate" dir="ltr">${c.nameEn}</p>
                  </div>

                  <div class="pt-2 border-t border-slate-200/70 text-[10px] space-y-1">
                    <div class="flex items-center justify-between">
                      <span class="text-slate-500 font-semibold">المتطلب السابق:</span>
                      ${prereqDisplay}
                    </div>
                    <div class="flex items-center justify-between text-slate-400">
                      <span>الساعات: ${c.credits} س</span>
                      <span>${c.type}</span>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;

        container.appendChild(levelSection);
      });

      const cnt = document.getElementById("totalTreeCount");
      if (cnt) cnt.innerText = matchedTotal;
      if (matchedTotal === 0) {
        container.innerHTML = `<div class="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm font-bold">لا توجد مادة تطابق بحثك في الشجرة الأكاديمية</div>`;
      }

      if (window.lucide) window.lucide.createIcons();
    }

export { renderCoursesTree, renderVisualPrerequisitesGraph };

const BTN_ON = "flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 bg-teal-600 text-white shadow-md shadow-teal-600/20";
const BTN_OFF = "flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200";

export function initTree(getState) {
  let mode = "graph";
  const q = () => document.getElementById("treeSearchInput")?.value || "";
  function setMode(m) {
    mode = m;
    const g = document.getElementById("coursesVisualGraphContainer"), c = document.getElementById("coursesTreeGrid");
    const bg = document.getElementById("btn-tree-graph"), bc = document.getElementById("btn-tree-cards");
    if (m === "graph") {
      g && g.classList.remove("hidden"); c && c.classList.add("hidden");
      if (bg) bg.className = BTN_ON; if (bc) bc.className = BTN_OFF;
      renderVisualPrerequisitesGraph(getState(), q());
    } else {
      g && g.classList.add("hidden"); c && c.classList.remove("hidden");
      if (bc) bc.className = BTN_ON; if (bg) bg.className = BTN_OFF;
      renderCoursesTree(q());
    }
    if (window.lucide) window.lucide.createIcons();
  }
  const onG = () => setMode("graph"), onC = () => setMode("cards");
  const onS = (e) => { const v = e.target.value || ""; if (mode === "graph") renderVisualPrerequisitesGraph(getState(), v); else renderCoursesTree(v); };
  const bg = document.getElementById("btn-tree-graph"), bc = document.getElementById("btn-tree-cards"), si = document.getElementById("treeSearchInput");
  bg && bg.addEventListener("click", onG); bc && bc.addEventListener("click", onC); si && si.addEventListener("input", onS);
  renderCoursesTree("");
  return () => { bg && bg.removeEventListener("click", onG); bc && bc.removeEventListener("click", onC); si && si.removeEventListener("input", onS); };
}

export function refreshTreeGraph(state) {
  renderVisualPrerequisitesGraph(state, document.getElementById("treeSearchInput")?.value || "");
}
