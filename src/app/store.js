import { useEffect, useRef, useState, useCallback } from "react";
import { ALL_BATCHES, emptyYears } from "../engine/config.js";

export const STORAGE_KEY = "hti_gpa_state_v2";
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

export function useStore() {
  const [state, setState] = useState(loadState);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, updatedAt: Date.now() })); } catch (e) {}
  }, [state]);
  const update = useCallback((fn) => setState((s) => fn(structuredClone(s))), []);
  return [state, update];
}

let n = 0;
export const newRowId = () => "row_" + Date.now().toString(36) + (n++).toString(36);
