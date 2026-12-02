// Profile modal: same fields, validation, messages and side effects as the reference (js/ui.js saveProfileData).
const $ = (id) => document.getElementById(id);
const YEAR_RE = /^((19|20)\d{2})(\s*[\/\-]\s*((19|20)\d{2}))?$/;

export function openProfileModal(state) {
  const m = $("profile-modal");
  if (!m) return;
  $("modalStudentName").value = state.name || "";
  $("modalStudentCode").value = state.code || "";
  $("modalAcademicYear").value = state.year || "";
  $("modalStudentBatch").value = state.batch || "الفرقة الأولى";
  const yes = $("modalPriorWarnYes"), no = $("modalPriorWarnNo");
  if (yes && no) { yes.checked = !!state.hasPriorWarnings; no.checked = !state.hasPriorWarnings; }
  const cnt = $("modalPriorWarnCount");
  if (cnt) cnt.value = String(state.priorWarningsCount || 1);
  toggleModalPriorSection();
  toggleModalPriorCount();
  ["modalStudentName", "modalStudentCode", "modalAcademicYear"].forEach((id) => {
    const el = $(id); if (el) el.classList.remove("border-rose-400", "bg-rose-50");
  });
  ["nameFieldError", "codeFieldError", "yearFieldError"].forEach((id) => $(id) && $(id).classList.add("hidden"));
  const closeBtn = $("closeProfileModalBtn");
  if (closeBtn) closeBtn.classList.toggle("hidden", !(state.name && state.code));
  m.classList.remove("hidden");
}

export function closeProfileModal() {
  const m = $("profile-modal");
  if (m) m.classList.add("hidden");
}

export function toggleModalPriorSection() {
  const batch = $("modalStudentBatch")?.value || "";
  const sec = $("modalPriorWarnSection");
  if (sec) sec.classList.toggle("hidden", batch === "الفرقة الأولى");
}

export function toggleModalPriorCount() {
  const on = !!$("modalPriorWarnYes")?.checked;
  const w = $("modalPriorWarnCountWrapper");
  if (w) w.classList.toggle("hidden", !on);
}

export function saveProfile(e, state, update, toast) {
  if (e) e.preventDefault();
  const name = ($("modalStudentName").value || "").trim();
  const code = ($("modalStudentCode").value || "").trim();
  const year = ($("modalAcademicYear").value || "").trim();

  let hasError = false;
  const flag = (inputId, errId, ok) => {
    const input = $(inputId), err = $(errId);
    if (input) input.classList.toggle("border-rose-400", !ok), input.classList.toggle("bg-rose-50", !ok);
    if (err) err.classList.toggle("hidden", ok);
    if (!ok) hasError = true;
  };
  flag("modalStudentName", "nameFieldError", !!name && /^[\p{L}\s]+$/u.test(name));
  flag("modalStudentCode", "codeFieldError", !!code && /^\d+$/.test(code));
  flag("modalAcademicYear", "yearFieldError", !!year && YEAR_RE.test(year));

  if (hasError) {
    const firstBad = ["modalStudentName", "modalStudentCode", "modalAcademicYear"].map($).find((el) => el && el.classList.contains("border-rose-400"));
    if (firstBad) { firstBad.scrollIntoView({ behavior: "smooth", block: "center" }); firstBad.focus(); }
    toast("يرجى تصحيح الأخطاء في البيانات المُدخلة أولاً ⚠️ (الاسم والكود والعام الجامعي مطلوبة)", true);
    return null;
  }

  const oldBatch = state.batch;
  const batch = $("modalStudentBatch").value;
  const modalHasWarn = !!$("modalPriorWarnYes")?.checked;
  const modalWarnCount = $("modalPriorWarnCount")?.value || "1";

  update((s) => {
    s.name = name; s.code = code; s.year = year;
    s.batch = batch; s.currentViewYear = batch;
    if (batch !== "الفرقة الأولى") {
      s.hasPriorWarnings = modalHasWarn;
      s.priorWarningsCount = modalWarnCount;
      s.priorWarnAnswered = true;
    }
    if (oldBatch !== batch && batch !== "الفرقة الأولى") { s.prevHours = ""; s.prevGpa = ""; }
    return s;
  }, "تعديل الملف الشخصي");

  closeProfileModal();
  toast("تم حفظ وتحديث بيانات الملف الشخصي بنجاح! 🎉");
  return batch;
}

export function skipProfileSetup(toast) {
  closeProfileModal();
  toast("تم الدخول في الوضع السريع ⚡ يمكنك إضافة بياناتك لاحقاً من زر تعديل الملف الشخصي بالأعلى.");
}

export function resetEverything(update, toast) {
  const ok = window.confirm("هل أنت متأكد من إعادة ضبط كل شيء؟ سيتم حذف جميع المقررات والدرجات والبيانات المحفوظة نهائياً.");
  if (!ok) return;
  try { localStorage.removeItem("hti_gpa_state_v2"); } catch (e) {}
  update((s) => {
    s.name = ""; s.code = ""; s.year = "";
    s.batch = "الفرقة الأولى"; s.currentViewYear = "الفرقة الأولى";
    s.prevHours = ""; s.prevGpa = ""; s.prevAttemptedHours = 0; s.prevAttemptedFor = 0;
    s.hasPriorWarnings = false; s.priorWarningsCount = 1; s.priorWarnAnswered = false;
    s.hasConfiguredPastCourses = false; s.pastConfirmedBatches = [];
    s.summerTraining = { train1: false, train2: false };
    Object.keys(s.allYearsCourses).forEach((b) => {
      s.allYearsCourses[b] = { term_1: [], term_2: [], summer_term: [] };
    });
    return s;
  }, "إعادة ضبط المصنع");
  closeProfileModal();
  toast("تمت إعادة ضبط السجل والمصنع بنجاح! 🔄");
}
