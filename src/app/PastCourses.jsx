import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ALL_BATCHES, SEMESTER_CONFIGS, GRADE_POINTS } from "../engine/config.js";
import { COURSE_CATALOG, STANDARD_COURSE_SCHEDULE, extractCourseCode, normalizeSearchText } from "../engine/catalog.js";

const CUSTOM_KEY = "hti_custom_courses";

function loadCustomCourses() {
  try {
    const list = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
    if (!Array.isArray(list)) return;
    list.forEach((c) => {
      if (!COURSE_CATALOG.some((x) => x.code.toUpperCase() === String(c.code || "").toUpperCase() || x.nameAr === c.nameAr)) {
        COURSE_CATALOG.push({ ...c, isCustom: true });
      }
    });
  } catch (e) {}
}

const cleanName = (s) => String(s || "").replace(/</g, "\u2039").replace(/>/g, "\u203A").replace(/"/g, "\u201D");

export default function PastCourses({ state, update, toast, open, onClose }) {
  const [mount, setMount] = useState(null);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState({});

  useEffect(() => {
    loadCustomCourses();
    setMount(document.getElementById("pastCoursesListContainer"));
  }, []);

  const batch = state.batch || "الفرقة الأولى";
  const currentIdx = ALL_BATCHES.indexOf(batch);
  const priorBatches = ALL_BATCHES.slice(0, Math.max(0, currentIdx));

  const existing = useMemo(() => {
    const map = {};
    priorBatches.forEach((b) => {
      SEMESTER_CONFIGS.forEach((s) => {
        ((state.allYearsCourses[b] || {})[s.id] || []).forEach((c) => {
          const code = extractCourseCode(c.searchVal);
          if (code) map[code] = c.grade;
        });
      });
    });
    return map;
  }, [state.allYearsCourses, batch]);

  const confirmedBefore = (state.pastConfirmedBatches || []).map((x) => (typeof x === "string" ? x : x && x.b));

  const sections = useMemo(() => {
    const out = [];
    priorBatches.forEach((bName, bIdx) => {
      const level = String(bIdx + 1);
      const courses = COURSE_CATALOG.filter((c) => {
        if (c.type !== "إجباري") return false;
        const m = c.code.match(/\d{3}/);
        return m && m[0].charAt(0) === level;
      });
      out.push({ key: bName, bName, courses, kind: "compulsory", title: `مقررات ${bName}` });
    });
    const electives = COURSE_CATALOG.filter((c) => c.type === "اختياري");
    if (electives.length) out.push({ key: "electives", bName: priorBatches[priorBatches.length - 1] || "الفرقة الثالثة", courses: electives, kind: "elective", title: "المقررات الاختيارية التخصصية" });
    return out;
  }, [batch]);

  // Defaults when the modal opens: courses already recorded keep their state, otherwise a
  // prior year that was never confirmed starts fully ticked (the reference behaves this way).
  useEffect(() => {
    if (!open) return;
    const next = {};
    sections.forEach((sec) => {
      sec.courses.forEach((c) => {
        next[c.code] = (c.code in existing) ? existing[c.code] !== "F" : (sec.kind === "elective" ? false : !confirmedBefore.includes(sec.bName));
      });
    });
    setChecked(next);
    setQuery("");
    const input = document.getElementById("pastCoursesSearchInput");
    if (input) input.value = "";
  }, [open]);

  useEffect(() => {
    const modal = document.getElementById("past-courses-modal");
    if (!modal) return;
    modal.classList.toggle("hidden", !open);
    const badge = document.getElementById("pastModalBatchBadge");
    if (badge && open) badge.innerText = batch;
    const banner = document.getElementById("pastModalMandatoryBanner");
    const mandatory = open && !state.hasConfiguredPastCourses;
    if (banner) banner.classList.toggle("hidden", !mandatory);
    const closeBtn = document.getElementById("closePastCoursesModalBtn");
    if (closeBtn) closeBtn.classList.toggle("hidden", mandatory);
  }, [open, batch, state.hasConfiguredPastCourses]);

  const totals = useMemo(() => {
    let hours = 0, courses = 0;
    sections.forEach((sec) => sec.courses.forEach((c) => {
      if (checked[c.code]) { courses++; hours += Number(c.credits) || 3; }
    }));
    return { hours, courses };
  }, [checked, sections]);

  useEffect(() => {
    const h = document.getElementById("pastModalHoursCount");
    const c = document.getElementById("pastModalCoursesCount");
    if (h) h.innerText = String(totals.hours);
    if (c) c.innerText = String(totals.courses);
  }, [totals]);

  const norm = normalizeSearchText(query || "");
  const visibleCodes = useMemo(() => {
    const set = new Set();
    sections.forEach((sec) => sec.courses.forEach((c) => {
      const hay = normalizeSearchText(`${c.code} ${c.codeAr || ""} ${c.nameAr} ${c.nameEn}`);
      if (!norm || hay.includes(norm)) set.add(c.code);
    }));
    return set;
  }, [sections, norm]);

  useEffect(() => {
    const box = document.getElementById("pastCoursesSearchAddBox");
    const nameSpan = document.getElementById("pastCoursesSearchCustomName");
    const empty = !!norm && visibleCodes.size === 0;
    if (box) box.classList.toggle("hidden", !empty);
    if (nameSpan && empty) nameSpan.innerText = `"${cleanName(query.trim())}"`;
  }, [norm, visibleCodes, query]);

  const toggle = (code) => setChecked((s) => ({ ...s, [code]: !s[code] }));
  const setAll = (v) => {
    const next = { ...checked };
    sections.forEach((sec) => sec.courses.forEach((c) => { next[c.code] = v; }));
    setChecked(next);
  };

  const addCustom = () => {
    const raw = (document.getElementById("pastCoursesSearchInput")?.value || "").trim();
    if (!raw) return;
    const name = cleanName(raw);
    const code = extractCourseCode(name) || name;
    const course = { code, codeAr: name, nameAr: name, nameEn: name, credits: 3, type: "اختياري", isCustom: true };
    COURSE_CATALOG.push(course);
    try {
      const list = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
      list.push(course);
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
    } catch (e) {}
    setChecked((s) => ({ ...s, [code]: true }));
    setQuery("");
    const input = document.getElementById("pastCoursesSearchInput");
    if (input) input.value = "";
    toast(`تمت إضافة "${name}" كمادة سابقة مجتازة ✓`);
  };

  const save = () => {
    const picks = [];
    sections.forEach((sec) => sec.courses.forEach((c) => {
      if (checked[c.code]) picks.push({ code: c.code, credits: Number(c.credits) || 3, batch: sec.bName });
    }));
    if (!picks.length) {
      toast("يرجى اختيار المقررات التي اجتزتها لتتمكن من المتابعة!", true);
      return;
    }
    const existingMap = {};
    priorBatches.forEach((b) => {
      SEMESTER_CONFIGS.forEach((s) => {
        ((state.allYearsCourses[b] || {})[s.id] || []).forEach((c) => {
          const code = extractCourseCode(c.searchVal);
          if (code) existingMap[code] = { grade: c.grade, gradeConfirmed: !!c.gradeConfirmed };
        });
      });
    });

    let totalEarnedHours = 0;
    update((s) => {
      priorBatches.forEach((b) => { s.allYearsCourses[b] = { term_1: [], term_2: [], summer_term: [] }; });
      picks.forEach((p) => {
        const ex = existingMap[p.code];
        const grade = ex && ex.grade && ex.grade !== "F" ? ex.grade : "";
        const cat = COURSE_CATALOG.find((c) => c.code.toUpperCase() === p.code.toUpperCase());
        const searchVal = cat ? `${cat.code} - ${cat.nameAr} (${cat.nameEn})` : p.code;
        const schedule = STANDARD_COURSE_SCHEDULE[p.code] || { batch: p.batch, semId: "term_1" };
        const tb = schedule.batch, ts = schedule.semId;
        if (!s.allYearsCourses[tb]) s.allYearsCourses[tb] = { term_1: [], term_2: [], summer_term: [] };
        if (!Array.isArray(s.allYearsCourses[tb][ts])) s.allYearsCourses[tb][ts] = [];
        s.allYearsCourses[tb][ts].push({
          searchVal, credits: p.credits, grade,
          gradeConfirmed: ex && grade && grade === ex.grade ? !!ex.gradeConfirmed : false,
          isRetake: false,
        });
        totalEarnedHours += p.credits;
      });
      s.prevHours = String(totalEarnedHours);
      s.currentViewYear = batch;
      s.hasConfiguredPastCourses = true;
      const conf = Array.isArray(s.pastConfirmedBatches) ? s.pastConfirmedBatches.slice() : [];
      const names = conf.map((x) => (typeof x === "string" ? x : x && x.b));
      priorBatches.forEach((b) => { if (!names.includes(b)) { conf.push({ b, explicit: true }); names.push(b); } });
      s.pastConfirmedBatches = conf;
      return s;
    }, "تحديد المقررات السابقة");
    onClose();
    toast(`تم حفظ ${picks.length} مقررات سابقة مجتازة بنجاح! شجرة المتطلبات وسجلك مفعلان بالكامل 🎉`);
  };

  useEffect(() => {
    const close = document.getElementById("closePastCoursesModalBtn");
    const all = document.getElementById("pastSelectAllBtn");
    const none = document.getElementById("pastClearAllBtn");
    const add = document.getElementById("pastCustomAddBtn");
    const saveBtn = document.getElementById("pastSaveBtn");
    const input = document.getElementById("pastCoursesSearchInput");
    const onCloseClick = () => {
      if (!state.hasConfiguredPastCourses && batch !== "الفرقة الأولى") {
        toast("⚠️ يرجى تحديد مقرراتك السابقة أولاً ثم اضغط حفظ المقررات", true);
        return;
      }
      onClose();
    };
    const onInput = (e) => setQuery(e.target.value);
    if (close) close.addEventListener("click", onCloseClick);
    if (all) all.addEventListener("click", () => setAll(true));
    if (none) none.addEventListener("click", () => setAll(false));
    if (add) add.addEventListener("click", addCustom);
    if (saveBtn) saveBtn.addEventListener("click", save);
    if (input) input.addEventListener("input", onInput);
    return () => {
      if (close) close.removeEventListener("click", onCloseClick);
      if (all) all.removeEventListener("click", () => setAll(true));
      if (none) none.removeEventListener("click", () => setAll(false));
      if (add) add.removeEventListener("click", addCustom);
      if (saveBtn) saveBtn.removeEventListener("click", save);
      if (input) input.removeEventListener("input", onInput);
    };
  });

  if (!mount) return null;
  return createPortal(
    <div className="space-y-5">
      {sections.map((sec) => {
        const rows = sec.courses.filter((c) => visibleCodes.has(c.code));
        if (!rows.length && norm) return null;
        const totalHours = sec.courses.reduce((sum, c) => sum + (Number(c.credits) || 3), 0);
        return (
          <div key={sec.key} className={"bg-white p-4 sm:p-5 rounded-2xl border shadow-2xs space-y-3 " + (sec.kind === "elective" ? "border-amber-200/80" : "border-slate-200/90")}>
            <div className={"flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b " + (sec.kind === "elective" ? "border-amber-100" : "border-slate-100")}>
              <div className="flex items-center gap-2">
                <span className={"w-6 h-6 rounded-lg text-white font-black text-xs flex items-center justify-center " + (sec.kind === "elective" ? "bg-amber-500" : "bg-emerald-600")}>
                  {sec.kind === "elective" ? "⭐" : priorBatches.indexOf(sec.bName) + 1}
                </span>
                <h4 className="text-sm font-extrabold text-slate-800">{sec.title}
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg mr-1">{sec.kind === "elective" ? "اختياري" : "إجباري"}</span>
                </h4>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-lg">{sec.courses.length} مقررات · {totalHours} ساعة</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {rows.map((c) => (
                <label key={c.code} className="past-course-row flex items-center justify-between gap-2 p-2.5 bg-slate-50 hover:bg-emerald-50/50 rounded-xl border border-slate-200 hover:border-emerald-300 transition cursor-pointer select-none">
                  <div className="flex items-center gap-2.5 overflow-hidden">
                    <input type="checkbox" id={`past_chk_${c.code.replace(/\s+/g, "_")}`} checked={!!checked[c.code]} onChange={() => toggle(c.code)}
                      className="past-course-checkbox w-4 h-4 text-emerald-600 rounded cursor-pointer shrink-0" />
                    <div className="truncate">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-black text-slate-800 text-[11px] bg-white px-1.5 py-0.5 rounded border border-slate-200" dir="ltr">{c.code}</span>
                        <strong className="text-xs text-slate-800 truncate">{c.nameAr}</strong>
                        <span className={"text-[9px] font-bold px-1.5 py-0.5 rounded " + (sec.kind === "elective" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-blue-50 text-blue-700 border border-blue-200")}>
                          {sec.kind === "elective" ? "اختياري" : "إجباري"}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-medium block truncate" dir="ltr">{c.nameEn}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">{c.credits} س</span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>,
    mount
  );
}
