// Display layer: grade band, graduation tracker, summer training, warnings (Art. 21).
// Pure port of the text/class logic in recalculateAll (main.js) and gpa-cap.js.
import { GRADE_POINTS, ALL_BATCHES, SEMESTER_CONFIGS, GRADE_FULL_NAMES } from "./config.js";
import { cgpaRound, lockCredits } from "./recalc.js";

const BANDS = [
  [4.0, "A+", "أداء أكاديمي استثنائي وممتاز جداً 🌟", false],
  [3.7, "A", "معدل ممتاز وقريب من القمة 🌟", false],
  [3.4, "A-", "معدل ممتاز وقريب من القمة 🌟", false],
  [3.2, "B+", "معدل جيد جداً ومؤهل لمرتبة الشرف 👏", false],
  [3.0, "B", "معدل جيد جداً، ومحتاج شوية مجهود للوصول للمرتبة الأعلى 👏", false],
  [2.8, "B-", "معدل جيد جداً منخفض 👍", false],
  [2.6, "C+", "معدل جيد مرتفع 👍", false],
  [2.4, "C", "معدل مستقر في النطاق الجيد 👍", false],
  [2.2, "C-", "معدل في نهاية النطاق الجيد، حاول ترفعه 💪", false],
  [2.0, "D+", "فوق الحد الأدنى للتخرج مباشرة ⚠️", false],
  [1.5, "D", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true],
  [1.0, "D-", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true],
  [-1, "F", "المعدل تحت 2.00 — في منطقة خطر الإنذار 🚨", true],
];
export function bandFor(v) {
  for (const b of BANDS) if (v >= b[0]) return b;
  return BANDS[BANDS.length - 1];
}
const bandLabel = (b) => (GRADE_FULL_NAMES[b[1]] || b[1]) + (b[3] ? " / إنذار أكاديمي" : "");

const BOX = {
  done: "flex items-start gap-2.5 p-2.5 rounded-xl border border-emerald-300 bg-emerald-50/70 transition cursor-pointer select-none",
  ready: "flex items-start gap-2.5 p-2.5 rounded-xl border border-emerald-200 bg-white hover:bg-emerald-50/40 transition cursor-pointer select-none",
  no: "flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100/80 transition cursor-pointer select-none",
};

export function present(state, r) {
  const g = r.graduation;
  const att = r.attemptedHours;
  const earned = r.earnedHours;
  const out = {};

  if (att === 0) out.band = { label: "-", text: "لم يتم تسجيل مقررات بعد" };
  else { const b = bandFor(r.cgpaDisplay); out.band = { label: bandLabel(b), text: b[2] }; }

  out.grad = {
    percentText: `${g.percent.toFixed(1)}%`, barPct: g.percent,
    counted: g.counted, electiveEarned: g.electiveEarned, earnedTotal: earned,
    remaining: g.remaining,
    remainingParts: [110 - g.compulsory > 0 ? `${110 - g.compulsory} إجباري` : null, 24 - g.elective > 0 ? `${24 - g.elective} اختياري` : null].filter(Boolean),
    compulsory: g.compulsory, compBar: Math.min(100, (g.compulsory / 110) * 100),
    elective: g.elective, electBar: Math.min(100, (g.electiveEarned / 24) * 100),
    surplus: g.electiveEarned > 24 ? g.electiveEarned - 24 : 0,
    electiveCoursesRem: Math.max(0, Math.ceil((24 - g.electiveEarned) / 3)),
    electiveHoursRem: Math.max(0, 24 - g.electiveEarned),
    project: g.project,
  };
  if (g.projectEarned >= 6) out.grad.projectStatus = { kind: "done", cls: "text-[10px] text-emerald-800 font-bold block mt-1" };
  else if (earned >= 94) out.grad.projectStatus = { kind: "eligible", cls: "text-[10px] text-emerald-700 font-bold block mt-1" };
  else out.grad.projectStatus = { kind: "remaining", left: 94 - earned, cls: "text-[10px] text-purple-800 font-semibold block mt-1" };

  // summer training (checkbox state is enforced: needs 30 counted hours, 2 needs 1)
  const st = state.summerTraining || {};
  const keep1 = !!st.train1 && g.counted >= 30;
  const keep2 = !!st.train2 && keep1;
  out.summer = { train1: keep1, train2: keep2 };
  if (keep1) out.summer.box1 = { cls: BOX.done, kind: "done" };
  else if (earned >= 30) out.summer.box1 = { cls: BOX.ready, kind: "ready", earned };
  else out.summer.box1 = { cls: BOX.no, kind: "no", earned, left: 30 - earned };
  if (keep2) out.summer.box2 = { cls: BOX.done, kind: "done" };
  else if (earned >= 30 && keep1) out.summer.box2 = { cls: BOX.ready, kind: "ready", earned };
  else out.summer.box2 = { cls: BOX.no, kind: "no", reason: !keep1 ? "يلزم إتمام التدريب الأول أولاً" : `متبقي ${Math.max(0, 30 - earned)} س` };

  out.warnings = computeWarnings(state, r);
  return out;
}

function computeWarnings(state, r) {
  const years = state.allYearsCourses || {};
  const view = state.currentViewYear || "الفرقة الأولى";
  const studentBatch = state.batch || "الفرقة الأولى";
  const batchIdx = Math.max(0, ALL_BATCHES.indexOf(studentBatch));
  const hasPrior = !!state.hasPriorWarnings;
  const priorCount = hasPrior ? parseInt(state.priorWarningsCount) || 1 : 0;
  const pHours = parseFloat(state.prevHours) || 0;
  const pGpa = parseFloat(state.prevGpa) || 0;
  const first = studentBatch === "الفرقة الأولى";
  let initial = 0;
  if (!first) { if (hasPrior) initial = priorCount; else if (pHours > 0 && pGpa < 2 && pGpa > 0) initial = 1; }
  let ra = first ? 0 : pHours;
  let rp = first ? 0 : pHours * pGpa;
  let consec = initial, total = initial, any = false;
  ALL_BATCHES.forEach((b) => {
    if (!first && ALL_BATCHES.indexOf(b) < batchIdx) return;
    const sd = years[b] || {};
    SEMESTER_CONFIGS.forEach((sem) => {
      let sa = 0, sp = 0;
      (sd[sem.id] || []).forEach((c) => {
        const grade = c.grade ?? "A";
        if (grade === "W") return;
        if (!c.searchVal || !c.searchVal.trim()) return;
        const credits = b === view ? lockCredits(c) : parseInt(c.credits) || 3;
        const pts = GRADE_POINTS[grade] !== undefined ? GRADE_POINTS[grade] : 0;
        sa += credits; sp += credits * pts;
      });
      if (sa > 0) {
        any = true; ra += sa; rp += sp;
        const e = ra > 0 ? cgpaRound(rp / ra) : 0;
        if (e < 2) { consec++; total++; } else consec = 0;
      }
    });
  });
  const overall = r.cgpa, attempted = r.attemptedHours;
  if (!any) {
    if (!first && (hasPrior || (pHours > 0 && pGpa < 2))) consec = initial;
    else if (overall < 2 && attempted > 0) consec = Math.max(1, initial);
    else consec = 0;
  }
  const onWarn = !(overall >= 2 || attempted === 0);
  if (!onWarn) consec = 0;
  const display = consec > 0 ? consec : hasPrior ? priorCount : 0;
  const historical = consec === 0 && display > 0;
  const dismissedBySix = onWarn && total >= 6 && display < 4;
  const capped = Math.min(4, display);
  const steps = [1, 2, 3, 4].map((i) => {
    if (i <= display) {
      if (historical) return "h-2.5 rounded-full bg-slate-400 transition-colors";
      if (display >= 4) return "h-2.5 rounded-full bg-rose-600 animate-pulse transition-colors";
      if (display === 3) return "h-2.5 rounded-full bg-rose-500 transition-colors";
      if (display === 2) return "h-2.5 rounded-full bg-amber-500 transition-colors";
      return "h-2.5 rounded-full bg-rose-400 transition-colors";
    }
    return "h-2.5 rounded-full bg-slate-200 transition-colors";
  });
  let badge, badgeCls, detail;
  if (dismissedBySix) {
    badge = `فصل أكاديمي (${total} إنذارات متفرقة)`;
    badgeCls = "text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white animate-pulse shadow-sm";
    detail = "🚨 بلغت 6 إنذارات أكاديمية متفرقة: تنص المادة (21) على الفصل من المعهد. إن كنت حاصلاً على 80% من ساعات التخرج تُمنح فرصة أخيرة لفصلين دراسيين أساسيين.";
  } else if (display === 0) {
    badge = "حالة ممتازة"; badgeCls = "text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800";
    detail = "المعدل أعلى من 2.00 (الحد الآمن). لا توجد إنذارات أكاديمية قائمة.";
  } else if (historical) {
    const wl = display === 1 ? "إنذار واحد" : display === 2 ? "إنذاران" : `${display} إنذارات`;
    badge = `سجل سابق: ${wl}`; badgeCls = "text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700";
    detail = `📋 سجل تاريخي: تم تسجيل ${wl} أكاديمية سابقة. المعدل الحالي جيد (أعلى من 2.00)، لكن الإنذارات السابقة مُدرجة في السجل الأكاديمي.`;
  } else if (display === 1) {
    badge = "إنذار أول (1 / 4)"; badgeCls = "text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800";
    detail = "إنذار أكاديمي أول: انخفض المعدل عن 2.00. أنت تحت الملاحظة الأكاديمية (الحد الأقصى للتسجيل 12-15 ساعة معتمدة - المادة 14 & 21).";
  } else if (display === 2) {
    badge = "إنذار ثانٍ (2 / 4)"; badgeCls = "text-[11px] font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-900";
    detail = "إنذار أكاديمي ثانٍ متتالي: استمرار انخفاض المعدل عن 2.00 لفصلين متتاليين. يجب التركيز على رفع المعدل لتفادي الإنذار الثالث.";
  } else if (display === 3) {
    badge = "إنذار ثالث حرج (3 / 4)"; badgeCls = "text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 border border-rose-300 animate-pulse";
    detail = "⚠️ إنذار أكاديمي ثالث متتالي! وضع أكاديمي حرج للغاية. إنذار رابع متتالي يؤدي إلى الفصل النهائي من المعهد (المادة 21-ب).";
  } else {
    badge = "فصل أكاديمي (4 / 4)"; badgeCls = "text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white animate-pulse shadow-sm";
    detail = "🚨 تجاوزت 4 إنذارات أكاديمية متتالية: تنص المادة (21) على الفصل من المعهد، ويُمنح الطالب الحاصل على 80% من ساعات التخرج فرصة أخيرة لفصلين دراسيين أساسيين (لا يشمل الصيفي).";
  }
  return { badge, badgeCls, detail, count: `${capped} / 4`, steps, level4: display >= 4 && !dismissedBySix };
}
