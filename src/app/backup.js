import { ALL_BATCHES } from "../engine/config.js";
import { GRADE_POINTS } from "../engine/config.js";
import { STORAGE_KEY } from "./store.js";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isStr = (v) => typeof v === "string";
const isNumStr = (v) => typeof v === "string" || (typeof v === "number" && isFinite(v));
const isBool = (v) => typeof v === "boolean";
const MAX_ROWS_PER_TERM = 20;
const MAX_ROWS_TOTAL = 200;
const VALID_CREDITS = ["2", "3"];

function validGrades() {
  const set = new Set(["", "W"]);
  Object.keys(GRADE_POINTS || {}).forEach((g) => set.add(g));
  return set;
}

// Same limits and reasons as the reference restore validator (js/restore-validate.js).
export function checkBackup(d) {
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
        if (c.grade === null) return "course.grade:null";
        if (c.grade !== undefined && !isStr(c.grade)) return "course.grade:type";
        if (isStr(c.grade) && !grades.has(c.grade)) return "course.grade:" + c.grade;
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

const cleanStr = (s) => s.replace(/</g, "\u2039").replace(/>/g, "\u203A").replace(/"/g, "\u201D");
export const cleanDeep = (v) => {
  if (typeof v === "string") return cleanStr(v);
  if (Array.isArray(v)) return v.map(cleanDeep);
  if (isObj(v)) {
    const o = {};
    Object.keys(v).forEach((k) => { if (k !== "__proto__") o[cleanStr(k)] = cleanDeep(v[k]); });
    return o;
  }
  return v;
};

export function exportBackup(state, toast) {
  const raw = localStorage.getItem(STORAGE_KEY);
  const payload = raw || JSON.stringify({ ...state, updatedAt: Date.now() });
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().split("T")[0];
  a.href = url;
  a.download = `HTI_GPA_Backup_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast("تم تصدير وحفظ ملف النسخة الاحتياطية بنجاح 💾");
}

export function restoreBackup(event, apply, toast) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const bad = (why) => {
    if (why) console.warn("Backup rejected:", why);
    toast("ملف النسخة الاحتياطية غير صالح أو تالف! لم يتم تغيير أي بيانات.", true);
  };
  const reader = new FileReader();
  reader.onerror = () => bad("read-error");
  reader.onload = (e) => {
    let data;
    try { data = JSON.parse(e.target.result); } catch (err) { return bad("json"); }
    const reason = checkBackup(data);
    if (reason) return bad(reason);
    data = cleanDeep(data);
    try {
      ALL_BATCHES.forEach((b) => {
        if (!Array.isArray(data.allYearsCourses[b].summer_term)) data.allYearsCourses[b].summer_term = [];
      });
      apply(data);
      toast("تم استعادة بياناتك بنجاح من النسخة الاحتياطية! 🎉");
    } catch (err) {
      console.error(err);
      toast("تعذّرت الاستعادة، الملف غير متوافق مع التطبيق.", true);
    }
  };
  reader.readAsText(file);
}
