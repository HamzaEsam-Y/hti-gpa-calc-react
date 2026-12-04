import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ALL_BATCHES, SEMESTER_CONFIGS, GRADE_POINTS, retakeCapForFails } from "../engine/config.js";
import { extractCourseCode } from "../engine/catalog.js";
import { computeAll, displayGpa } from "../engine/recalc.js";

export default function Transcript({ state, update, toast, open, onClose }) {
  const [mount, setMount] = useState(null);
  useEffect(() => setMount(document.getElementById("transcriptContentBody")), []);

  const r = useMemo(() => computeAll(state), [state]);

  useEffect(() => {
    const el = (id) => document.getElementById(id);
    if (el("transcriptStudentName")) el("transcriptStudentName").innerText = state.name || "طالب غير مسجل";
    if (el("transcriptStudentCode")) el("transcriptStudentCode").innerText = state.code || "-";
    if (el("transcriptCgpa")) el("transcriptCgpa").innerText = r.cgpaDisplay.toFixed(2);
    // الساعات المحتسبة للتخرج (الاختياري بسقف 24) من 134؛ لو الإجمالي المجتاز أكبر نكتبه بجانبها بدل ما يظهر "182 من 134"
    if (el("transcriptHours")) {
      const gc = r.graduation && typeof r.graduation.counted === "number" ? r.graduation.counted : null;
      el("transcriptHours").innerText = (gc !== null && r.earnedHours > gc)
        ? `${gc} من 134 ساعة (إجمالي المجتاز ${r.earnedHours})`
        : `${r.earnedHours} من 134 ساعة`;
    }
    const modal = el("transcript-modal");
    if (modal) modal.classList.toggle("hidden", !open);
  }, [state, r, open]);

  const years = useMemo(() => {
    // Retake shadow pass: same rule as the calculator (article 20) so transcript points and
    // the displayed CGPA agree. W rows are skipped; a retake after an F is capped.
    const capMap = {};
    const attempts = {};
    const superseded = {};
    ALL_BATCHES.forEach((b) => {
      SEMESTER_CONFIGS.forEach((sem) => {
        ((state.allYearsCourses[b] || {})[sem.id] || []).forEach((c, idx) => {
          if (!c.searchVal || !c.searchVal.trim()) return;
          if (c.grade === "W") return;
          const key = extractCourseCode(c.searchVal) || c.searchVal;
          const pts = GRADE_POINTS[c.grade] !== undefined ? GRADE_POINTS[c.grade] : 0;
          const prev = attempts[key];
          const isRetakeEff = !!c.isRetake || (!!prev && prev.grade === "F");
          let countedPts = pts;
          let capGrade = null;
          if (isRetakeEff && prev && prev.grade === "F") {
            const cap = retakeCapForFails(prev.fails || 0);
            countedPts = Math.min(cap.points, pts);
            if (countedPts < pts) capGrade = cap.grade;
          }
          const id = `${b}|${sem.id}|${idx}`;
          capMap[id] = { countedPts, capGrade };
          if (isRetakeEff && prev && prev.key) superseded[prev.key] = true;
          attempts[key] = { key: id, fails: (prev ? prev.fails || 0 : 0) + (c.grade === "F" ? 1 : 0), grade: c.grade };
        });
      });
    });

    const capped = {};
    ALL_BATCHES.forEach((b) => {
      capped[b] = {};
      SEMESTER_CONFIGS.forEach((sem) => {
        capped[b][sem.id] = ((state.allYearsCourses[b] || {})[sem.id] || []).map((c, idx) => {
          const info = capMap[`${b}|${sem.id}|${idx}`];
          if (!info || !info.capGrade) return c;
          return { ...c, grade: info.capGrade, capGrade: info.capGrade, capFrom: c.grade };
        });
      });
    });

    let any = false;
    const list = ALL_BATCHES.map((bName, bIndex) => {
      const yearData = capped[bName] || {};
      let yearAttempted = 0, yearEarned = 0, yearPoints = 0, yearTotal = 0;
      SEMESTER_CONFIGS.forEach((sem) => {
        const l = yearData[sem.id] || [];
        yearTotal += l.length;
        l.forEach((c, idx) => {
          if (c.grade === "W") return;
          if (superseded[`${bName}|${sem.id}|${idx}`]) return;
          const pts = GRADE_POINTS[c.grade] !== undefined ? GRADE_POINTS[c.grade] : 0;
          yearAttempted += c.credits;
          yearPoints += c.credits * pts;
          if (c.grade !== "F") yearEarned += c.credits;
        });
      });
      const yearGpa = yearAttempted > 0 ? yearPoints / yearAttempted : 0;
      if (yearTotal > 0) any = true;
      return { bName, bIndex, yearData, yearTotal, yearEarned, yearGpa };
    });
    return { list, any };
  }, [state.allYearsCourses]);

  const removeCourse = (bName, semId, idx) => {
    const course = state.allYearsCourses[bName][semId][idx];
    const title = course.searchVal ? course.searchVal.split("-")[0].trim() : "المقرر";
    if (!window.confirm(`هل أنت متأكد من رغبتك في حذف ${title} من سجل ${bName}؟`)) return;
    update((s) => { s.allYearsCourses[bName][semId].splice(idx, 1); return s; }, "حذف مقرر من السجل");
    toast(`تم حذف المقرر (${title}) من السجل الأكاديمي بنجاح. 🗑️`);
  };

  if (!mount) return null;
  return createPortal(
    <>
      {years.list.map((y) => (
        y.yearTotal === 0 ? (
          <div key={y.bName} className="pdf-empty-year bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center">{y.bIndex + 1}</span>
                <h4 className="font-black text-slate-700 text-sm">{y.bName}</h4>
              </div>
              <span className="text-[11px] font-bold text-slate-400 italic">لم يتم تسجيل مقررات لهذه الفرقة بعد</span>
            </div>
          </div>
        ) : (
          <div key={y.bName} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-sm">{y.bIndex + 1}</span>
                <div>
                  <h4 className="font-black text-slate-900 text-sm">{y.bName}</h4>
                  <p className="text-[10px] text-slate-500 font-medium">سجل المقررات والدرجات المنجزة خلال هذا العام الجامعي</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs bg-white px-3 py-1.5 rounded-xl border border-emerald-200 shadow-sm">
                <span>الساعات المجتازة: <strong className="text-slate-900 font-extrabold">{`${y.yearEarned} ساعة`}</strong></span>
                <span className="text-slate-300">|</span>
                <span>المعدل السنوي: <strong className="text-emerald-700 font-black text-sm">{displayGpa(y.yearGpa).toFixed(2)}</strong></span>
              </div>
            </div>
            <div>
              {SEMESTER_CONFIGS.map((sem) => {
                const list = y.yearData[sem.id] || [];
                if (!list.length) return null;
                let semHours = 0, semEarned = 0, semPts = 0;
                list.forEach((c) => {
                  if (c.grade === "W") return;
                  const pts = GRADE_POINTS[c.grade] !== undefined ? GRADE_POINTS[c.grade] : 0;
                  semHours += c.credits;
                  semPts += c.credits * pts;
                  if (c.grade !== "F") semEarned += c.credits;
                });
                const semSgpa = semHours > 0 ? semPts / semHours : 0;
                return (
                  <div key={sem.id} className="p-4 border-b border-slate-100 last:border-b-0 space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-black text-slate-800 flex items-center gap-2">
                        <span>{sem.name}</span>
                        <span className="text-[10px] text-slate-500 font-normal">({list.length} مقررات)</span>
                      </h5>
                      <div className="text-[11px] font-bold flex items-center gap-2 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
                        <span>الساعات: <strong>{semHours}</strong></span>
                        <span className="text-slate-300">|</span>
                        <span>المعدل الفصلي (SGPA): <strong className="text-emerald-700 font-black">{displayGpa(semSgpa).toFixed(2)}</strong></span>
                      </div>
                    </div>
                    <p className="transcript-scroll-hint">← اسحب الجدول أفقياً لعرض باقي الأعمدة</p>
                    <div className="overflow-x-auto rounded-xl border border-slate-200/70">
                      <table className="w-full text-xs text-right border-collapse">
                        <thead>
                          <tr className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 text-[11px]">
                            <th className="p-2 text-center w-10">#</th>
                            <th className="p-2">المقرر الدراسي</th>
                            <th className="p-2 text-center w-20">الساعات</th>
                            <th className="p-2 text-center">التقدير</th>
                            <th className="p-2 text-center">النقاط</th>
                            <th className="p-2 text-center">المجموع</th>
                            <th className="p-2 text-center">الحالة</th>
                            <th className="p-2 text-center no-print">حذف</th>
                          </tr>
                        </thead>
                        <tbody>
                          {list.map((c, idx) => {
                            const pts = GRADE_POINTS[c.grade] !== undefined ? GRADE_POINTS[c.grade] : 0;
                            const isPass = c.grade !== "F" && c.grade !== "W";
                            return (
                              <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                                <td className="p-2.5 text-center text-slate-400 font-mono">{idx + 1}</td>
                                <td className="p-2.5 font-bold text-slate-800">
                                  <div className="flex items-center gap-2">
                                    <span>{c.searchVal || "مقرر بدون اسم"}</span>
                                    {c.isRetake && <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-900 border border-amber-300">إعادة/تحسين</span>}
                                  </div>
                                </td>
                                <td className="p-2.5 text-center font-bold">{c.credits}</td>
                                <td className="p-2.5 text-center">
                                  {c.grade === "W" ? <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">W (انسحاب)</span>
                                    : c.grade === "F" ? <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-black">F (رسوب)</span>
                                    : <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-black">{c.grade}</span>}
                                  {c.capFrom && <div className="mt-1 text-[10px] leading-tight font-bold text-rose-700 whitespace-nowrap" title="سقف الإعادة (المادة 20)">من {c.capFrom} (سقف)</div>}
                                </td>
                                <td className="p-2.5 text-center font-mono">{c.grade === "W" ? "-" : pts.toFixed(2)}</td>
                                <td className="p-2.5 text-center font-mono font-bold text-slate-700">{c.grade === "W" ? "-" : (c.credits * pts).toFixed(2)}</td>
                                <td className="p-2.5 text-center">
                                  {c.grade === "W" ? <span className="text-slate-400">منسحب</span> : isPass ? <span className="text-emerald-700 font-bold">مجتاز ✓</span> : <span className="text-rose-700 font-bold">راسب</span>}
                                </td>
                                <td className="p-2.5 text-center no-print">
                                  <button onClick={() => removeCourse(y.bName, sem.id, idx)} className="text-slate-400 hover:text-rose-600 transition p-1 rounded-lg" title="حذف المقرر من السجل">
                                    <svg className="w-4 h-4 inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></svg>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ))}
      {!years.any && (
        <div className="p-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-slate-500 space-y-2">
          <h4 className="font-extrabold text-slate-800 text-sm">السجل الأكاديمي خالٍ حالياً</h4>
          <p className="text-xs text-slate-400">قم بإضافة مقرراتك وتقديراتها في الحاسبة الأكاديمية وستظهر تلقائياً هنا في سجلك الشامل.</p>
        </div>
      )}
    </>,
    mount
  );
}
