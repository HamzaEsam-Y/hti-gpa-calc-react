import React, { useState } from "react";
import Icon from "./Icon.jsx";

/* theme: same key as the bootstrap in index.html; always starts light, dark only after a tap */
function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    document.documentElement.style.colorScheme = next ? "dark" : "light";
    try { localStorage.setItem("gpa_theme_v1", next ? "dark" : "light"); } catch (e) {}
    setDark(next);
  };
  return [dark, toggle];
}

/* guide card: collapsible on phones; open on the first visit only (desktop always shows the steps) */
function useGuideCard() {
  const [open, setOpen] = useState(() => {
    try {
      if (localStorage.getItem("gpa_guide_seen_v1") === "1") return false;
      localStorage.setItem("gpa_guide_seen_v1", "1");
      return true;
    } catch (e) { return false; }
  });
  return [open, () => setOpen((o) => !o)];
}

export default function Markup(props) {
    const [dark, toggleTheme] = useTheme();
    const [guideOpen, toggleGuide] = useGuideCard();
    return (
      <div>
        {/* ============================================================== */}
        {/* 1. MANDATORY GOOGLE LOGIN OVERLAY */}
        {/* ============================================================== */}
        <div id="login-overlay" className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4 transition-all duration-300">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border border-slate-100 flex flex-col items-center">
            <div className="w-16 h-16 bg-emerald-500 text-slate-950 rounded-2xl flex items-center justify-center font-black text-3xl shadow-lg shadow-emerald-500/30 mb-4">
              HTI
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">بوابة HTI الأكاديمية</h2>
            <p className="text-xs font-bold text-emerald-600 mb-2">قسم علوم الحاسب - لائحة 134 ساعة</p>
            <p className="text-slate-600 text-xs leading-relaxed mb-6">تسجيل الدخول بحساب Google مطلوب للوصول إلى حاسبة المعدل التراكمي وتفعيل المزامنة السحابية لدرجاتك ☁️</p>
            <button id="loginOverlayBtn" className="w-full flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all duration-200 transform active:scale-98">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>تسجيل الدخول باستخدام Google</span>
            </button>
            <span className="text-[10px] text-slate-400 mt-4 block">بياناتك الأكاديمية مشفرة ومحفوظة بأمان في خادم الموقع</span>
          </div>
        </div>
        {/* ============================================================== */}
        {/* 2. STUDENT PROFILE FORM MODAL (صفحة تسجيل وتعديل البيانات) */}
        {/* ============================================================== */}
        <div id="profile-modal" className="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 relative">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xl">
                <i data-lucide="user-check" className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">الملف الأكاديمي للطالب</h3>
                <p className="text-xs text-slate-500">سجل بياناتك الجامعية مرة واحدة ويمكنك تعديلها لاحقاً بسهولة</p>
              </div>
            </div>
            <form id="profileForm" noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">اسم الطالب رباعي: <span className="text-rose-500 text-[10px] font-normal">(حروف فقط)</span></label>
                <input type="text" id="modalStudentName" required placeholder="أدخل اسمك كما في الكارنيه..." className="w-full text-sm font-semibold px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
                <p id="nameFieldError" className="hidden mt-1 text-[11px] text-rose-600 font-bold">⚠️ الاسم يجب أن يحتوي على حروف ومسافات فقط، بدون أرقام أو رموز.</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">الرقم الأكاديمي (كود المعهد): <span className="text-rose-500 text-[10px] font-normal">(أرقام فقط)</span></label>
                <input type="text" id="modalStudentCode" required placeholder="مثال: 20230420" inputMode="numeric" className="w-full text-sm font-mono font-semibold px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
                <p id="codeFieldError" className="hidden mt-1 text-[11px] text-rose-600 font-bold">⚠️ الكود الجامعي يجب أن يحتوي على أرقام فقط، بدون حروف.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">العام الجامعي: <span className="text-rose-500 text-[10px] font-normal">(أرقام وشرطة فقط)</span></label>
                  <input type="text" id="modalAcademicYear" required placeholder="مثال: 2024/2025" inputMode="numeric" className="w-full text-sm font-semibold px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
                  <p id="yearFieldError" className="hidden mt-1 text-[11px] text-rose-600 font-bold">⚠️ العام الجامعي يجب أن يكون سنة من ٤ أرقام (مثال: 2025) أو مدى سنتين (مثال: 2024/2025).</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">الفرقة الدراسية:</label>
                  <select id="modalStudentBatch" className="w-full text-sm font-bold px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none">
                    <option value="الفرقة الأولى">الفرقة الأولى (مستجد)</option>
                    <option value="الفرقة الثانية">الفرقة الثانية</option>
                    <option value="الفرقة الثالثة">الفرقة الثالثة</option>
                    <option value="الفرقة الرابعة">الفرقة الرابعة (تخرج)</option>
                  </select>
                </div>
              </div>
              {/* Academic Warnings Question in Profile Modal for Years 2 to 4 */}
              <div id="modalPriorWarnSection" className="hidden p-3.5 bg-rose-50/80 rounded-xl border border-rose-200 space-y-2">
                <div className="flex items-center gap-2">
                  <i data-lucide="shield-alert" className="w-4 h-4 text-rose-600 shrink-0" />
                  <label className="block text-xs font-bold text-slate-800">هل حصلت على أي إنذار أكاديمي في فصول سابقة (معدل أقل من 2.00)؟</label>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" name="modalPriorWarn" id="modalPriorWarnNo" defaultValue="no" defaultChecked className="text-emerald-600 cursor-pointer" />
                    <span>لا، لم أحصل على إنذار</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-rose-700">
                    <input type="radio" name="modalPriorWarn" id="modalPriorWarnYes" defaultValue="yes" className="text-rose-600 cursor-pointer" />
                    <span>نعم، حصلت على إنذار</span>
                  </label>
                </div>
                <div id="modalPriorWarnCountWrapper" className="hidden pt-1.5 flex items-center gap-2">
                  <label className="text-xs font-bold text-rose-900">كم عدد الإنذارات المتتالية السابقة؟</label>
                  <select id="modalPriorWarnCount" className="text-xs font-black px-3 py-1.5 bg-white border border-rose-300 rounded-lg text-rose-900">
                    <option value={1}>إنذار واحد (1)</option>
                    <option value={2}>إنذاران متتاليان (2)</option>
                    <option value={3}>3 إنذارات متتالية (خطر فصل!)</option>
                  </select>
                </div>
              </div>
              <div className="pt-3 flex gap-3">
                <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3 rounded-xl shadow-md transition-all text-sm">
                  حفظ البيانات
                </button>
                <button type="button" id="closeProfileModalBtn" className="hidden px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition">
                  إلغاء
                </button>
              </div>
              <button id="profileQuickBtn" type="button" className="w-full flex items-center justify-center gap-2 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 font-bold py-2.5 px-4 rounded-xl border border-dashed border-slate-300 transition text-xs">
                <i data-lucide="zap" className="w-4 h-4" />
                <span>المتابعة بدون بيانات (حساب سريع) ⚡</span>
              </button>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button id="profileResetBtn" type="button" className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl transition flex items-center gap-1.5 border border-rose-200">
                  <i data-lucide="trash-2" className="w-4 h-4" />
                  <span>إعادة ضبط المصنع (حذف جميع البيانات والبدء من جديد)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
        {/* ============================================================== */}
        {/* 3. ACADEMIC TRANSCRIPT MODAL (سجل المواد والتقديرات لكل سنة وترم) */}
        {/* ============================================================== */}
        <div id="transcript-modal" className="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-1.5 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-emerald-500/20 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-emerald-500/30">
                  <i data-lucide="scroll-text" className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-lg font-black flex items-center gap-2 flex-wrap">
                    <span>السجل الأكاديمي التراكمي الشامل (Official Transcript)</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-mono">134 Hrs</span>
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">سجل المقررات والدرجات والمعدلات الفردية والتراكمية عبر كافة السنوات والفصول الدراسية</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button id="transcriptPrintBtn" className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition transform active:scale-95">
                  <i data-lucide="printer" className="w-4 h-4" />
                  <span>طباعة / حفظ PDF</span>
                </button>
                <button id="transcriptCloseBtn" className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition" title="إغلاق">
                  <i data-lucide="x" className="w-5 h-5" />
                </button>
              </div>
            </div>
            {/* Student Summary Info Bar */}
            <div className="bg-slate-50 border-b border-slate-200 p-4 px-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs shrink-0">
              <div>
                <span className="block text-slate-400 font-bold mb-0.5">اسم الطالب:</span>
                <strong id="transcriptStudentName" dir="auto" className="text-slate-900 font-extrabold text-sm" style={{unicodeBidi: 'isolate'}}>-</strong>
              </div>
              <div>
                <span className="block text-slate-400 font-bold mb-0.5">الرقم الأكاديمي:</span>
                <strong id="transcriptStudentCode" className="text-slate-900 font-mono font-bold text-sm">-</strong>
              </div>
              <div>
                <span className="block text-slate-400 font-bold mb-0.5">المعدل التراكمي العام (CGPA):</span>
                <strong id="transcriptCgpa" className="text-emerald-700 font-black text-base">0.00</strong>
              </div>
              <div>
                <span className="block text-slate-400 font-bold mb-0.5">إجمالي الساعات المكتسبة:</span>
                <strong id="transcriptHours" className="text-slate-900 font-black text-sm">0 من 134 ساعة</strong>
              </div>
            </div>
            {/* Scrollable Transcript Content */}
            <div id="transcriptContentBody" className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Rendered dynamically by renderTranscript() */}
            </div>
            {/* Modal Footer */}
            <div className="bg-slate-50 border-t border-slate-200 p-3 px-6 flex justify-between items-center text-[11px] text-slate-500 shrink-0">
              <span>قسم علوم الحاسب - المعهد التكنولوجي العالي بالعاشر من رمضان</span>
              <button className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-lg transition text-xs">
                إغلاق النافذة
              </button>
            </div>
          </div>
        </div>
        {/* ============================================================== */}
        {/* 4. PAST COURSES CHECKLIST MODAL (تحديد المقررات السابقة للفرق 2 و 3 و 4) */}
        {/* ============================================================== */}
        <div id="past-courses-modal" className="hidden fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[97vh] sm:h-auto sm:max-h-[94vh] animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-3 sm:p-5 border-b border-emerald-500/20 shrink-0">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-lg shadow-emerald-500/30 shrink-0">
                    <i data-lucide="check-check" className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                      <span>تحديد المقررات السابقة المجتازة بنجاح</span>
                      <span id="pastModalBatchBadge" className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full font-bold">الفرقة الثانية</span>
                    </h3>
                    <p className="hidden sm:block text-xs text-slate-300 font-medium">خطوة إلزامية: يرجى تحديد المواد التي أنجزتها بنجاح لتفعيل شجرة المتطلبات وحساب التخرج بدقة</p>
                  </div>
                </div>
                <button id="closePastCoursesModalBtn" className="hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition" title="إغلاق النافذة">
                  <i data-lucide="x" className="w-5 h-5" />
                </button>
              </div>
              {/* Quick actions and counters */}
              <div className="mt-2 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <button id="pastSelectAllBtn" type="button" className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-xs flex items-center gap-1.5">
                    <i data-lucide="check" className="w-3.5 h-3.5" />
                    <span>تحديد كل المقررات (اجتزت الكل بنجاح ✓)</span>
                  </button>
                  <button id="pastClearAllBtn" type="button" className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold transition">
                    إلغاء تحديد الكل ✕
                  </button>
                </div>
                <div className="text-[11px] font-semibold text-emerald-300 flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span>الساعات المحددة: <strong id="pastModalHoursCount" className="text-white font-black text-xs">0</strong> س</span>
                  <span className="text-slate-500">|</span>
                  <span>عدد المواد: <strong id="pastModalCoursesCount" className="text-white font-black text-xs">0</strong></span>
                </div>
              </div>
            </div>
            {/* بانر تنبيه إجباري (يظهر فقط عند أول دخول) */}
            <div id="pastModalMandatoryBanner" className="hidden px-3 sm:px-6 py-2 bg-amber-50 border-b border-amber-200 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="text-base shrink-0">⚠️</span>
                <div>
                  <p className="text-xs font-black text-amber-900">خطوة إجبارية — لا يمكن المتابعة قبل تحديد مقرراتك</p>
                  <p className="text-[11px] text-amber-800 font-medium mt-0.5">يرجى تحديد جميع المقررات التي اجتزتها بنجاح في السنوات السابقة، ثم اضغط "حفظ المقررات".</p>
                </div>
              </div>
            </div>
            {/* Search & Add Bar in Past Courses Modal */}
            <div className="px-3 sm:px-6 py-2 bg-white border-b border-slate-200 shrink-0">
              <div className="relative">
                <input type="text" id="pastCoursesSearchInput" placeholder="🔍 ابحث بكود المادة أو اسمها (أو اكتب اسم مادة لإضافتها إذا لم تكن موجودة بالقائمة)..." className="w-full text-xs font-bold pr-9 pl-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
                <i data-lucide="search" className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              </div>
              <div id="pastCoursesSearchAddBox" className="hidden mt-2 p-2.5 bg-emerald-50/80 border border-emerald-300 rounded-xl text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0">+</span>
                  <div className="truncate">
                    <span className="font-extrabold text-slate-800 text-xs">مادة غير مدرجة بالقائمة: </span>
                    <span id="pastCoursesSearchCustomName" className="font-bold text-emerald-800 text-xs" />
                  </div>
                </div>
                <button id="pastCustomAddBtn" type="button" className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition shadow-xs shrink-0 flex items-center gap-1">
                  <span>+ إضافة كمادة سابقة مجتازة</span>
                </button>
              </div>
            </div>
            {/* Checklist Body */}
            <div id="pastCoursesListContainer" className="p-2.5 sm:p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50/50 overscroll-contain">
              {/* Rendered dynamically by renderPastCoursesChecklist() */}
            </div>
            {/* Modal Footer */}
            <div className="p-2.5 sm:p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
              <div className="hidden sm:block text-xs text-slate-500 text-center sm:text-right">
                💡 يمكنك دائماً تعديل أي مقرر أو تقديره لاحقاً من سجل المقررات الأكاديمي.
              </div>
              <button id="pastSaveBtn" type="button" className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-600/20 transition-all transform active:scale-95">
                <i data-lucide="check-circle" className="w-4 h-4" />
                <span>حفظ المقررات</span>
              </button>
            </div>
          </div>
        </div>
        {/* Main Navigation Header */}
        <header className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white shadow-xl sticky top-0 z-40 border-b border-emerald-500/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="w-11 h-11 bg-emerald-500 text-slate-950 rounded-xl flex items-center justify-center font-extrabold text-2xl shadow-lg shadow-emerald-500/30">
                HTI
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-2">
                  HTI-GPA-Calc
                  <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">لائحة 134 ساعة</span>
                </h1>
                <p className="text-[11px] text-slate-300 font-medium">قسم علوم الحاسب - المعهد التكنولوجي العالي بالعاشر من رمضان</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div id="autoSaveIndicator" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-900/60 border border-emerald-500/40 rounded-xl text-xs text-emerald-300 font-semibold shadow-inner">
                <i data-lucide="cloud-check" id="syncIcon" className="w-4 h-4 text-emerald-400" />
                <span id="syncText">حفظ تلقائي سحابي ومحلي</span>
              </div>
              <button id="transcriptPageBtn" className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md border border-emerald-400/40" title="عرض السجل الأكاديمي الشامل لجميع السنوات">
                <i data-lucide="file-text" className="w-4 h-4 text-emerald-200" />
                <span className="hidden sm:inline">السجل الأكاديمي (Transcript)</span>
                <span className="sm:hidden">السجل الأكاديمي</span>
              </button>
              {/* Backup & Restore Buttons */}
              <div className="hidden md:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
                <button id="backupExportBtn" className="p-1.5 rounded-lg text-slate-300 hover:text-emerald-400 hover:bg-slate-700 transition" title="تصدير نسخة احتياطية من درجاتك (JSON Backup)">
                  <i data-lucide="download" className="w-4 h-4" />
                </button>
                <button id="backupRestoreBtn" className="p-1.5 rounded-lg text-slate-300 hover:text-emerald-400 hover:bg-slate-700 transition" title="استيراد نسخة احتياطية سابقة (Restore)">
                  <i data-lucide="upload" className="w-4 h-4" />
                </button>
                <button className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-slate-700 transition" title="إعادة ضبط السجل والمصنع (Reset All)">
                  <i data-lucide="rotate-ccw" className="w-4 h-4" />
                </button>
                <input type="file" id="backupFileInput" className="hidden" accept=".json" />
              </div>
              <button id="themeToggle" type="button" onClick={toggleTheme} title={dark ? "الوضع النهاري" : "الوضع الليلي"} aria-label="تبديل الوضع الليلي"
                      className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 flex items-center justify-center shrink-0">
                <Icon name={dark ? "sun" : "moon"} className="w-4 h-4" />
              </button>
              <div id="authContainer">
                <button id="googleSignInBtn" className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition shadow-md border border-slate-200">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>تسجيل الدخول بجوجل</span>
                </button>
                <div id="userProfileBox" className="hidden flex items-center gap-2.5 bg-slate-800/90 border border-slate-700 py-1 px-2.5 rounded-xl">
                  <img id="userAvatar" src alt="avatar" className="w-7 h-7 rounded-full border border-emerald-400 object-cover" />
                  <div className="text-right">
                    <span id="userName" className="block text-xs font-bold text-white leading-tight">طالب</span>
                    <span className="block text-[10px] text-emerald-300 font-mono leading-none">بياناتك محفوظة سحابياً ☁️</span>
                  </div>
                  <button id="profileEditBtn" className="p-1.5 rounded-lg text-emerald-400 hover:text-emerald-300 hover:bg-slate-700/60 transition" title="تعديل الملف الشخصي">
                    <i data-lucide="user-cog" className="w-4 h-4" />
                  </button>
                  <button id="signOutBtn" className="p-1 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 transition" title="تسجيل الخروج">
                    <i data-lucide="log-out" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
          {/* Sub Navigation Tabs */}
          <div id="tabs-scroller" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex overflow-x-auto border-t border-slate-800/80 scrollbar-none">
            <button id="tab-btn-calculator" className="tab-btn px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-emerald-400 text-emerald-400 flex items-center gap-2 whitespace-nowrap transition">
              <i data-lucide="calculator" className="w-4 h-4" />
              <span>الحاسبة والفصول</span>
            </button>
            <button id="tab-btn-suite" className="tab-btn px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-200 flex items-center gap-2 whitespace-nowrap transition">
              <i data-lucide="sparkles" className="w-4 h-4 text-amber-400" />
              <span>الأدوات الذكية</span>
            </button>
            <button id="tab-btn-tree" className="tab-btn px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-200 flex items-center gap-2 whitespace-nowrap transition">
              <i data-lucide="git-merge" className="w-4 h-4 text-teal-400" />
              <span>شجرة المتطلبات</span>
            </button>
            <button id="tab-btn-bylaws" className="tab-btn px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold border-b-2 border-transparent text-slate-400 hover:text-slate-200 flex items-center gap-2 whitespace-nowrap transition">
              <i data-lucide="book-open" className="w-4 h-4" />
              <span>اللائحة الأكاديمية</span>
            </button>
          </div>
        </header>
        {/* Notification Banner Container with Undo Button */}
        <div id="toastNotification" className="fixed bottom-5 left-5 z-50 transform translate-y-24 opacity-0 transition-all duration-300">
          <div className="bg-slate-900 border border-emerald-500 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3">
            <div id="toastIcon" className="text-emerald-400"><i data-lucide="check-circle" className="w-5 h-5" /></div>
            <p id="toastMessage" className="text-sm font-medium">تم الحفظ بنجاح!</p>
            <button id="toastUndoBtn" className="hidden text-xs font-extrabold text-amber-300 hover:text-amber-200 bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-400/40 transition">
              تراجع (Undo) ↩️
            </button>
          </div>
        </div>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full space-y-6">
          {/* Onboarding Guidance */}
          <div id="guideCard" className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-200/90 rounded-2xl p-3 sm:p-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow">
                <i data-lucide="compass" className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-slate-900 text-[13px] sm:text-sm leading-snug flex items-center gap-1.5 min-w-0">
                    <span>خريطة الاستخدام والإرشادات الأكاديمية للطالب</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-900 font-bold shrink-0 hidden md:inline">دليلك الأكاديمي</span>
                  </h3>
                  <button id="guideToggle" type="button" onClick={toggleGuide} aria-expanded={guideOpen ? "true" : "false"} aria-controls="guideSteps"
                          className="md:hidden shrink-0 w-7 h-7 rounded-full bg-white/70 border border-emerald-200 text-emerald-800 flex items-center justify-center">
                    <Icon name="chevron-down" className={"w-4 h-4 transition-transform duration-200" + (guideOpen ? " rotate-180" : "")} />
                  </button>
                </div>
                <span className="hidden md:block text-xs text-slate-500 font-medium mt-0.5">خطوات بسيطة لحساب ومتابعة سجلك دون تشتت:</span>
              </div>
            </div>
            <div id="guideSteps" className={(guideOpen ? "grid" : "hidden") + " md:grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-3 mt-2.5 md:mt-3 text-xs"}>
              <div className="bg-white/80 p-2 md:p-2.5 rounded-xl border border-emerald-200/60 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-extrabold text-[11px] flex items-center justify-center shrink-0">1</span>
                <p className="text-slate-700"><strong>ملفك الشخصي:</strong> بياناتك محفوظة في البروفايل ويمكنك تعديلها من زر البروفايل بالأعلى.</p>
              </div>
              <div className="bg-white/80 p-2 md:p-2.5 rounded-xl border border-teal-200/60 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white font-extrabold text-[11px] flex items-center justify-center shrink-0">2</span>
                <p className="text-slate-700"><strong>أضف مقررات فصولك:</strong> ابحث بكود المادة أو اسمها (عربي أو إنجليزي)، وحدد التقدير المتوقع.</p>
              </div>
              <div className="bg-white/80 p-2 md:p-2.5 rounded-xl border border-blue-200/60 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-extrabold text-[11px] flex items-center justify-center shrink-0">3</span>
                <p className="text-slate-700"><strong>تابع معدلك وموقعك:</strong> راقب الـ CGPA الفوري وتجنب الإنذار عبر حزمة الأدوات الذكية.</p>
              </div>
            </div>
          </div>
          {/* ========================================== */}
          {/* SECTION 1: CALCULATOR & SEMESTERS (MAIN) */}
          {/* ========================================== */}
          {props.calculator}

          {/* ========================================== */}
          {/* SECTION 2: SMART ACADEMIC SUITE (4 TOOLS) */}
          {/* ========================================== */}
          <div id="suite-section" className="hidden space-y-6">
            <div className="bg-gradient-to-r from-emerald-800 to-slate-900 text-white rounded-2xl p-6 shadow-md">
              <h2 className="text-lg sm:text-xl font-black flex items-center gap-2">
                <i data-lucide="sparkles" className="w-6 h-6 text-amber-300" />
                <span>حزمة أدوات التخطيط والتحليل الأكاديمي الذكي (4 أدوات)</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-3xl leading-relaxed">
                هذه الأدوات مُصممة وفقاً لنصوص لائحة المعهد التكنولوجي العالي لمساعدتك على اتخاذ القرار الأكاديمي الصائب.
              </p>
            </div>
            {/* Tool 1: Target GPA Planner */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <i data-lucide="target" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">1. حاسبة المعدل المطلوب للفصل الحالي (Target GPA Planner)</h3>
                  <p className="text-xs text-slate-500">متى أستخدمها؟ عندما يكون لديك معدل تراكمي وتريد معرفة: كم يجب أن أحصل هذا الفصل أصل لمعدل مستهدف؟</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الساعات السابقة (H_old):</label>
                  <input type="number" id="t1_Hold" placeholder="مثال: 72" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المعدل التراكمي الحالي (Old CGPA):</label>
                  <input type="number" step="0.01" id="t1_OldGpa" data-gpa-limit min={0} max={4} placeholder="مثال: 2.20" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ساعات الفصل الحالي (H_new):</label>
                  <input type="number" id="t1_Hnew" placeholder="مثال: 18" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المعدل المطلوب بلوغه (Target CGPA):</label>
                  <input type="number" step="0.01" id="t1_TargetGpa" data-gpa-limit min={0} max={4} placeholder="مثال: 4.00" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <button id="t1Btn" className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow transition">حساب المعدل الفصلي المطلوب</button>
              <div id="t1_result" className="hidden mt-4 p-4 rounded-xl border text-sm font-medium" />
            </div>
            {/* Tool 2: Academic Probation Shield */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
                  <i data-lucide="shield-alert" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">2. درع الإنذار الأكاديمي وبقاء الطالب (Probation Shield)</h3>
                  <p className="text-xs text-slate-500">متى أستخدمها؟ إذا كان معدلك أقل من 2.00 وتريد معرفة الحد الأدنى من الدرجات للخروج من دائرة الخطر فوراً.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الساعات السابقة (H_old):</label>
                  <input type="number" id="t2_Hold" placeholder="مثال: 45" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المعدل التراكمي السابق (Old CGPA):</label>
                  <input type="number" step="0.01" id="t2_OldGpa" data-gpa-limit min={0} max={4} placeholder="مثال: 1.85" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">ساعات الفصل الحالي المسجلة (H_new):</label>
                  <input type="number" id="t2_Hnew" placeholder="مثال: 12" className="w-full text-sm font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <button id="t2Btn" className="mt-4 px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-lg shadow transition">فحص خط الأمان من الإنذار</button>
              <div id="t2_result" className="hidden mt-4 p-4 rounded-xl border text-sm font-medium" />
            </div>
            {/* Tool 3: Retake Simulator */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <i data-lucide="refresh-cw" className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">3. محاكي إعادة المواد والتحسين (Retake Simulator)</h3>
                  <p className="text-xs text-slate-500">متى أستخدمها؟ إذا كنت تعيد مادة بسبب الرسوب أو ترغب في تحسين تقديرك، لمعرفة أثرها الحقيقي على معدلك بعد تطبيق سقف اللائحة (مادة 20).</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الساعات السابقة / المعدل الحالي:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input type="number" id="t3_Hold" placeholder="ساعات: 90" className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                    <input type="number" step="0.01" id="t3_OldGpa" data-gpa-limit min={0} max={4} placeholder="معدل: 2.20" className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">سبب الإعادة وساعات المقرر:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select id="t3_Reason" className="w-full text-[11px] font-bold px-1.5 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800">
                      <option value="fail_1">رسوب (إعادة 1 - حد أقصى B+)</option>
                      <option value="fail_2">رسوب (إعادة 2 - حد أقصى C+)</option>
                      <option value="fail_3">رسوب (إعادة 3 فأكثر - حد أقصى D+)</option>
                      <option value="improve" selected>تحسين تقدير</option>
                    </select>
                    <select id="t3_CourseHours" className="w-full text-xs font-bold px-2 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800">
                      <option value={3} selected>3 ساعات</option>
                      <option value={2}>2 ساعة</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">التقدير القديم:</label>
                  <select id="t3_OldGrade" className="w-full text-xs font-bold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800">
                    <option value={4}>A+ (4.00)</option>
                    <option value="3.7">A (3.70)</option>
                    <option value="3.4">A- (3.40)</option>
                    <option value="3.2">B+ (3.20)</option>
                    <option value={3}>B (3.00)</option>
                    <option value="2.8">B- (2.80)</option>
                    <option value="2.6">C+ (2.60)</option>
                    <option value="2.4">C (2.40)</option>
                    <option value="2.2">C- (2.20)</option>
                    <option value={2}>D+ (2.00)</option>
                    <option value="1.5">D (1.50)</option>
                    <option value={1}>D- (1.00)</option>
                    <option value={0} selected>F (0.00)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">التقدير المتوقع الجديد:</label>
                  <select id="t3_NewGrade" className="w-full text-xs font-bold px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800">
                    <option value={4} selected>A+ (4.00)</option>
                    <option value="3.7">A (3.70)</option>
                    <option value="3.4">A- (3.40)</option>
                    <option value="3.2">B+ (3.20)</option>
                    <option value={3}>B (3.00)</option>
                    <option value="2.8">B- (2.80)</option>
                    <option value="2.6">C+ (2.60)</option>
                    <option value="2.4">C (2.40)</option>
                    <option value="2.2">C- (2.20)</option>
                    <option value={2}>D+ (2.00)</option>
                    <option value="1.5">D (1.50)</option>
                    <option value={1}>D- (1.00)</option>
                    <option value={0}>F (0.00)</option>
                  </select>
                </div>
              </div>
              <button id="t3Btn" className="mt-4 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow transition">محاكاة أثر الإعادة على المعدل الجديد</button>
              <div id="t3_result" className="hidden mt-4 p-4 rounded-xl border text-sm font-medium" />
            </div>
            {/* Tool 4: Best & Worst Case Planner */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                    <i data-lucide="compass" className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">4. حاسبة السيناريو الأفضل والأسوأ للفصل (Best &amp; Worst Case Planner)</h3>
                    <p className="text-xs text-slate-500">أدخل مقررات الفصل الحالي مع تحديد "التقدير الحلو" (المتفائل) و"التقدير الوحش" (المتعثر) لكل مادة.</p>
                  </div>
                </div>
                <button id="t4AddBtn" className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1">
                  <i data-lucide="plus" className="w-3.5 h-3.5" /><span>إضافة مادة للسيناريو</span>
                </button>
              </div>
              <div className="overflow-x-visible mb-4">
                <table className="semester-table w-full text-xs text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2.5 w-4/12">اسم أو كود المقرر (عربي / إنجليزي)</th>
                      <th className="p-2.5 w-2/12 text-center">الساعات</th>
                      <th className="p-2.5 w-2/12 text-center text-emerald-700">التقدير الحلو (المتفائل)</th>
                      <th className="p-2.5 w-2/12 text-center text-rose-700">التقدير الوحش (المتعثر)</th>
                      <th className="p-2.5 w-1/12 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody id="bestWorstCoursesTable" className="divide-y divide-slate-100" />
                </table>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">الساعات السابقة (H_old):</label>
                  <input type="number" id="t4_Hold" placeholder="مثال: 72" className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">المعدل التراكمي السابق (Old CGPA):</label>
                  <input type="number" step="0.01" id="t4_OldGpa" data-gpa-limit min={0} max={4} placeholder="مثال: 2.20" className="w-full text-xs font-semibold px-3 py-2 bg-slate-50 border rounded-lg" />
                </div>
                <div className="flex items-end">
                  <button id="t4Btn" className="w-full py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-extrabold rounded-lg shadow">حساب السيناريوهات</button>
                </div>
              </div>
              <div id="t4_result" className="hidden" />
            </div>
          </div>
          {/* ========================================== */}
          {/* SECTION 3: BYLAWS GUIDE (FULL COMPREHENSIVE) */}
          {/* ========================================== */}
          <div id="bylaws-section" className="hidden space-y-6">
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-500/20">
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg">
                  <i data-lucide="book-open" className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black">الدليل الشامل للائحة الأكاديمية (134 ساعة)</h2>
                  <p className="text-xs text-emerald-300 font-medium">قسم علوم الحاسب - المعهد التكنولوجي العالي بالعاشر من رمضان</p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-3">
                يحتوي هذا الدليل على أهم الأبواب والمواد والضوابط المنظمة للعملية التعليمية، التسجيل، التقييم، الإنذارات، والتخرج، بشكل استرشادي مبسط.
              </p>
            </div>
            {/* تنبيه هام: القيم غير مؤكدة رسمياً */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3">
              <i data-lucide="alert-triangle" className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed text-amber-900">
                <p className="font-black mb-1">تنبيه مهم: راجع اللائحة الرسمية قبل الاعتماد على النتائج</p>
                <p>هذا الدليل ملخص استرشادي مبسط للائحة الرسمية لقسم علوم الحاسب (134 ساعة)، وسلم التقديرات وسقوف الإعادة في الحاسبات مطابقان للائحة. وللقرارات الأكاديمية المهمة (تسجيل، إعادة، تخرج) ارجع إلى اللائحة الرسمية أو شؤون الطلاب بالمعهد.</p>
              </div>
            </div>
            {/* Grid of Bylaw Chapters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Chapter 1 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">1</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الأول: الدرجة العلمية ونظام الفصول (المواد 1 - 3)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (1) - الدرجة الممنوحة:</strong> يمنح المعهد درجة البكالوريوس في علوم الحاسب بنظام الساعات المعتمدة بعد استيفاء 134 ساعة معتمدة بنجاح.</li>
                  <li><strong>المادة (2) - لغة التدريس:</strong> اللغة الإنجليزية هي لغة التدريس لجميع المقررات التخصصية والرياضيات والعلوم الأساسية، ويجوز تدريس بعض المقررات الإنسانية باللغة العربية.</li>
                  <li><strong>المادة (3) - الفصول الدراسية:</strong> تتكون السنة الأكاديمية من فصلين رئيسيين إجباريين (فصل الخريف وفصل الربيع) مدة كل منهما 15 أسبوعاً دراسياً، بالإضافة إلى فصل صيفي مكثف مدته 7-8 أسابيع.</li>
                </ul>
              </div>
              {/* Chapter 2 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">2</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الثاني: القبول والإرشاد والتسجيل (المواد 4 - 6)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (4) - القبول والمعادلات:</strong> يقبل الطلاب وفق شروط وزارة التعليم العالي، ويجوز للجنة المعادلات اعتماد مقررات درسها الطالب في معهد أو كلية مناظرة بحد أقصى للتحويل وفق الضوابط.</li>
                  <li><strong>المادة (5) - الإرشاد الأكاديمي:</strong> يخصص لكل طالب مرشد أكاديمي من أعضاء هيئة التدريس لمعاونته في اختيار المقررات، متابعة معدله الفصلي والتراكمي، واعتماد استمارة التسجيل.</li>
                  <li><strong>المادة (6) - القيد الإلكتروني:</strong> يتم تسجيل المقررات إلكترونياً قبل بداية كل فصل دراسي في المواعيد المحددة بالتقويم الأكاديمي للمعهد.</li>
                </ul>
              </div>
              {/* Chapter 3 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">3</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الثالث: الحذف والإضافة والانسحاب (المواد 7 - 9)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (7) - الحذف والإضافة:</strong> يحق للطالب تعديل تسجيله بحذف أو إضافة مقررات خلال الأسبوعين الأولين من الفصل الاعتيادي (أو الأسبوع الأول بالصيفي) دون أن يثبت المقرر المحذوف في سجله.</li>
                  <li><strong>المادة (8) - الانسحاب بتقدير (W):</strong> يجوز للطالب الانسحاب من مقرر دراسي حتى نهاية الأسبوع العاشر من الفصل الرئيسي ويسجل له تقدير (W - Withdrawn)، ولا تدخل ساعاته في حساب المعدل التراكمي.</li>
                  <li><strong>المادة (9) - وقف القيد والانقطاع:</strong> يجوز وقف قيد الطالب لعذر قهري يقبله مجلس إدارة المعهد لمدة لا تتجاوز 4 فصول دراسية طوال فترة الدراسة.</li>
                </ul>
              </div>
              {/* Chapter 4 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">4</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الرابع: العبء وساعات التسجيل (المادتان 13 و 14)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (13) - الحد الأدنى:</strong> الحد الأدنى للتسجيل في الفصل الاعتيادي هو 9 ساعات معتمدة، ولا يجوز التسجيل بأقل من ذلك إلا في فصل التخرج.</li>
                  <li><strong>المادة (14) - الساعات المتاحة للتسجيل وفق المعدل التراكمي (CGPA):</strong>
                    <ul className="list-disc list-inside space-y-1 mt-1 text-slate-700 pr-2">
                      <li>CGPA ≥ 3.00: يسمح بتسجيل حتى 21 ساعة معتمدة.</li>
                      <li>2.00 ≤ CGPA &lt; 3.00: يسمح بتسجيل حتى 18 ساعة معتمدة (العبء الطبيعي).</li>
                      <li>1.00 ≤ CGPA &lt; 2.00: عبء مخفض بـ 15 ساعة معتمدة.</li>
                      <li>CGPA &lt; 1.00: يحدد التسجيل بـ 12 ساعة معتمدة.</li>
                    </ul>
                  </li>
                  <li><strong>الفصل الصيفي:</strong> المادة 14: يسجل الطالب حتى 9 ساعات معتمدة إذا كان معدله التراكمي 3.00 فأكثر، وحتى 6 ساعات إذا كان أقل من 3.00. وفي أول فصل للطالب المستجد (بلا معدل تراكمي) يسمح بحتى 21 ساعة.</li>
                </ul>
              </div>
              {/* Chapter 5 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">5</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الخامس: نظام التقويم والحرمان (المادتان 10 و 11)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (10) - توزيع درجات المقرر:</strong> توزع درجة كل مقرر بنسبة (40% إلى 50%) لأعمال الفصل والامتحانات الدورية والاختبارات العملية والشفوية، ونسبة (50% إلى 60%) للامتحان التحريري النهائي.</li>
                  <li><strong>المادة (11) - نسبة الحرمان والحضور:</strong> يشترط لحضور الامتحان النهائي ألا تقل نسبة حضور الطالب عن 75% من المحاضرات والدروس العملية، وإذا تجاوزت نسبة الغياب 25% دون عذر مقبول يحرم الطالب من دخول الامتحان النهائي ويعطى تقدير محروم (FW) ويحتسب راسباً بنقاط 0.00.</li>
                </ul>
              </div>
              {/* Chapter 6 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">6</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب السادس: إعادة المقررات والتحسين (المادة 20)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (20-أ) - سقف درجات الرسوب (F):</strong> في حال إعادة المقرر بسبب الرسوب:
                    <ul className="list-disc list-inside space-y-1 mt-1 text-slate-700 pr-2">
                      <li>في الإعادة الأولى: الحد الأقصى لاحتساب التقدير في المعدل هو (B+ أي 3.20).</li>
                      <li>في الإعادة الثانية: الحد الأقصى لاحتساب التقدير في المعدل هو (C+ أي 2.60).</li>
                      <li>في الإعادة الثالثة فأكثر: الحد الأقصى لاحتساب التقدير هو (D+ أي 2.00).</li>
                    </ul>
                  </li>
                  <li><strong>المادة (20-ب) - إعادة المقررات لغرض التحسين:</strong> يجوز للطالب إعادة أي مقرر نجح فيه بتقدير منخفض لرفع معدله التراكمي، ويمنح الطالب التقدير الذي حصل عليه في آخر إعادة كما هي، وتستبدل نقاط التقدير القديم بالنقاط الجديدة في حساب المعدل التراكمي العام.</li>
                </ul>
              </div>
              {/* Chapter 7 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">7</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب السابع: الإنذار الأكاديمي والفصل (المادة 21)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (21-أ) - توجيه الإنذار:</strong> يوجه للطالب إنذار أكاديمي أول إذا انخفض معدله التراكمي (CGPA) عن 2.00 في نهاية أي فصل دراسي رئيسي، ويوضع تحت الملاحظة الأكاديمية.</li>
                  <li><strong>المادة (21-ب) - حالات الفصل الأكاديمي:</strong> يفصل الطالب نهائياً من المعهد إذا حصل على:
                    <ul className="list-disc list-inside space-y-1 mt-1 text-rose-700 font-semibold pr-2">
                      <li>أربعة (4) إنذارات أكاديمية متتالية.</li>
                      <li>أو ستة (6) إنذارات أكاديمية متفرقة طوال دراسته.</li>
                    </ul>
                  </li>
                  <li><strong>المادة (21-ج) - الفصل الاستثنائي:</strong> يجوز لمجلس إدارة المعهد منح الطالب فصلاً دراسياً استثنائياً أخيراً إذا كان متوقعاً تخرجه فيه أو حقق تحسناً ملموساً يتيح له رفع معدله فوق 2.00.</li>
                </ul>
              </div>
              {/* Chapter 8 */}
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-emerald-300 transition">
                <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">8</span>
                  <h3 className="text-sm font-extrabold text-slate-900">الباب الثامن: التدريب الصيفي والمشروع (المادتان 22 و 23)</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                  <li><strong>المادة (22) - التدريب الصيفي الميداني:</strong> يشترط لتخرج الطالب اجتياز فترتي تدريب صيفي (تدريب 1 وتدريب 2):
                    <ul className="list-disc list-inside space-y-1 mt-1 text-slate-700 pr-2">
                      <li>مدة كل تدريب 120 ساعة تدريبية وتطبيقية فعلية داخل المعهد أو في الشركات والمؤسسات المتخصصة.</li>
                      <li>يحتسب التدريب بـ (0 وحدات - Zero Units) بنظام النجاح والرسوب (Pass/Fail) ولا تدخل نقاطهما في حساب المعدل، لكنهما شرط إجباري للتخرج.</li>
                      <li>يشترط للتسجيل في التدريب إتمام 30 ساعة معتمدة بنجاح على الأقل (المادة 22).</li>
                    </ul>
                  </li>
                  <li><strong>المادة (23) - مشروع التخرج:</strong> يتكون مشروع التخرج من جزأين متتاليين (CS 498 و CS 499) بإجمالي 6 ساعات معتمدة (3+3)، ويشترط للتسجيل فيه إنجاز 70% على الأقل من ساعات التخرج (أي إنهاء 94 ساعة معتمدة فأكثر بنجاح).</li>
                </ul>
              </div>
            </div>
            {/* Chapter 9 & Graduation Requirements */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
              <div className="flex items-center gap-2.5 mb-3 pb-2 border-b border-slate-100">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs flex items-center justify-center">9</span>
                <h3 className="text-sm font-extrabold text-slate-900">الباب التاسع: متطلبات التخرج ومرتبة الشرف (المواد 24 - 28)</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-emerald-800 mb-2">المادة (24) - متطلبات التخرج:</h4>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600">
                    <li>اجتياز 134 ساعة معتمدة بنجاح وفق الخطة الدراسية.</li>
                    <li>الحصول على معدل تراكمي عام (CGPA) لا يقل عن 2.00 (مقبول).</li>
                    <li>اجتياز التدريب الصيفي الميداني (1) و (2) ومشروع التخرج.</li>
                  </ol>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-emerald-800 mb-2">توزيع الـ 134 ساعة (الخطة الدراسية):</h4>
                  <ul className="space-y-1 text-xs text-slate-600">
                    <li>• المقررات الإجبارية: 110 ساعة معتمدة.</li>
                    <li>• المقررات الاختيارية: 24 ساعة معتمدة (يختار الطالب 24 ساعة).</li>
                  </ul>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-bold text-emerald-800 mb-2">المادة (28) - مرتبة الشرف:</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    تمنح مرتبة الشرف للطالب الحاصل على معدل تخرج لا يقل عن 3.00 (جيد جداً فأعلى)، بشرط: ألا يكون قد رسب في أي مقرر دراسي طوال دراسته، وأن يكون قد أتم التخرج في المدة الطبيعية.
                  </p>
                </div>
              </div>
            </div>
          </div>
          {/* ========================================== */}
          {/* SECTION 4: COURSES PREREQUISITES TREE (شجرة المواد) */}
          {/* ========================================== */}
          <div id="tree-section" className="hidden space-y-6">
            <div className="bg-gradient-to-r from-teal-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-teal-500/20">
              <div className="flex items-center gap-3.5 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-teal-500 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg">
                  <i data-lucide="git-merge" className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-black">شجرة المواد ومتطلباتها الأكاديمية (Prerequisites Tree)</h2>
                  <p className="text-xs text-teal-300 font-medium">استعرض المادة لمعرفة "المتطلب السابق" لها و"ماذا تفتح" بعد نجاحك فيها</p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mt-3">
                هذه الشجرة تبين لك بوضوح المسار الأكاديمي لمقررات علوم الحاسب (134 ساعة)، بحيث تعرف أي المواد تسبق الأخرى وأي المقررات المتقدمة تفتحها باجتيازك لمقرر معين.
              </p>
            </div>
            {/* View Switcher & Live Status Legend */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button id="btn-tree-graph" className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1.5 bg-teal-600 text-white shadow-md shadow-teal-600/20">
                  <i data-lucide="git-fork" className="w-4 h-4" />
                  <span>خريطة المسار الأكاديمي المرئية (Visual Flow)</span>
                </button>
                <button id="btn-tree-cards" className="flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200">
                  <i data-lucide="layout-grid" className="w-4 h-4" />
                  <span>بطاقات المقررات (Cards)</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> تم اجتيازها بنجاح</span>
                <span className="flex items-center gap-1.5 text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> جاهزة للتسجيل الآن</span>
                <span className="flex items-center gap-1.5 text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200"><span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> مغلقة تتطلب متطلب</span>
              </div>
            </div>
            {/* Search Filter Bar */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-96">
                <i data-lucide="search" className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                <input type="text" id="treeSearchInput" placeholder="ابحث باسم المادة أو الكود (مثال: CS 101 أو هياكل البيانات)..." className="w-full text-xs font-semibold pr-10 pl-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none" />
              </div>
              <div className="text-xs font-bold text-slate-500">
                إجمالي المواد في اللائحة: <span id="totalTreeCount" className="text-teal-700 font-black">0</span> مقرر
              </div>
            </div>
            {/* 1. Visual Flow Graph View */}
            <div id="coursesVisualGraphContainer" className="space-y-6" />
            {/* 2. Tree Cards Grid View */}
            <div id="coursesTreeGrid" className="hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" />
          </div>
        </main>
        {/* History State Dock (Undo / Redo) */}
        <div className="history-dock no-print" title="سجل التراجع والاستعادة">
          <button id="globalUndoBtn" type="button" className="history-btn opacity-50 cursor-not-allowed" title="تراجع خطوة للخلف (Ctrl+Z)" disabled>
            <i data-lucide="undo-2" className="w-3.5 h-3.5" />
            <span>تراجع</span>
          </button>
          <button id="globalRedoBtn" type="button" className="history-btn opacity-50 cursor-not-allowed" title="إعادة خطوة للأمام (Ctrl+Y)" disabled>
            <i data-lucide="redo-2" className="w-3.5 h-3.5" />
            <span>إعادة</span>
          </button>
        </div>
        {/* ============================================================== */}
        {/* MODULAR JAVASCRIPT & ENGINES */}
        {/* ============================================================== */}
      </div>
    );
}
