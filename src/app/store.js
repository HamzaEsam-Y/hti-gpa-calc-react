import { useEffect, useRef, useState, useCallback } from "react";
import { ALL_BATCHES, emptyYears } from "../engine/config.js";

export const STORAGE_KEY = "hti_gpa_state_v2";
const MAX_HISTORY = 30;

export const defaultState = () => ({
  hasConfiguredPastCourses: false, pastConfirmedBatches: [], priorWarnAnswered: false,
  name: "", code: "", year: "", batch: "الفرقة الأولى", currentViewYear: "الفرقة الأولى",
  prevHours: "", prevAttemptedHours: 0, prevAttemptedFor: 0, prevGpa: "",
  hasPriorWarnings: false, priorWarningsCount: 1, summerTraining: { train1: false, train2: false },
  allYearsCourses: emptyYears(), semesters: {},
});

export function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!raw) return defaultState();
    const s = { ...defaultState(), ...raw };
    const years = emptyYears();
    ALL_BATCHES.forEach((b) => { years[b] = { ...years[b], ...((raw.allYearsCourses || {})[b] || {}) }; });
    s.allYearsCourses = years;
    s.summerTraining = { train1: false, train2: false, ...(raw.summerTraining || {}) };
    return s;
  } catch (e) { return defaultState(); }
}

// Same fingerprint idea as the reference: only fields that change what the student sees,
// so invisible churn does not create an empty undo step.
function stateKey(s) {
  const courses = {};
  Object.keys(s.allYearsCourses || {}).forEach((y) => {
    courses[y] = {};
    Object.keys(s.allYearsCourses[y] || {}).forEach((sem) => {
      courses[y][sem] = (s.allYearsCourses[y][sem] || []).map((c) => [
        c.searchVal || "", c.credits, c.grade, !!c.isRetake, c.searchVal ? !!c.gradeConfirmed : null,
      ]);
    });
  });
  return JSON.stringify({
    y: s.currentViewYear, b: s.batch, c: courses, h: s.prevHours, g: s.prevGpa,
    pa: s.prevAttemptedHours || 0,
    st: [!!(s.summerTraining || {}).train1, !!(s.summerTraining || {}).train2],
    n: s.name || "", cd: s.code || "", yr: s.year || "",
    pw: [!!s.hasPriorWarnings, s.priorWarningsCount],
  });
}

export function useStore() {
  const [state, setState] = useState(loadState);
  const stateRef = useRef(state);
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const [hist, setHist] = useState({ canUndo: false, canRedo: false });
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, updatedAt: Date.now() })); } catch (e) {}
  }, [state]);

  const sync = () => setHist({ canUndo: undoStack.current.length > 0, canRedo: redoStack.current.length > 0 });
  const commit = (next) => { stateRef.current = next; setState(next); sync(); };

  const update = useCallback((fn, description = "تعديل") => {
    const prev = stateRef.current;
    const next = fn(structuredClone(prev));
    if (stateKey(next) === stateKey(prev)) { commit(next); return; }
    undoStack.current.push({ state: structuredClone(prev), description });
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift();
    redoStack.current = [];
    commit(next);
  }, []);

  const undo = useCallback(() => {
    const entry = undoStack.current.pop();
    if (!entry) return null;
    redoStack.current.push({ state: structuredClone(stateRef.current), description: entry.description });
    commit(entry.state);
    return entry.description;
  }, []);

  const redo = useCallback(() => {
    const entry = redoStack.current.pop();
    if (!entry) return null;
    undoStack.current.push({ state: structuredClone(stateRef.current), description: entry.description });
    commit(entry.state);
    return entry.description;
  }, []);

  // replace the whole state without an undo step (used when the cloud copy loads)
  const load = useCallback((next) => { undoStack.current = []; redoStack.current = []; commit(next); }, []);

  return [state, update, { ...hist, undo, redo, load }];
}
