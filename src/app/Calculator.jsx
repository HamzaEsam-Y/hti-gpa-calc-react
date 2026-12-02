import React, { useMemo, useState } from "react";
import Icon from "./Icon.jsx";
import { ALL_BATCHES, SEMESTER_CONFIGS, GRADE_POINTS } from "../engine/config.js";
import { COURSE_CATALOG, extractCourseCode } from "../engine/catalog.js";
import { computeAll } from "../engine/recalc.js";
import { present } from "../engine/present.js";
import { semesterRowAlerts, checkPrereq } from "../engine/rows.js";
import { searchCourseCatalog } from "../engine/search.js";
import { newRowId } from "./store.js";

const GRADES = Object.keys(GRADE_POINTS);

function CourseSearch({ state, semId, rowIdx, row, setRow, inputCls, toast }) {
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => (open ? searchCourseCatalog(row.searchVal || "") : []), [open, row.searchVal]);
  const pick = (m) => {
    const rows = state.allYearsCourses[state.currentViewYear][semId];
    const dup = rows.some((r, i) => i !== rowIdx && extractCourseCode(r.searchVal || "") === m.code.toUpperCase());
    if (dup) toast(`⚠️ تنبيه: المقرر (${m.code} - ${m.nameAr}) مسجل بالفعل في هذا الفصل!`, true);
    const pc = checkPrereq(state, m.code, state.currentViewYear, semId);
    if (pc.status === "failed") toast(`🚨 تنبيه رسوب: رسبت بتقدير F في المتطلب السابق (${pc.prereqTitle}) لهذا المقرر!`, true);
    else if (pc.status === "same_term") toast("⚠️ تنبيه: لا يجوز تسجيل المقرر بالتزامن مع متطلبه السابق في نفس الترم!", true);
    else if (pc.status === "not_taken") toast(`⚠️ تنبيه: لم تجتز المتطلب السابق (${pc.prereqTitle}) لهذا المقرر بعد!`, true);
    setRow({ searchVal: `${m.code} - ${m.nameAr} (${m.nameEn})`, credits: m.credits });
    setOpen(false);
  };
  const ring = inputCls === "dup" ? " border-rose-400 ring-1 ring-rose-400" : inputCls === "warn" ? " border-amber-400 ring-1 ring-amber-300" : "";
  return (
    <div className="relative flex items-center">
      <Icon name="search" className="w-3.5 h-3.5 text-slate-400 absolute right-3 pointer-events-none" />
      <input type="text" id={`search_${row._id}`} value={row.searchVal || ""} autoComplete="off"
        placeholder="ابحث بكود المادة (CS 101 / ع ح 101) أو الاسم بالعربي أو الإنجليزي..."
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => { setRow({ searchVal: e.target.value }); setOpen(true); }}
        className={"w-full text-xs font-semibold pr-8 pl-3 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none" + ring} />
      {open && (
        <div className="autocomplete-items" style={{ top: "100%" }}>
          {matches.length === 0 && !(row.searchVal || "").trim() && <div className="p-3 text-xs text-slate-400 text-center">اكتب كود أو اسم المادة للبحث...</div>}
          {matches.slice(0, 12).map((m) => (
            <div key={m.code} className="autocomplete-item flex items-center justify-between gap-2" onMouseDown={(e) => { e.preventDefault(); pick(m); }}>
              <div className="flex flex-col text-right">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px]" dir="ltr">{m.code}</span>
                  {m.codeAr ? <span className="font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">{m.codeAr}</span> : null}
                  <span className="font-extrabold text-slate-900 text-xs">{m.nameAr}</span>
                </div>
                <span className="text-[11px] text-slate-500 font-medium mt-1" dir="ltr">{m.nameEn}</span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">{m.credits} ساعات</span>
                <span className={"text-[9px] font-bold px-1.5 py-0.2 rounded border " + (m.type === "إجباري" ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-amber-50 text-amber-800 border-amber-200")}>{m.type}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CourseRow({ state, semId, idx, row, info, patchRow, deleteRow, toast }) {
  const catalogLocked = (() => {
    const code = extractCourseCode(row.searchVal || "");
    const cat = code ? COURSE_CATALOG.find((x) => !x.isCustom && x.code.toUpperCase() === code.toUpperCase()) : null;
    return cat && cat.credits ? cat : null;
  })();
  const credits = catalogLocked ? catalogLocked.credits : row.credits;
  return (
    <tr id={row._id} className="hover:bg-slate-50/70 transition-colors">
      <td className="p-2 relative course-search-wrapper course-search-cell" data-label="المقرر الدراسي">
        <CourseSearch state={state} semId={semId} rowIdx={idx} row={row} setRow={(p) => patchRow(idx, p)} inputCls={info.inputCls} toast={toast} />
        <div id={`alerts_${row._id}`} className="mt-1 space-y-1">
          {info.alerts.map((a, i) => (
            <div key={i} className={a.cls}><Icon name={a.icon} className={`w-3.5 h-3.5 ${a.iconCls} shrink-0`} /><span>{a.text}</span></div>
          ))}
          {info.hint && (
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-amber-50 border border-amber-300 rounded-lg text-[10px] font-bold text-amber-900 shadow-2xs">
              <span>{info.hint}</span>
              <button type="button" onClick={() => patchRow(idx, { isRetake: true })} className="px-2 py-1 rounded bg-amber-600 text-white text-[10px] font-bold">علّم كإعادة</button>
            </div>
          )}
        </div>
      </td>
      <td className="p-2 text-center" data-label="الساعات المعتمدة">
        <select id={`credits_${row._id}`} value={String(credits)} disabled={!!catalogLocked} title={catalogLocked ? "ساعات المقرر ثابتة حسب الكتالوج" : ""}
          onChange={(e) => patchRow(idx, { credits: parseInt(e.target.value) })} className="text-xs font-bold px-3 py-2 border border-slate-300 bg-white rounded-lg">
          <option value="3">3 ساعات</option>
          <option value="2">2 ساعة</option>
        </select>
      </td>
      <td className="p-2 text-center" data-label="التقدير المحقق">
        <select id={`grade_${row._id}`} value={row.grade ?? "A"} onChange={(e) => patchRow(idx, { grade: e.target.value, gradeConfirmed: true })}
          className="text-xs font-extrabold px-3 py-2 border border-slate-300 bg-white rounded-lg text-emerald-800">
          {(row.grade ?? "A") === "" && <option value="">—</option>}
          {GRADES.map((g) => <option key={g} value={g}>{g} {g === "W" ? "(انسحاب بعذر)" : `(${GRADE_POINTS[g].toFixed(2)})`}</option>)}
          <option value="W">W (انسحاب بعذر)</option>
        </select>
      </td>
      <td className="p-2 text-center" data-label="إعادة المقرر">
        <input type="checkbox" id={`retake_${row._id}`} checked={!!row.isRetake} onChange={(e) => patchRow(idx, { isRetake: e.target.checked })} className="w-4 h-4 text-emerald-600 rounded cursor-pointer" />
      </td>
      <td className="p-2 text-center action-cell" data-label="حذف المقرر">
        <button onClick={() => deleteRow(idx)} className="text-slate-400 hover:text-rose-600 transition p-1" title="حذف المقرر"><Icon name="trash-2" className="w-4 h-4 inline" /></button>
      </td>
    </tr>
  );
}

export default function Calculator({ state, update, toast, openPastCourses, openTranscript }) {
  const [activeSem, setActiveSem] = useState("term_1");
  const [explain, setExplain] = useState(false);
  const view = state.currentViewYear;
  // rows need stable ids for DOM ids: derived from position
  const years = state.allYearsCourses;
  const withIds = (sem) => (years[view][sem] || []).map((r, i) => ({ ...r, _id: `row_${view}_${sem}_${i}` }));
  const r = useMemo(() => computeAll(state), [state]);
  const P = useMemo(() => present(state, r), [state, r]);
  const alerts = useMemo(() => Object.fromEntries(SEMESTER_CONFIGS.map((s) => [s.id, semesterRowAlerts(state, s.id)])), [state]);

  const patchRow = (sem) => (i, patch) => update((s) => { Object.assign(s.allYearsCourses[view][sem][i], patch); return s; });
  const addRow = (sem) => update((s) => { s.allYearsCourses[view][sem].push({ searchVal: "", credits: 3, grade: "A", isRetake: false }); return s; }, "إضافة مقرر");
  const deleteRow = (sem) => (i) => update((s) => { s.allYearsCourses[view][sem].splice(i, 1); return s; }, "حذف مقرر");
  const clearSem = (sem) => update((s) => { s.allYearsCourses[view][sem] = []; return s; }, "تفريغ الفصل");
  const g = P.grad, w = P.warnings, sm = P.summer;
  const setTrain = (n, v) => {
    const earned = parseInt(document.getElementById("gradEarnedHours")?.innerText) || 0;
    if (v && earned < 30) toast(`⚠️ تنبيه اللائحة (المادة 22): يشترط للتسجيل في التدريب الصيفي ${n} إنهاء 30 ساعة معتمدة أولاً.`, true);
    setTrainState(n, v);
  };
  const setTrainState = (n, v) => update((s) => { s.summerTraining["train" + n] = v; if (n === 1 && !v) s.summerTraining.train2 = false; return s; });

  const sb = state.batch;
  const nextBatch = ALL_BATCHES[ALL_BATCHES.indexOf(sb) + 1];
  const showPrev = sb !== "الفرقة الأولى";
  const isFinal = sb === "الفرقة الرابعة";
  const prevPoints = (parseFloat(state.prevHours) || 0) * (parseFloat(state.prevGpa) || 0);
  const progress = () => {
    if (!nextBatch) return;
    const msg = `هل أنت متأكد من إنهاء مقررات ${sb} والانتقال إلى ${nextBatch}؟\n\n✓ سيتم حفظ مقررات ودرجات ${sb} في سجلك الأكاديمي الشامل.\n✓ ستفتح فصول ${nextBatch} خالية تماماً لتتمكن من إضافة موادك الجديدة.\n✓ يمكنك استعراض مقررات أي سنة سابقة أو تعديلها في أي وقت.`;
    if (!window.confirm(msg)) return;
    const earned = r.earnedHours, cg = r.cgpa;
    update((s) => {
      s.batch = nextBatch;
      s.currentViewYear = nextBatch;
      s.prevHours = earned > 0 ? String(earned) : "";
      s.prevGpa = earned > 0 ? String(+(Math.round(cg * 100) / 100).toFixed(4)) : "";
      if (earned > 0 && cg < 2) { s.hasPriorWarnings = true; if (!s.priorWarningsCount) s.priorWarningsCount = "1"; }
      return s;
    });
    if (props.toast) props.toast(`مبروك الانتقال إلى ${nextBatch}! 🎉 فصولك جاهزة الآن وموادك السابقة محفوظة بالسجل.`);
  };
  return (
    <div id="calculator-section" className="space-y-6">
      <div className="hidden">
        <span id="displayStudentName">{state.name}</span><span id="displayStudentCode">{state.code}</span>
        <span id="displayAcademicYear">{state.year}</span><span id="displayStudentBatch">{sb}</span>
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold"><Icon name="milestone" className="w-5 h-5" /></div>
          <div>
            <span className="text-[11px] text-slate-400 font-bold block">المرحلة الأكاديمية الحالية:</span>
            {isFinal
              ? <span id="progressionSubtext" className="text-sm font-black text-slate-800">أنت الآن في مرحلة: <strong className="text-teal-800 font-black">الفرقة الرابعة (مرحلة التخرج) 🎓</strong></span>
              : <span id="progressionSubtext" className="text-sm font-black text-slate-800">أنت الآن في مرحلة: <strong className="text-emerald-800">{sb}</strong></span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button id="transcriptCardBtn" onClick={() => openTranscript && openTranscript()} className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-md transition">
            <Icon name="file-text" className="w-4 h-4 text-emerald-400" />
            <span>سجل المقررات والدرجات (Transcript)</span>
          </button>
          <button id="progressionBtn" onClick={progress} className={"flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-xs sm:text-sm font-extrabold shadow-md transition-all transform active:scale-95" + (isFinal ? " hidden" : "")}>
            <Icon name="arrow-left-circle" className="w-4 h-4" />
            <span id="progressionBtnText">{`هل أنهيت العام الدراسي؟ الانتقال إلى ${nextBatch || ""}`}</span>
          </button>
        </div>
      </div>

      <div id="prevRecordContainer" className={"bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80" + (showPrev ? "" : " hidden")}>
        <div className="bg-gradient-to-r from-amber-50/90 via-emerald-50/50 to-slate-50 rounded-xl p-4 border border-amber-200 shadow-inner">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow"><Icon name="history" className="w-4 h-4" /></div>
              <div>
                <h4 className="text-sm font-extrabold text-slate-800 flex items-center gap-2">
                  <span>رصيد الساعات والمعدل التراكمي السابق (Pre-Accumulated Record)</span>
                  <span id="batchPromptBadge" className="text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded-full font-bold">{sb}</span>
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">💡 يبدأ بصفر عند دخولك لأول مرة، وإذا أدخلت أي بيانات سيقوم بحسابها وتسجيلها في معدلك التراكمي.</p>
              </div>
            </div>
          </div>

            <button id="pastCoursesBtn" type="button" onClick={() => openPastCourses && openPastCourses()} className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-bold text-xs rounded-xl shadow-sm transition shrink-0">
              <Icon name="check-square" className="w-4 h-4 text-emerald-200" />
              <span>تحديد / تعديل المقررات السابقة المجتازة 📋</span>
            </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">إجمالي الساعات المكتسبة السابقة (H_old):</label>
              <input type="number" id="prevHoursInput" min="0" max="134" step="1" placeholder="0" value={state.prevHours}
                onChange={(e) => update((s) => { s.prevHours = e.target.value; return s; })} className="w-full text-sm font-bold px-3 py-2 bg-white border border-amber-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">المعدل التراكمي السابق (Old CGPA):</label>
              <input type="number" id="prevGpaInput" data-gpa-limit min="0" max="4" step="0.01" placeholder="0.00" value={state.prevGpa}
                onChange={(e) => update((s) => { s.prevGpa = Number(e.target.value) > 4 ? "4" : e.target.value; return s; })} className="w-full text-sm font-bold px-3 py-2 bg-white border border-amber-300 rounded-lg" />
            </div>
            <div className="flex items-center justify-between sm:col-span-2 lg:col-span-1 bg-white/90 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="block text-[11px] font-bold text-slate-500">إجمالي النقاط السابقة المحسوبة:</span>
                <span id="prevPointsDisplay" className="text-base font-black text-slate-800">{prevPoints.toFixed(2)}</span>
              </div>
              <div className="text-left">
                <span id="prevGpaStatusPill" className="inline-block mt-1 text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">جاهز للحساب</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-amber-200/80 bg-white/90 p-3.5 rounded-xl border border-amber-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm shrink-0"><Icon name="shield-alert" className="w-4 h-4" /></div>
              <div>
                <h5 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <span>الإنذارات الأكاديمية السابقة:</span>
                  <span className="text-[10px] bg-rose-100 text-rose-800 px-2 py-0.2 rounded-full font-bold">المادة (21)</span>
                </h5>
                <p className="text-[11px] text-slate-600 mt-0.5">هل سبق لك الحصول على أي إنذار أكاديمي في سنوات وفصول سابقة (معدل أقل من 2.00)؟</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                <input type="radio" name="priorWarnRadio" id="priorWarnRadioNo" checked={!state.hasPriorWarnings} onChange={() => update((s) => { s.hasPriorWarnings = false; return s; })} /> <span>لا، لم أحصل على إنذار</span>
              </label>
              <label className="flex items-center gap-1.5 text-xs font-bold text-rose-700 cursor-pointer">
                <input type="radio" name="priorWarnRadio" id="priorWarnRadioYes" checked={!!state.hasPriorWarnings} onChange={() => update((s) => { s.hasPriorWarnings = true; return s; })} /> <span>نعم، حصلت على إنذار</span>
              </label>
              <div id="priorWarnSelectWrapper" className={"flex items-center gap-2 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200" + (state.hasPriorWarnings ? "" : " hidden")}>
                <span className="text-xs font-bold text-rose-900">عدد الإنذارات السابقة:</span>
                <select id="priorWarningsCountSelect" value={String(state.priorWarningsCount)} onChange={(e) => update((s) => { s.priorWarningsCount = parseInt(e.target.value); return s; })} className="text-xs font-black px-2 py-1 bg-white border border-rose-300 rounded-md text-rose-900">
                  <option value="1">إنذار واحد (1)</option><option value="2">إنذاران متتاليان (2)</option><option value="3">3 إنذارات متتالية (وضع حرج!)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <div><span className="text-xs font-bold text-emerald-300 uppercase tracking-wider block">المعدل التراكمي العام الشامل (CGPA)</span></div>
              <span id="cgpaGradeLetter" className="text-xs font-extrabold px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">{P.band.label}</span>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span id="cumulativeGpaDisplay" className="text-4xl sm:text-5xl font-black text-white">{r.cgpaDisplay.toFixed(2)}</span>
              <span className="text-sm font-semibold text-slate-400">/ 4.00</span>
            </div>
            <p id="cgpaEstimateText" className="text-xs text-slate-300 mt-2 font-medium">{P.band.text}</p>
            <button type="button" onClick={() => setExplain(!explain)} className="mt-2 text-[11px] font-bold text-emerald-300 hover:text-emerald-200 underline underline-offset-4 decoration-dotted transition">كيف حُسب هذا المعدل؟</button>
            <div id="calcExplanationBox" className={"mt-2 p-3 rounded-xl bg-slate-800/70 border border-emerald-500/20 text-[11px] leading-relaxed text-slate-200" + (explain ? "" : " hidden")}>
              <span id="calcExplanationText">
                {r.attemptedHours === 0 ? "لم يتم تسجيل مقررات بعد. أضف مقرراتك وسيظهر هنا تفصيل الحساب خطوة بخطوة." : (<>
                  المعدل التراكمي = مجموع (ساعات كل مقرر × نقاط تقديره) ÷ مجموع الساعات المحتسبة<br />= {r.points.toFixed(2)} ÷ {r.attemptedHours} = <strong className="text-emerald-300">{r.cgpaDisplay.toFixed(2)}</strong>
                  <br /><span className="text-slate-400">ملاحظة: مقررات الانسحاب (W) والصفوف الفارغة لا تدخل في الحساب، وعند إعادة مقرر تُستبدل نقاط المحاولة القديمة بالجديدة وفق اللائحة.</span>
                  <br /><span className="text-amber-300/90">⚠️ النقاط محسوبة وفق سلم التقديرات الرسمي في اللائحة (المعهد).</span>
                  {r.retakeAnchorNotes.length ? (<><br /><span className="text-amber-300/90">⚠️ مقررات معادة من سنوات سابقة دون تقدير سابق مسجل ({r.retakeAnchorNotes.join("، ")}): أُضيفت المحاولة الجديدة وبقي أثر المحاولة القديمة ضمن المعدل السابق المُدخل، فالنتيجة تقريبية لهذه المقررات. سجّل تقدير المحاولة السابقة في جدول سنتها لحساب أدق.</span></>) : null}
                </>)}
              </span>
            </div>
          </div>
          <div className="mt-5 pt-3 border-t border-slate-800 flex justify-between items-center text-xs">
            <span className="text-slate-400">إجمالي الساعات المجتازة بنجاح:</span>
            <span className="font-bold text-emerald-400"><span id="totalCreditsDisplay">{r.earnedHours}</span> من 134 ساعة</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center">
              <div><span className="text-xs font-bold text-slate-700 block">سجل الإنذارات الأكاديمية (المادة 21)</span></div>
              <span id="warningBadge" className={w.badgeCls}>{w.badge}</span>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-2">{w.steps.map((c, i) => <div key={i} id={`warn-step-${i + 1}`} className={c}></div>)}</div>
            <p id="warningDetailText" className="text-xs text-slate-600 mt-3 leading-relaxed">{w.detail}</p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">الإنذارات المتتالية الحالية:</span>
            <span id="consecutiveWarningsCount" className="font-extrabold text-slate-700">{w.count}</span>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div><h3 className="text-sm font-extrabold text-slate-800 flex items-center gap-2"><Icon name="layers" className="w-4 h-4 text-emerald-600" /><span id="activeYearSemestersTitle">مقررات {view} (الفصول الثلاثة)</span></h3></div>
          <div className="flex flex-wrap gap-2 mb-3">
            {ALL_BATCHES.map((b) => (
              <button key={b} id={`year-tab-${b.replace(/\s+/g, "-")}`} type="button"
                onClick={() => update((s) => { s.currentViewYear = b; return s; }, "تبديل الفرقة")}
                className={"year-tab-btn flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs transition border " + (b === view ? "font-black bg-emerald-600 text-white border-emerald-600 shadow-sm" : "font-bold bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200")}>
                {b}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72 shrink-0">
            <select id="activeSemesterSelector" value={activeSem} onChange={(e) => setActiveSem(e.target.value)} className="w-full text-xs sm:text-sm font-bold px-3 py-2.5 bg-emerald-50 border border-emerald-300 rounded-xl text-emerald-900">
              <option value="term_1">📚 الفصل الدراسي الأول (خريف)</option>
              <option value="term_2">📚 الفصل الدراسي الثاني (ربيع)</option>
              <option value="summer_term">☀️ الفصل الصيفي</option>
            </select>
          </div>
        </div>

        <div id="semestersContainer" className="space-y-6">
          {SEMESTER_CONFIGS.map((sem, index) => {
            const S = r.semesters[sem.id];
            const rows = withIds(sem.id);
            const lim = S.overLimit;
            return (
              <div key={sem.id} id={`semester-wrapper-${sem.id}`} className={"bg-white rounded-2xl shadow-sm border border-slate-200/80 " + (sem.id === activeSem ? "" : "hidden")}>
                <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200 rounded-t-2xl flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">{index + 1}</span>
                    <h4 className="text-sm font-extrabold text-slate-800">{sem.name}</h4>
                    <span id={`semBadge-${sem.id}`} className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">{S.count} مواد</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-xs font-semibold text-slate-600 flex flex-wrap items-center gap-2.5 bg-white px-3 py-1 rounded-lg border border-slate-200 shadow-sm">
                      <span>الساعات: <strong id={`semHours-${sem.id}`} className="text-slate-900">{S.hours}</strong></span>
                      <span className="text-slate-300">|</span>
                      <span>المعدل الفصلي: <strong id={`semSgpa-${sem.id}`} className="text-emerald-700 font-extrabold">{S.sgpa.toFixed(2)}</strong>{S.capped && <span id={`semCapNote-${sem.id}`} className="text-[10px] font-bold text-amber-700" title={S.capNotes.join(" | ")}> (محسوب بسقف الإعادة)</span>}</span>
                      <span className="text-slate-300">|</span>
                      <span id={`semCreditBadge-${sem.id}`} className={"text-[10px] font-bold px-2 py-0.5 rounded " + (lim ? "bg-rose-100 text-rose-800 border border-rose-300 animate-pulse" : "bg-slate-100 text-slate-700 border border-slate-200")}>الحد الأقصى: <strong id={`semMaxLimit-${sem.id}`}>{S.maxAllowed}</strong> س</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => clearSem(sem.id)} className="flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 rounded-lg text-xs font-bold transition border border-rose-200 shadow-2xs"><Icon name="trash-2" className="w-3.5 h-3.5 text-rose-600" /><span>تفريغ الفصل</span></button>
                      <button onClick={() => addRow(sem.id)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold shadow-sm transition"><Icon name="plus" className="w-3.5 h-3.5" /><span>إضافة مقرر</span></button>
                    </div>
                  </div>
                </div>
                <div id={`semLimitWarning-${sem.id}`} className={"mx-5 mt-2.5 p-2.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-bold flex items-center gap-2" + (lim || S.underMin ? "" : " hidden")}>
                  {(lim || S.underMin) && (S.underMin && !lim
                    ? <span>{`تنبيه اللائحة (المادة 13): الحد الأدنى للتسجيل في الفصل الاعتيادي 9 ساعات معتمدة (المسجل حالياً ${S.hours} ساعة)، ولا يجوز التسجيل بأقل من ذلك إلا في فصل التخرج.`}</span>
                    : <span>{S.limitText}</span>)}
                </div>
                <div className="overflow-x-visible">
                  <table className="semester-table w-full text-xs text-right border-collapse">
                    <thead><tr className="bg-slate-100/75 text-slate-600 font-bold border-b border-slate-200">
                      <th className="p-3 w-5/12">المقرر الدراسي (بحث سريع: كود / عربي / إنجليزي)</th>
                      <th className="p-3 w-2/12 text-center">الساعات المعتمدة</th>
                      <th className="p-3 w-2/12 text-center">التقدير المحقق</th>
                      <th className="p-3 w-2/12 text-center">إعادة المقرر</th>
                      <th className="p-3 w-1/12 text-center">حذف</th>
                    </tr></thead>
                    <tbody id={`coursesTableBody-${sem.id}`} className="divide-y divide-slate-100">
                      {rows.map((row, i) => <CourseRow key={row._id} state={state} semId={sem.id} idx={i} row={row} info={alerts[sem.id][i]} patchRow={patchRow(sem.id)} deleteRow={deleteRow(sem.id)} toast={toast} />)}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <GradTracker g={g} r={r} sm={sm} setTrain={setTrain} />
    </div>
  );
}

function GradTracker({ g, r, sm, setTrain }) {
  const rem = g.remaining;
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-emerald-200/80">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-md"><Icon name="graduation-cap" className="w-5 h-5" /></div>
          <div>
            <h4 className="text-sm font-extrabold text-slate-900">مؤشر التقدم نحو التخرج (متطلبات 134 ساعة - علوم الحاسب)</h4>
            <p className="text-xs text-slate-500">تابع كم أنجزت وكم تبقى لك من الساعات المعتمدة للتخرج رسمياً.</p>
          </div>
        </div>
        <div className="text-left font-mono text-xs font-bold bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-xl border border-emerald-200">النسبة المئوية: <span id="gradPercentText" className="text-emerald-700 font-black text-sm">{g.percentText}</span></div>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-4 p-0.5 border border-slate-200 overflow-hidden shadow-inner mb-3">
        <div id="gradProgressBar" className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-500" style={{ width: `${g.barPct}%` }}></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 text-center">
        <div><span className="block text-slate-500 mb-0.5">الساعات المجتازة المكتسبة:</span>
          <strong id="gradEarnedHours" className="text-slate-900 font-extrabold text-sm">{`${g.counted} ساعة`}{g.electiveEarned > 24 && <span className="text-[10px] text-amber-700 block font-normal">(محتسبة للتخرج من إجمالي {g.earnedTotal} س مجتازة)</span>}</strong></div>
        <div className="border-y sm:border-y-0 sm:border-x border-slate-200 py-2 sm:py-0"><span className="block text-slate-500 mb-0.5">الساعات المتبقية للتخرج:</span>
          <strong id="gradRemainingHours" className="text-emerald-700 font-black text-sm">{rem === 0 ? <span className="text-emerald-700 font-black">أتممت متطلبات التخرج 🎓</span> : <>{`${rem} ساعة `}<span className="text-[10px] text-slate-500 block font-normal">({g.remainingParts.join(" + ")})</span></>}</strong></div>
        <div><span className="block text-slate-500 mb-0.5">الهدف النهائي:</span><strong className="text-slate-900 font-extrabold text-sm">134 ساعة معتمدة</strong></div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 text-xs">
        <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-200/80">
          <div className="flex items-center justify-between mb-1"><span className="font-extrabold text-blue-900">📘 المقررات الإجبارية:</span><span dir="ltr" className="font-mono font-black text-blue-700"><span id="gradCompulsoryHours">{g.compulsory}</span> / 110 س</span></div>
          <div className="w-full bg-blue-100 rounded-full h-1.5 overflow-hidden"><div id="gradCompulsoryBar" className="bg-blue-600 h-full rounded-full transition-all" style={{ width: `${g.compBar}%` }}></div></div>
        </div>
        <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200/80">
          <div className="flex items-center justify-between mb-1"><span className="font-extrabold text-amber-900">📙 المقررات التخصصية الاختيارية:</span><span className="font-mono font-black text-amber-700"><span id="gradElectiveHours">{g.elective}</span> / 24 س</span></div>
          <div className="w-full bg-amber-100 rounded-full h-1.5 overflow-hidden"><div id="gradElectiveBar" className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${g.electBar}%` }}></div></div>
          <span id="gradElectiveRemText" className="text-[10px] text-amber-800 font-medium mt-1 block">
            {g.surplus > 0 ? <><span className="text-emerald-800 font-bold">اكتملت 24 س اختيارية ✓</span> <span className="text-amber-800 text-[10px] block font-semibold">(لديك {g.surplus} س إضافية لا تعوض المواد الإجبارية الناقصة)</span></>
              : g.electiveCoursesRem === 0 ? "اكتملت الساعات الاختيارية بنجاح ✓" : `المتبقي: ${g.electiveCoursesRem} مواد اختيارية (${g.electiveHoursRem} ساعة)`}
          </span>
        </div>
        <div className="bg-purple-50/70 p-3 rounded-xl border border-purple-200/80">
          <div className="flex items-center justify-between mb-1"><span className="font-extrabold text-purple-900">🎓 مشروع التخرج <span dir="ltr">(CS 498 &amp; CS 499)</span>:</span><span className="font-mono font-black text-purple-700"><span id="gradProjectHours">{g.project}</span> / 6 س</span></div>
          <span id="gradProjectStatus" className={g.projectStatus.cls}>
            {g.projectStatus.kind === "done" ? "اكتمل مشروع التخرج بنجاح (\u2066CS 498 & CS 499\u2069) 🎓" : g.projectStatus.kind === "eligible" ? "مستوفٍ لشرط الساعات (94+ ساعة) ومؤهل للتسجيل ✓" : `متبقي ${g.projectStatus.left} ساعة لاستيفاء شرط تسجيل المشروع (المادة 23)`}
          </span>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        {[1, 2].map((n) => {
          const b = sm["box" + n];
          let msg;
          if (b.kind === "done") msg = <span className="text-emerald-700 font-bold">{n === 1 ? "تم إنجاز التدريب الصيفي الأول بنجاح ✓" : "تم إنجاز التدريب الصيفي الثاني بنجاح ✓"}</span>;
          else if (b.kind === "ready") msg = <span className="text-emerald-600 font-bold">{n === 1 ? `أنت مؤهل للتسجيل الآن ✓ (أنجزت ${b.earned} من 30 س)` : `أنت مؤهل للتسجيل الآن ✓ (أنجزت ${b.earned} من 30 س وأنهيت تدريب 1)`}</span>;
          else msg = <span className="text-slate-500">{n === 1 ? `غير مؤهل بعد: أنجزت ${b.earned} س من 30 س المطلوبة (متبقي ${b.left} س)` : `غير مؤهل بعد: (${b.reason})`}</span>;
          return (
            <label key={n} className={b.cls} id={`summerTrain${n}Box`}>
              <input type="checkbox" id={`checkSummerTrain${n}`} checked={sm["train" + n]} onChange={(e) => setTrain(n, e.target.checked)} className="w-4 h-4 mt-0.5 text-emerald-600 rounded cursor-pointer" />
              <div>
                <strong className="text-slate-800 block text-xs">{n === 1 ? "التدريب الصيفي الأول (120 ساعة تدريبية):" : "التدريب الصيفي الثاني (120 ساعة تدريبية):"}</strong>
                <span id={`summerTrain${n}Notice`} className="text-[10px] text-slate-500">{msg}</span>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
