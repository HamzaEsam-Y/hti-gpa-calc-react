// Backup restore: validate the file before applying, keep current data on error,
// and push undo steps so a restore can be reverted. Replaces handleRestoreBackup (ui.js).
(() => {
  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const isStr = (v) => typeof v === "string";
  const isNumStr = (v) => typeof v === "string" || (typeof v === "number" && isFinite(v));
  const isBool = (v) => typeof v === "boolean";

  // حدود النسخة الاحتياطية: الفصل الواحد لا يزيد عن 20 مقرراً والسجل كله عن 200،
  // فتُرفض الملفات الضخمة قبل أي رندر بدل أن تُجمّد الصفحة.
  const MAX_ROWS_PER_TERM = 20;
  const MAX_ROWS_TOTAL = 200;
  // القيم الوحيدة التي تتيحها قائمة الساعات في الجدول
  const VALID_CREDITS = ["2", "3"];

  // التقديرات التي يمكن للتطبيق تخزينها: سلم اللائحة + W (انسحاب بعذر) + "" (صف لم يُختر تقديره)
  function validGrades() {
    const set = new Set(["", "W"]);
    try {
      Object.keys(GRADE_POINTS || {}).forEach((g) => set.add(g));
    } catch (e) {}
    if (set.size <= 2) {
      ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "F"].forEach((g) => set.add(g));
    }
    return set;
  }

  // returns "" when valid, otherwise a short reason
  function checkBackup(d) {
    if (!isObj(d)) return "not-object";
    if (!isObj(d.allYearsCourses)) return "allYearsCourses";
    const grades = validGrades();
    let rows = 0;
    for (const b of ALL_BATCHES) {
      const y = d.allYearsCourses[b];
      if (!isObj(y)) return "batch:" + b;
      for (const t of ["term_1", "term_2", "summer_term"]) {
        if (y[t] === undefined && t === "summer_term") continue;
        if (!Array.isArray(y[t])) return "term:" + b + ":" + t;
        if (y[t].length > MAX_ROWS_PER_TERM) return "term-rows:" + b + ":" + t + ":" + y[t].length;
        rows += y[t].length;
        if (rows > MAX_ROWS_TOTAL) return "total-rows:" + rows;
        for (const c of y[t]) {
          if (!isObj(c)) return "course";
          if (c.searchVal !== undefined && !isStr(c.searchVal)) return "course.searchVal";
          // التقدير: قيم سلم اللائحة أو W أو "" فقط — لا null ولا رموز غريبة
          if (c.grade === null) return "course.grade:null";
          if (c.grade !== undefined && !isStr(c.grade)) return "course.grade:type";
          if (isStr(c.grade) && !grades.has(c.grade)) return "course.grade:" + c.grade;
          // الساعات: 2 أو 3 فقط كما في قائمة الجدول — لا نصوص ولا قيم خارج المدى ولا كسور
          if (c.credits !== undefined && c.credits !== null) {
            const cv = String(c.credits).trim();
            if (!VALID_CREDITS.includes(cv)) return "course.credits:" + c.credits;
          } else if (c.credits === null) {
            return "course.credits:null";
          }
        }
      }
    }
    for (const k of ["name", "code", "year"]) if (d[k] !== undefined && !isStr(d[k])) return k;
    if (d.batch !== undefined && !ALL_BATCHES.includes(d.batch)) return "batch";
    if (d.currentViewYear !== undefined && !ALL_BATCHES.includes(d.currentViewYear)) return "currentViewYear";
    for (const k of ["prevHours", "prevGpa"]) if (d[k] !== undefined && !isNumStr(d[k])) return k;
    for (const k of ["prevAttemptedHours", "prevAttemptedFor", "priorWarningsCount"]) {
      if (d[k] !== undefined && !isNumStr(d[k])) return k;
    }
    for (const k of ["hasConfiguredPastCourses", "priorWarnAnswered", "hasPriorWarnings"]) {
      if (d[k] !== undefined && !isBool(d[k])) return k;
    }
    if (d.pastConfirmedBatches !== undefined && !Array.isArray(d.pastConfirmedBatches)) return "pastConfirmedBatches";
    if (d.summerTraining !== undefined && !isObj(d.summerTraining)) return "summerTraining";
    return "";
  }

  // Same cleaning as safe-names.js: no tags, no double quotes in any restored string
  const cleanStr = (s) => s.replace(/</g, "\u2039").replace(/>/g, "\u203A").replace(/"/g, "\u201D");
  const cleanDeep = (v) => {
    if (typeof v === "string") return cleanStr(v);
    if (Array.isArray(v)) return v.map(cleanDeep);
    if (isObj(v)) {
      const o = {};
      Object.keys(v).forEach((k) => { if (k !== "__proto__") o[cleanStr(k)] = cleanDeep(v[k]); });
      return o;
    }
    return v;
  };

  // addCourseRow (ui.js) puts searchVal into innerHTML: escape it so it is always inert text
  const escHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const installRowGuard = () => {
    if (window.__rowGuardInstalled || typeof window.addCourseRow !== "function") return;
    window.__rowGuardInstalled = true;
    const orig = window.addCourseRow;
    const guarded = function (semId, courseData, triggerSave) {
      let cd = courseData;
      if (cd && typeof cd === "object") {
        cd = Object.assign({}, cd);
        if (cd.searchVal !== undefined && cd.searchVal !== null) cd.searchVal = escHtml(cd.searchVal);
        if (typeof cd.grade !== "string" && cd.grade !== undefined) cd.grade = "A";
      }
      const args = Array.prototype.slice.call(arguments);
      args[1] = cd;
      return orig.apply(this, args);
    };
    Object.keys(orig).forEach((k) => { guarded[k] = orig[k]; });
    window.addCourseRow = guarded;
  };

  const validatedRestore = function (event) {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const bad = (why) => {
      if (why) console.warn("Backup rejected:", why);
      showToast("ملف النسخة الاحتياطية غير صالح أو تالف! لم يتم تغيير أي بيانات.", true);
    };
    const reader = new FileReader();
    reader.onerror = () => bad("read-error");
    reader.onload = function (e) {
      let data;
      try {
        data = JSON.parse(e.target.result);
      } catch (err) {
        return bad("json");
      }
      const reason = checkBackup(data);
      if (reason) return bad(reason);
      data = cleanDeep(data);
      const hm = window.historyManager || (typeof historyManager !== "undefined" ? historyManager : null);
      try {
        let pre = null;
        if (hm) {
          pre = hm._capture("قبل استعادة النسخة الاحتياطية");
          pre._full = true;
        }
        const depthBefore = hm ? hm.undoStack.length : 0;
        // fill an omitted summer term so the app never meets an undefined list
        for (const b of ALL_BATCHES) {
          if (!Array.isArray(data.allYearsCourses[b].summer_term)) data.allYearsCourses[b].summer_term = [];
        }
        applyLoadedData(data);
        autoSaveAll();
        if (hm && pre) {
          // applyLoadedData's history hook pushes the loaded data as a fresh baseline
          // step. Drop it: otherwise the stack reads [.., baseline(restored),
          // pre(restore), post(restored)] and the second Undo jumps back to the
          // restored data instead of walking further back through the history.
          if (hm.undoStack.length === depthBefore + 1) hm.undoStack.pop();

          const post = hm._capture("استعادة نسخة احتياطية");
          post._full = true;
          const push = (s) => {
            hm.undoStack.push(s);
            if (hm.undoStack.length > hm.maxHistory) hm.undoStack.shift();
          };
          const top = hm.undoStack[hm.undoStack.length - 1];
          // restore that changes nothing adds no step
          if (!(top && top._key === post._key)) {
            if (top && top._key === pre._key) {
              // the step under the restore already is the pre-restore state: reuse it
              // so one Undo lands exactly there, and keep its name/code restorable
              top._full = true;
            } else {
              push(pre);
            }
            push(post);
          }
          hm.redoStack = [];
          hm.updateUndoUI();
        }
        showToast("تم استعادة بياناتك بنجاح من النسخة الاحتياطية! 🎉");
      } catch (err) {
        console.error(err);
        showToast("تعذّرت الاستعادة، الملف غير متوافق مع التطبيق.", true);
      }
    };
    reader.readAsText(file);
  };
  // ui.js declares its own handleRestoreBackup and may run after this file, so (re)install ours
  // at several moments; the input's onchange calls the global by name at click time.
  const install = () => { window.handleRestoreBackup = validatedRestore; installRowGuard(); };
  install();
  document.addEventListener("DOMContentLoaded", install);
  window.addEventListener("load", install);
  setTimeout(install, 0);
  setTimeout(install, 1500);
})();
