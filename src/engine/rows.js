// Row-level checks: prerequisites, duplicates, prior-record notice, retake hint.
import { ALL_BATCHES, SEMESTER_CONFIGS } from "./config.js";
import { COURSE_CATALOG, STANDARD_COURSE_SCHEDULE, extractCourseCode } from "./catalog.js";
import { DUP_TEXT, IN_PRIOR_TEXT, retakeHintText } from "./texts.js";

export function checkPrereq(state, courseCode, currentBatch, currentSemId) {
  if (!courseCode) return { status: "ok" };
  const years = state.allYearsCourses || {};
  const studentBatch = state.batch || "الفرقة الأولى";
  const course = COURSE_CATALOG.find((c) => c.code.toUpperCase() === courseCode.toUpperCase());
  if (!course) return { status: "ok" };
  if (!course.prereq || course.prereq === "-" || course.prereq === "To be determined") return { status: "ok" };
  const prereqCode = course.prereq.toUpperCase();
  const pc = COURSE_CATALOG.find((c) => c.code.toUpperCase() === prereqCode);
  const prereqTitle = pc ? `${pc.code} (${pc.nameAr})` : prereqCode;
  const curSem = (years[currentBatch] && years[currentBatch][currentSemId]) || [];
  if (curSem.some((c) => extractCourseCode(c.searchVal) === prereqCode)) {
    const sc = STANDARD_COURSE_SCHEDULE[course.code.toUpperCase()] || null;
    const sp = STANDARD_COURSE_SCHEDULE[prereqCode] || null;
    if (sc && sp && sc.batch === sp.batch && sc.semId === sp.semId && sc.batch === currentBatch && sc.semId === currentSemId)
      return { status: "ok", prereqCode, prereqTitle, plannedConcurrent: true };
    return { status: "same_term", prereqCode, prereqTitle,
      message: `⚠️ لا يمكن تسجيل مقرر (${course.code}) بالتزامن مع متطلبه السابق (${prereqTitle}) في نفس الفصل الدراسي! يجب اجتياز المتطلب أولاً.` };
  }
  let foundRecord = false, hasPassed = false, allFailed = true, anyW = false, anyF = false, laterOnly = false;
  const curBatchIdx = ALL_BATCHES.indexOf(currentBatch);
  const curSemIdx = SEMESTER_CONFIGS.findIndex((s) => s.id === currentSemId);
  const sbIdx = ALL_BATCHES.indexOf(studentBatch);
  ALL_BATCHES.forEach((b, bIdx) => {
    const sd = years[b] || {};
    SEMESTER_CONFIGS.forEach((sem, sIdx) => {
      const list = sd[sem.id] || [];
      const earlier = bIdx < curBatchIdx || (bIdx === curBatchIdx && sIdx < curSemIdx);
      if (!earlier) { if (list.some((c) => extractCourseCode(c.searchVal) === prereqCode)) laterOnly = true; return; }
      list.forEach((c) => {
        if (extractCourseCode(c.searchVal) === prereqCode) {
          foundRecord = true;
          if (c.grade === "W") anyW = true; else if (c.grade === "F") anyF = true;
          const priorRec = ALL_BATCHES.indexOf(b) < sbIdx;
          if (c.grade !== "F" && c.grade !== "W" && (c.grade || priorRec)) { hasPassed = true; allFailed = false; }
        }
      });
    });
  });
  if (hasPassed) return { status: "ok", prereqCode, prereqTitle };
  if (foundRecord && allFailed && anyW && !anyF)
    return { status: "withdrawn", prereqCode, prereqTitle, message: `⚠️ تنبيه المتطلب السابق: انسحبت (W) من المتطلب (${prereqTitle}) ولم تجتزه! تنص اللائحة على ضرورة اجتياز المتطلب أولاً.` };
  if (foundRecord && allFailed)
    return { status: "failed", prereqCode, prereqTitle, message: `🚨 تنبيه رسوب: لقد حصلت على تقدير رسوب (F) في المتطلب السابق (${prereqTitle})! تنص اللائحة على عدم جواز تسجيل المقرر قبل اجتياز متطلبه بنجاح.` };
  if (!foundRecord && laterOnly)
    return { status: "not_taken", prereqCode, prereqTitle, message: `⚠️ تنبيه المتطلب السابق: المتطلب (${prereqTitle}) مسجل في فصل لاحق وليس قبل هذا المقرر! يجب اجتيازه في فصل سابق.` };
  const pHours = parseFloat(state.prevHours) || 0;
  if (studentBatch !== "الفرقة الأولى" && pHours > 0)
    return { status: "unverified", prereqCode, prereqTitle, message: `ℹ️ تنبيه المتطلب: هذا المقرر يشترط اجتياز (${prereqTitle}). تأكد من اجتيازه ضمن رصيد ساعاتك السابقة المعتمدة.` };
  return { status: "not_taken", prereqCode, prereqTitle, message: `⚠️ تنبيه المتطلب السابق: لم تجتز المتطلب السابق (${prereqTitle}) لهذا المقرر بعد! تنص اللائحة على ضرورة اجتياز المتطلب أولاً.` };
}

const okGrade = (g) => g && g !== "F" && g !== "W";

// Alerts for the rows of one semester of the viewed year, in the order the fixed site shows them.
export function semesterRowAlerts(state, semId) {
  const years = state.allYearsCourses || {};
  const view = state.currentViewYear || "الفرقة الأولى";
  const sb = state.batch || "الفرقة الأولى";
  const sbIdx = ALL_BATCHES.indexOf(sb);
  const rows = (years[view] || {})[semId] || [];
  const occ = {};
  rows.forEach((r) => { const c = extractCourseCode(r.searchVal || ""); if (c) occ[c] = (occ[c] || 0) + 1; });
  const semIds = SEMESTER_CONFIGS.map((s) => s.id);
  const semName = (id) => (SEMESTER_CONFIGS.find((s) => s.id === id) || {}).name || id;
  const curIdx = ALL_BATCHES.indexOf(view);
  return rows.map((r) => {
    const code = extractCourseCode(r.searchVal || "");
    const alerts = [];
    let dup = false, warn = false;
    if (code && occ[code] > 1) {
      dup = true;
      alerts.push({ cls: "flex items-center gap-1.5 p-1.5 bg-rose-50 border border-rose-300 rounded-lg text-[10px] font-bold text-rose-800 shadow-2xs", icon: "alert-octagon", iconCls: "text-rose-600", text: DUP_TEXT });
    }
    if (code && !r.isRetake) {
      let inPrior = false;
      ALL_BATCHES.slice(0, Math.max(0, sbIdx)).forEach((pb) => SEMESTER_CONFIGS.forEach((ps) => {
        (((years[pb] || {})[ps.id]) || []).forEach((pc) => { if (extractCourseCode(pc.searchVal) === code && pc.grade !== "F" && pc.grade !== "W") inPrior = true; });
      }));
      if (inPrior && curIdx >= sbIdx)
        alerts.push({ cls: "flex items-center gap-1.5 p-1.5 bg-amber-50 border border-amber-300 rounded-lg text-[10px] font-bold text-amber-900 shadow-2xs", icon: "info", iconCls: "text-amber-600", text: IN_PRIOR_TEXT });
    }
    if (code) {
      const pr = checkPrereq(state, code, view, semId);
      if (pr.status !== "ok") {
        warn = true;
        const danger = pr.status === "failed" || pr.status === "same_term";
        alerts.push({ cls: `flex items-center gap-1.5 p-1.5 ${danger ? "bg-rose-50 border-rose-300 text-rose-900" : "bg-amber-50 border-amber-300 text-amber-900"} border rounded-lg text-[10px] font-bold shadow-2xs`,
          icon: danger ? "shield-alert" : "alert-triangle", iconCls: danger ? "text-rose-600" : "text-amber-600", text: pr.message });
      }
    }
    // retake hint (retake-hint.js)
    let hint = null;
    if (!r.isRetake && code && r.grade && r.grade !== "W") {
      const found = [];
      for (let b = Math.max(0, sbIdx); b < curIdx; b++) {
        const yd = years[ALL_BATCHES[b]] || {};
        semIds.forEach((id) => (yd[id] || []).forEach((c) => { if (extractCourseCode(c.searchVal) === code && okGrade(c.grade)) found.push(`${ALL_BATCHES[b]} - ${semName(id)}`); }));
      }
      for (let i = 0; i < semIds.indexOf(semId); i++) {
        ((years[view] || {})[semIds[i]] || []).forEach((c) => {
          if (extractCourseCode(c.searchVal || "") === code && okGrade(c.grade)) found.push(semName(semIds[i]));
        });
      }
      if (found.length) hint = retakeHintText(found[0]);
    }
    return { alerts, hint, inputCls: dup ? "dup" : warn ? "warn" : "" };
  });
}
