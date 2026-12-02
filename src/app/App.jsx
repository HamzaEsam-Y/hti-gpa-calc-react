import React, { useEffect, useCallback } from "react";
import Markup from "./MarkupGenerated.jsx";
import Calculator from "./Calculator.jsx";
import { useStore } from "./store.js";
import { startArabicHours } from "./arabicHours.js";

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

function switchTab(tab) {
  ["calculator", "suite", "bylaws", "tree"].forEach((t) => {
    const sec = document.getElementById(`${t}-section`);
    if (sec) sec.classList.toggle("hidden", t !== tab);
    const btn = document.getElementById(`tab-btn-${t}`);
    if (btn) btn.className = t === tab ? TAB_ON : TAB_OFF;
  });
}

export default function App() {
  const [state, update] = useStore();
  useEffect(() => startArabicHours(), []);
  useEffect(() => {
    const h = (e) => {
      const b = e.target.closest && e.target.closest("[id^=tab-btn-]");
      if (b) switchTab(b.id.replace("tab-btn-", ""));
    };
    document.addEventListener("click", h);
    // the login gate belongs to the later auth step; keep it out of the way in this preview
    return () => document.removeEventListener("click", h);
  }, []);
  const toast = useCallback(showToast, []);
  return <Markup calculator={<Calculator state={state} update={update} toast={toast} />} />;
}
