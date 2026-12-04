import React, { useEffect, useCallback, useRef, useState } from "react";
import Markup from "./MarkupGenerated.jsx";
import Calculator from "./Calculator.jsx";
import PastCourses from "./PastCourses.jsx";
import Transcript from "./Transcript.jsx";
import { useStore, defaultState } from "./store.js";
import { ALL_BATCHES, emptyYears } from "../engine/config.js";
import { exportBackup, restoreBackup } from "./backup.js";
import { openProfileModal, closeProfileModal, saveProfile, skipProfileSetup, resetEverything, toggleModalPriorSection, toggleModalPriorCount } from "./profile.js";
import { exportTranscriptToPDF } from "./pdfExport.js";
import { initAuth, cloudSave } from "./auth.js";
import { initTree, refreshTreeGraph } from "./tree.js";
import { initSmartTools } from "./smartTools.js";
import { startArabicHours } from "./arabicHours.js";
import { initTabStrip } from "./tabStrip.js";

const TAB_ON = "tab-btn px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-emerald-400 text-emerald-400 flex items-center gap-2 whitespace-nowrap transition";
const TAB_OFF = "tab-btn px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-200 flex items-center gap-2 whitespace-nowrap transition";

function showToast(msg, isError = false) {
  const t = document.getElementById("toastNotification");
  const m = document.getElementById("toastMessage");
  if (!t || !m) return;
  m.innerText = msg;
  const box = t.firstElementChild;
  if (box) box.className = isError ? "bg-slate-900 border border-rose-500 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3" : "bg-slate-900 border border-emerald-500 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3";
  t.style.zIndex = "300";
  t.classList.remove("translate-y-24", "opacity-0");
  setTimeout(() => t.classList.add("translate-y-24", "opacity-0"), 3000);
}

function applyTab(tab) {
  ["calculator", "suite", "bylaws", "tree"].forEach((t) => {
    const sec = document.getElementById(`${t}-section`);
    if (sec) sec.classList.toggle("hidden", t !== tab);
    const btn = document.getElementById(`tab-btn-${t}`);
    if (btn) btn.className = t === tab ? TAB_ON : TAB_OFF;
  });
}

/* smooth tab switch - the outgoing section fades out, the incoming one fades in */
const SECTIONS = { calculator: "calculator-section", suite: "suite-section", tree: "tree-section", bylaws: "bylaws-section" };
const OUT_MS = 150, IN_MS = 220;
let tabBusy = false;
function switchTab(tab) {
  let reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  const target = document.getElementById(SECTIONS[tab] || "");
  let current = null;
  for (const k in SECTIONS) {
    const el = document.getElementById(SECTIONS[k]);
    if (el && !el.classList.contains("hidden")) { current = el; break; }
  }
  if (reduce || tabBusy || !target || !current || current === target) { applyTab(tab); return; }
  tabBusy = true;

  current.classList.add("tab-swap-anim");
  current.style.transition = `opacity ${OUT_MS}ms ease, transform ${OUT_MS}ms ease`;
  current.style.opacity = "0";
  current.style.transform = "translateY(6px)";

  setTimeout(() => {
    applyTab(tab);
    current.classList.remove("tab-swap-anim");
    current.style.transition = "";
    current.style.opacity = "";
    current.style.transform = "";

    const incoming = document.getElementById(SECTIONS[tab]);
    if (incoming) {
      incoming.classList.add("tab-swap-anim");
      incoming.style.transition = "none";
      incoming.style.opacity = "0";
      incoming.style.transform = "translateY(-6px)";
      void incoming.offsetHeight;
      incoming.style.transition = `opacity ${IN_MS}ms ease, transform ${IN_MS}ms ease`;
      incoming.style.opacity = "1";
      incoming.style.transform = "translateY(0)";
      setTimeout(() => {
        incoming.classList.remove("tab-swap-anim");
        incoming.style.transition = "";
        incoming.style.opacity = "";
        incoming.style.transform = "";
        tabBusy = false;
      }, IN_MS + 40);
    } else {
      tabBusy = false;
    }
  }, OUT_MS);
}

export default function App() {
  const [state, update, hist] = useStore();
  const [pastOpen, setPastOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  useEffect(() => startArabicHours(), []);
  useEffect(() => initTabStrip(), []);
  useEffect(() => {
    const h = (e) => {
      const b = e.target.closest && e.target.closest("[id^=tab-btn-]");
      if (b) switchTab(b.id.replace("tab-btn-", ""));
      const t = e.target.closest && e.target.closest("#globalUndoBtn,#globalRedoBtn");
      if (t) {
        const d = t.id === "globalUndoBtn" ? hist.undo() : hist.redo();
        if (d) showToast(t.id === "globalUndoBtn" ? `↩️ تم التراجع عن: ${d}` : `↪️ تمت إعادة: ${d}`);
      }
    };
    document.addEventListener("click", h);
    // the login gate belongs to the later auth step; keep it out of the way in this preview
    return () => document.removeEventListener("click", h);
  }, [hist]);

  const histInit = useRef(false);
  useEffect(() => {
    if (!histInit.current) { histInit.current = true; return; }
    const u = document.getElementById("globalUndoBtn");
    const r = document.getElementById("globalRedoBtn");
    [[u, hist.canUndo], [r, hist.canRedo]].forEach(([btn, can]) => {
      if (!btn) return;
      btn.disabled = !can;
      btn.classList.toggle("opacity-50", !can);
      btn.classList.toggle("cursor-not-allowed", !can);
    });
  }, [hist.canUndo, hist.canRedo]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "z" && !e.shiftKey) {
        e.preventDefault();
        const d = hist.undo();
        if (d) showToast(`↩️ تم التراجع عن: ${d}`);
      } else if ((e.ctrlKey || e.metaKey) && (k === "y" || (k === "z" && e.shiftKey))) {
        e.preventDefault();
        const d = hist.redo();
        if (d) showToast(`↪️ تمت إعادة: ${d}`);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hist]);
  const toast = useCallback(showToast, []);
  const stateRef = useRef(state);
  stateRef.current = state;
  const applyRestored = useCallback((data) => {
    update((prev) => {
      const s = { ...defaultState(), ...data };
      const years = emptyYears();
      ALL_BATCHES.forEach((b) => { years[b] = { ...years[b], ...((data.allYearsCourses || {})[b] || {}) }; });
      s.allYearsCourses = years;
      s.summerTraining = { train1: false, train2: false, ...(data.summerTraining || {}) };
      return s;
    }, "استعادة نسخة احتياطية");
  }, [update]);

  useEffect(() => {
    const expBtn = document.getElementById("backupExportBtn");
    const resBtn = document.getElementById("backupRestoreBtn");
    const inp = document.getElementById("backupFileInput");
    const onExp = () => exportBackup(state, showToast);
    const onRestore = (e) => restoreBackup(e, applyRestored, showToast);
    const onResClick = () => inp && inp.click();
    if (expBtn) expBtn.addEventListener("click", onExp);
    if (resBtn) resBtn.addEventListener("click", onResClick);
    if (inp) inp.addEventListener("change", onRestore);
    return () => {
      if (expBtn) expBtn.removeEventListener("click", onExp);
      if (resBtn) resBtn.removeEventListener("click", onResClick);
      if (inp) inp.removeEventListener("change", onRestore);
    };
  }, [state, applyRestored]);

  useEffect(() => {
    const edit = document.getElementById("profileEditBtn");
    const form = document.getElementById("profileForm");
    const quick = document.getElementById("profileQuickBtn");
    const reset = document.getElementById("profileResetBtn");
    const close = document.getElementById("closeProfileModalBtn");
    const batchSel = document.getElementById("modalStudentBatch");
    const warnYes = document.getElementById("modalPriorWarnYes");
    const warnNo = document.getElementById("modalPriorWarnNo");
    const onOpen = () => openProfileModal(stateRef.current);
    const onSubmit = (e) => {
      const savedBatch = saveProfile(e, stateRef.current, update, showToast);
      if (savedBatch && savedBatch !== "الفرقة الأولى" && !stateRef.current.hasConfiguredPastCourses) {
        showToast("📋 يرجى تحديد المقررات السابقة التي اجتزتها قبل المتابعة", true);
        setPastOpen(true);
      }
    };
    const onQuick = () => skipProfileSetup(showToast);
    const onReset = () => resetEverything(update, showToast);
    if (edit) edit.addEventListener("click", onOpen);
    if (form) form.addEventListener("submit", onSubmit);
    if (quick) quick.addEventListener("click", onQuick);
    if (reset) reset.addEventListener("click", onReset);
    if (close) close.addEventListener("click", closeProfileModal);
    if (batchSel) batchSel.addEventListener("change", toggleModalPriorSection);
    [warnYes, warnNo].forEach((el) => el && el.addEventListener("change", toggleModalPriorCount));
    return () => {
      if (edit) edit.removeEventListener("click", onOpen);
      if (form) form.removeEventListener("submit", onSubmit);
      if (quick) quick.removeEventListener("click", onQuick);
      if (reset) reset.removeEventListener("click", onReset);
      if (close) close.removeEventListener("click", closeProfileModal);
      if (batchSel) batchSel.removeEventListener("change", toggleModalPriorSection);
      [warnYes, warnNo].forEach((el) => el && el.removeEventListener("change", toggleModalPriorCount));
    };
  }, [update]);

  useEffect(() => initSmartTools(), []);
  const cloudRef = useRef({});
  cloudRef.current.applyCloud = (data) => {
    const s = { ...defaultState(), ...data };
    const years = emptyYears();
    ALL_BATCHES.forEach((b) => { years[b] = { ...years[b], ...((data.allYearsCourses || {})[b] || {}) }; });
    s.allYearsCourses = years;
    s.summerTraining = { train1: false, train2: false, ...(data.summerTraining || {}) };
    hist.load(s);
  };
  useEffect(() => initAuth(showToast, {
    getState: () => stateRef.current,
    applyCloud: (d) => cloudRef.current.applyCloud(d),
    afterLoad: (d) => {
      if (!d || !d.name || !d.code) { openProfileModal({ ...stateRef.current, ...(d || {}) }); return; }
      const st = stateRef.current;
      if (st.batch !== "الفرقة الأولى" && !st.hasConfiguredPastCourses) setPastOpen(true);
    },
  }), []);
  useEffect(() => { cloudSave(state); }, [state]);
  useEffect(() => initTree(() => stateRef.current), []);
  useEffect(() => { refreshTreeGraph(state); }, [state]);

  useEffect(() => {
    const page = document.getElementById("transcriptPageBtn");
    const close = document.getElementById("transcriptCloseBtn");
    const print = document.getElementById("transcriptPrintBtn");
    const onOpen = () => setTranscriptOpen(true);
    const onClose = () => setTranscriptOpen(false);
    const onPrint = () => exportTranscriptToPDF(showToast, stateRef.current.currentViewYear);
    if (page) page.addEventListener("click", onOpen);
    if (close) close.addEventListener("click", onClose);
    if (print) print.addEventListener("click", onPrint);
    return () => {
      if (page) page.removeEventListener("click", onOpen);
      if (close) close.removeEventListener("click", onClose);
      if (print) print.removeEventListener("click", onPrint);
    };
  }, []);

  return (
    <>
      <Markup calculator={<Calculator state={state} update={update} toast={toast} openPastCourses={() => setPastOpen(true)} />} />
      <PastCourses state={state} update={update} toast={showToast} open={pastOpen} onClose={() => setPastOpen(false)} />
      <Transcript state={state} update={update} toast={showToast} open={transcriptOpen} onClose={() => setTranscriptOpen(false)} />
    </>
  );
}
