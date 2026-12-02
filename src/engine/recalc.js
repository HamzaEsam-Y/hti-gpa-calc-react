// Pure port of recalculateAll (main.js) plus the gpa-cap.js display rule.
// Input: saved state (hti_gpa_state_v2 format). Output: plain numbers, no DOM.
import { GRADE_POINTS, ALL_BATCHES, SEMESTER_CONFIGS, RETAKE_CAPS } from "./config.js";
import { COURSE_CATALOG, extractCourseCode } from "./catalog.js";

const THRESHOLDS = [1.0, 1.5, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0, 3.2, 3.4, 3.7, 4.0];
export const cgpaRound = (v) => Math.round(v * 1e9) / 1e9;
export function displayGpa(v) {
  v = Math.round(v * 1e9) / 1e9;
  let r = Math.round(v * 100) / 100;
  for (const t of THRESHOLDS) if (v < t && r >= t) r = Math.round((t - 0.01) * 100) / 100;
  return r;
}

export function maxAllowedCredits(cgpa, semId, completedHours = 0) {
  cgpa = cgpaRound(cgpa);
  if (semId === "summer_term") {
    if (cgpa >= 3.0) return { max: 9, reason: "فصل صيفي (المادة 14): حد أقصى 9 ساعات لمعدل 3.00 فأكثر" };
    return { max: 6, reason: "فصل صيفي (المادة 14): حد أقصى 6 ساعات لمعدل أقل من 3.00" };
  }
  if (completedHours <= 0) return { max: 21, reason: "أول فصل للطالب (بلا معدل تراكمي): حد أقصى 21 ساعة (المادة 14)" };
  if (cgpa >= 3.0) return { max: 21, reason: "المعدل 3.00 فأكثر: حد أقصى 21 ساعة معتمدة (المادة 14)" };
  if (cgpa >= 2.0) return { max: 18, reason: "المعدل من 2.00 إلى أقل من 3.00: حد أقصى 18 ساعة معتمدة (المادة 14)" };
  if (cgpa >= 1.0) return { max: 15, reason: "⚠️ المعدل من 1.00 إلى أقل من 2.00: حد أقصى 15 ساعة معتمدة (المادة 14)" };
  return { max: 12, reason: "⚠️ المعدل أقل من 1.00: حد أقصى 12 ساعة معتمدة (المادة 14)" };
}

// catalog credits are locked for catalog courses (same as the fixed site's row lock)
export const lockCredits = (c) => {
  const code = extractCourseCode(c.searchVal || "");
  const cat = code ? COURSE_CATALOG.find((x) => !x.isCustom && x.code.toUpperCase() === code.toUpperCase()) : null;
  return cat && cat.credits ? Number(cat.credits) : parseInt(c.credits) || 3;
};
const catOf = (code) => (code ? COURSE_CATALOG.find((x) => x.code.toUpperCase() === code.toUpperCase()) : null);
const gp = (g) => (GRADE_POINTS[g] !== undefined ? GRADE_POINTS[g] : 0);

export function computeAll(state) {
  const years = state.allYearsCourses || {};
  const view = state.currentViewYear || "الفرقة الأولى";
  const studentBatch = state.batch || "الفرقة الأولى";
  const batchIdxNow = Math.max(-1, ALL_BATCHES.indexOf(studentBatch));
  const curIdx = batchIdxNow < 0 ? 0 : batchIdxNow;


  // 1. semesters of viewed year
  const semesters = {};
  const semRaw = {};
  SEMESTER_CONFIGS.forEach((sem) => {
    let hours = 0, points = 0, count = 0;
    const seen = {};
    ((years[view] || {})[sem.id] || []).forEach((c) => {
      const sv = (c.searchVal || "").trim();
      if (!sv) return;
      const dup = extractCourseCode(sv);
      if (dup) { if (seen[dup]) return; seen[dup] = true; }
      if (c.grade === "W") return;
      const credits = lockCredits(c);
      count++; hours += credits; points += credits * gp(c.grade);
    });
    semRaw[sem.id] = { hours, points };
    semesters[sem.id] = { hours, points, count };
  });

  // 2. chronological engine
  const chrono = [];
  ALL_BATCHES.forEach((b) => {
    const semData = years[b] || {};
    SEMESTER_CONFIGS.forEach((sem) => {
      (semData[sem.id] || []).forEach((c) => {
        if (!c.searchVal || !c.searchVal.trim()) return;
        chrono.push({
          code: extractCourseCode(c.searchVal), searchVal: c.searchVal,
          credits: b === view ? lockCredits(c) : (parseInt(c.credits) || 3),
          grade: c.grade ?? "A", isRetake: !!c.isRetake, batch: b, semId: sem.id,
        });
      });
    });
  });

  const active = {};
  let tp = 0, att = 0, earned = 0, comp = 0, elec = 0, proj = 0;
  const prior = {};
  if (curIdx > 0) {
    ALL_BATCHES.slice(0, curIdx).forEach((b) => SEMESTER_CONFIGS.forEach((s) => {
      ((years[b] || {})[s.id] || []).forEach((pc) => {
        const k = extractCourseCode(pc.searchVal);
        if (k) prior[k] = { credits: parseInt(pc.credits) || 3, grade: pc.grade || "", gradeConfirmed: pc.gradeConfirmed === true };
      });
    }));
  }
  const retakeAnchorNotes = [];
  const semCapAdj = {};
  let adjH = 0, adjP = 0;
  const snap = {};
  const keys = [];
  ALL_BATCHES.forEach((b) => SEMESTER_CONFIGS.forEach((s) => keys.push(b + "|" + s.id)));
  let si = 0;
  const fill = (key) => {
    const t = keys.indexOf(key);
    while (si <= t && si < keys.length) { snap[keys[si]] = { pts: tp, att }; si++; }
  };
  let base = { att: 0, pts: 0 };

  chrono.forEach((c) => {
    fill(c.batch + "|" + c.semId);
    if (c.grade === "W") return;
    if (ALL_BATCHES.indexOf(c.batch) < curIdx) return;
    const key = c.code || c.searchVal;
    const pts = gp(c.grade);
    let rt = !!c.isRetake;
    if (!rt && active[key]) { if (active[key].grade === "F") rt = true; else return; }
    if (!rt && !active[key] && prior[key] && prior[key].grade !== "F") return;
    if (rt && active[key]) {
      const p = active[key];
      att -= p.credits; tp -= p.credits * p.pts;
      if (p.grade !== "F") {
        earned -= p.credits;
        if (p.isElective) elec -= p.credits; else if (p.isProject) proj -= p.credits; else comp -= p.credits;
      }
    }
    let skipEarned = false;
    if (rt && !active[key] && curIdx > 0) {
      const pr = prior[key];
      const passed = pr && pr.grade !== "F" && pr.grade !== "W";
      if (passed) {
        skipEarned = true;
        if (pr.grade && pr.gradeConfirmed && GRADE_POINTS[pr.grade] !== undefined) {
          adjH += pr.credits; adjP += pr.credits * GRADE_POINTS[pr.grade];
        } else retakeAnchorNotes.push(key);
      } else retakeAnchorNotes.push(key);
    }
    let counted = pts;
    let afterFail = false;
    if (rt) {
      const pa = active[key];
      if (pa) afterFail = pa.grade === "F";
      else { const pr = prior[key]; afterFail = !!(pr && pr.grade === "F"); }
    }
    if (rt && afterFail) {
      const pf = active[key] ? active[key].fails || 0 : 0;
      const ck = pf >= 3 ? "fail_3" : pf === 2 ? "fail_2" : "fail_1";
      counted = Math.min(RETAKE_CAPS[ck].points, pts);
      if (counted < pts && c.batch === view && c.grade !== "W") {
        const a = semCapAdj[c.semId] || (semCapAdj[c.semId] = { points: 0, notes: [] });
        a.points += (parseFloat(c.credits) || 0) * (pts - counted);
        a.notes.push(`${key}: ${c.grade} ← ${RETAKE_CAPS[ck].grade}`);
      }
    }
    att += c.credits; tp += c.credits * counted;
    const cat = COURSE_CATALOG.find((x) => x.code.toUpperCase() === c.code.toUpperCase());
    const isElective = cat ? cat.type === "اختياري" : false;
    const isProject = c.code === "CS 498" || c.code === "CS 499";
    if (c.grade !== "F" && !skipEarned) {
      earned += c.credits;
      if (isElective) elec += c.credits; else if (isProject) proj += c.credits; else comp += c.credits;
    }
    const pe = active[key];
    active[key] = { fails: (pe ? pe.fails || 0 : 0) + (c.grade === "F" ? 1 : 0), credits: c.credits, pts: counted, grade: c.grade, isElective, isProject };
  });
  fill(keys[keys.length - 1]);

  if (studentBatch !== "الفرقة الأولى") {
    let pH = parseFloat(state.prevHours) || 0;
    if (pH === 0 && curIdx > 0) {
      ALL_BATCHES.slice(0, curIdx).forEach((b) => SEMESTER_CONFIGS.forEach((s) => {
        ((years[b] || {})[s.id] || []).forEach((c) => { if (c.grade !== "F" && c.grade !== "W") pH += parseInt(c.credits) || 0; });
      }));
    }
    const pG = parseFloat(state.prevGpa) || 0;
    let pAtt = pH;
    const pah = parseFloat(state.prevAttemptedHours) || 0;
    if (pah > 0 && parseFloat(state.prevAttemptedFor) === pH && pah >= pH) pAtt = pah;
    att += pAtt; tp += pAtt * pG; earned += pH; comp += pH;
    let pe = 0;
    if (curIdx > 0) {
      ALL_BATCHES.slice(0, curIdx).forEach((b) => SEMESTER_CONFIGS.forEach((s) => {
        ((years[b] || {})[s.id] || []).forEach((pc) => {
          if (pc.grade === "F" || pc.grade === "W") return;
          const code = extractCourseCode(pc.searchVal);
          const cat = catOf(code);
          if (cat && cat.type === "اختياري") pe += parseInt(pc.credits) || cat.credits || 0;
        });
      }));
    }
    pe = Math.min(pe, pH);
    comp -= pe; elec += pe;
    att -= adjH; tp -= adjP;
    base = { att: pAtt - adjH, pts: pAtt * pG - adjP };
  }

  const preTerm = (semId) => {
    const s = snap[view + "|" + semId] || { pts: 0, att: 0 };
    const a = s.att + base.att, p = s.pts + base.pts;
    return { att: a, cgpa: a > 0 ? cgpaRound(p / a) : 0 };
  };

  SEMESTER_CONFIGS.forEach((sem) => {
    const raw = semRaw[sem.id];
    const adj = semCapAdj[sem.id];
    let sg = raw.hours > 0 ? raw.points / raw.hours : 0;
    let capped = false;
    if (raw.hours > 0 && adj) { sg = (raw.points - adj.points) / raw.hours; capped = true; }
    const lim = maxAllowedCredits(preTerm(sem.id).cgpa, sem.id, preTerm(sem.id).att);
    Object.assign(semesters[sem.id], {
      sgpa: displayGpa(sg), capped, capNotes: adj ? adj.notes : [],
      maxAllowed: lim.max, overLimit: raw.hours > lim.max,
      limitText: `تنبيه اللائحة (المادة 14): تجاوزت سقف التسجيل المسموح لمعدلك (${lim.max} ساعة)؛ ساعتك المسجلة حالياً ${raw.hours} ساعة. ${lim.reason}`,
      underMin: sem.id !== "summer_term" && raw.hours > 0 && raw.hours < 9,
    });
  });

  const cgpa = att > 0 ? cgpaRound(tp / att) : 0;
  const cProj = Math.min(6, proj);
  const cComp = Math.min(104, comp) + cProj;
  const cElec = Math.min(24, elec);
  const counted = cComp + cElec;
  return {
    semesters, cgpa, cgpaDisplay: displayGpa(cgpa), attemptedHours: att, points: tp, earnedHours: earned,
    graduation: {
      counted, remaining: Math.max(0, 134 - counted), percent: Math.min(100, Math.max(0, (counted / 134) * 100)),
      compulsory: cComp, elective: cElec, project: cProj, electiveEarned: elec, projectEarned: proj,
    },
    retakeAnchorNotes,
  };
}
