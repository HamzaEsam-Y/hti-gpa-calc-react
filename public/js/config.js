/**
 * config.js - Global Constants & Firebase Setup
 * GPA Portal - Computer Science Credit Hours System
 */

const firebaseConfig = {
  apiKey: "AIzaSyDpd3JM18bcwWYfyduVR5zTDT4xTxR_A-Q",
  authDomain: "gpaa-c66e0.firebaseapp.com",
  projectId: "gpaa-c66e0",
  storageBucket: "gpaa-c66e0.firebasestorage.app",
  messagingSenderId: "337071312380",
  appId: "1:337071312380:web:afce41e0475fa4cac03679",
  measurementId: "G-Q67B8L9HW6"
};

let currentUser = null;
let isFirebaseReady = false;
let db = null;
let auth = null;

// سلم التقديرات ونقاط الجودة المعتمد (اللائحة الرسمية - المادة 12)
const GRADE_POINTS = {
  "A+": 4.00,
  "A": 3.70,
  "A-": 3.40,
  "B+": 3.20,
  "B": 3.00,
  "B-": 2.80,
  "C+": 2.60,
  "C": 2.40,
  "C-": 2.20,
  "D+": 2.00,
  "D": 1.50,
  "D-": 1.00,
  "F": 0.00
};

// سقوف التقدير عند إعادة المقرر (مادة 20) — مشتقة تلقائياً من نفس سلم GRADE_POINTS أعلاه
// حتى لا تختلف قيم السقف عن نقاط التقديرات المستخدمة في كل الحاسبات
const RETAKE_CAPS = {
  fail_1: { grade: "B+", points: GRADE_POINTS["B+"] },  // إعادة لأول مرة: حد أقصى B+
  fail_2: { grade: "C+", points: GRADE_POINTS["C+"] },  // إعادة لثاني مرة: حد أقصى C+
  fail_3: { grade: "D+", points: GRADE_POINTS["D+"] }   // إعادة لثالث مرة فأكثر: حد أقصى D+
};

// أسماء التقديرات الكاملة بالعربي
const GRADE_FULL_NAMES = {
  "A+": "امتياز مرتفع (A+)",
  "A": "امتياز (A)",
  "A-": "امتياز منخفض (A-)",
  "B+": "جيد جداً مرتفع (B+)",
  "B": "جيد جداً (B)",
  "B-": "جيد جداً منخفض (B-)",
  "C+": "جيد مرتفع (C+)",
  "C": "جيد (C)",
  "C-": "جيد منخفض (C-)",
  "D+": "مقبول مرتفع (D+)",
  "D": "مقبول (D)",
  "D-": "مقبول منخفض (D-)",
  "F": "راسب (F)"
};

// مادة (20): اختيار سقف الإعادة حسب عدد مرات الرسوب السابقة — نقطة واحدة للحاسبة والسجل معاً
function retakeCapForFails(prevFails) {
  return RETAKE_CAPS[prevFails >= 3 ? "fail_3" : (prevFails === 2 ? "fail_2" : "fail_1")];
}

const ALL_BATCHES = ["الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة", "الفرقة الرابعة"];

const SEMESTER_CONFIGS = [
  { id: "term_1", name: "الفصل الدراسي الأول", icon: "book-open" },
  { id: "term_2", name: "الفصل الدراسي الثاني", icon: "award" },
  { id: "summer_term", name: "الفصل الصيفي (Summer)", icon: "sun" }
];

// الحالة العامة للتطبيق
let currentViewYear = "الفرقة الأولى";
let activeSelectedSemester = "term_1";
let hasConfiguredPastCourses = false;
let priorWarnAnswered = false; // هل أجاب الطالب فعلياً على سؤال الإنذارات الأكاديمية السابقة؟
let summerTrainingState = { train1: false, train2: false };
let lastDeletedCourse = null;
let deletedCourseHistory = [];

// هيكل المقررات المخزنة لكافة السنوات
let allYearsCourses = {
  "الفرقة الأولى": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الثانية": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الثالثة": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الرابعة": { term_1: [], term_2: [], summer_term: [] }
};

// ==============================================================
// تصحيحات تُطبَّق بعد تحميل كل السكربتات (إعادة تعريف دوال واجهة)
// ==============================================================
window.addEventListener("DOMContentLoaded", () => {

  // 1) إعادة ضبط المصنع: تتضمن الآن مسح الاسم والرقم الأكاديمي المحفوظين، مع حفظ الحالة المصفّرة
  window.resetAllDataFactoryPrompt = function () {
    const confirm1 = confirm("⚠️ تحذير: إعادة ضبط المصنع للسجل الأكاديمي\n\nهل أنت متأكد من رغبتك في حذف وإعادة ضبط جميع البيانات والمقررات المسجلة عبر كافة الفرق والفصول الدراسية؟");
    if (!confirm1) return;

    const confirm2 = confirm("تأكيد نهائي: سيتم تفريغ كافة البيانات والبدء من الصفر تماماً (بما فيها الاسم والرقم الأكاديمي المحفوظان). هل تريد المتابعة بالتأكيد؟");
    if (!confirm2) return;

    // 1. مسح البيانات المحفوظة محلياً
    localStorage.removeItem("hti_gpa_state_v2");

    hasConfiguredPastCourses = false;
    priorWarnAnswered = false;

    // 2. تصفير الذاكرة الداخلية
    allYearsCourses = {
      "الفرقة الأولى": { term_1: [], term_2: [], summer_term: [] },
      "الفرقة الثانية": { term_1: [], term_2: [], summer_term: [] },
      "الفرقة الثالثة": { term_1: [], term_2: [], summer_term: [] },
      "الفرقة الرابعة": { term_1: [], term_2: [], summer_term: [] }
    };
    summerTrainingState = { train1: false, train2: false };
    deletedCourseHistory = [];
    currentViewYear = "الفرقة الأولى";

    // 3. إعادة تعيين الحقول وعناصر التحكم
    document.getElementById("displayStudentBatch").innerText = "الفرقة الأولى";
    document.getElementById("modalStudentBatch").value = "الفرقة الأولى";

    // مسح بيانات هوية الطالب المحفوظة (الاسم + الرقم الأكاديمي)
    document.getElementById("displayStudentName").innerText = "";
    document.getElementById("displayStudentCode").innerText = "";
    const mName = document.getElementById("modalStudentName");
    const mCode = document.getElementById("modalStudentCode");
    if (mName) mName.value = "";
    if (mCode) mCode.value = "";

    // مسح العام الجامعي أيضاً ليعود الملف إلى حالة الطالب الجديد تماماً
    const yDisp = document.getElementById("displayAcademicYear");
    if (yDisp) yDisp.innerText = "";
    const mYear = document.getElementById("modalAcademicYear");
    if (mYear) mYear.value = "";

    const pHours = document.getElementById("prevHoursInput");
    const pGpa = document.getElementById("prevGpaInput");
    if (pHours) pHours.value = "";
    if (pGpa) pGpa.value = "";
    window.prevAttemptedHours = 0;
    window.prevAttemptedFor = 0;

    const radioNo = document.getElementById("priorWarnRadioNo");
    const radioYes = document.getElementById("priorWarnRadioYes");
    if (radioNo) radioNo.checked = true;
    if (radioYes) radioYes.checked = false;
    const modalRadioNo = document.getElementById("modalPriorWarnNo");
    const modalRadioYes = document.getElementById("modalPriorWarnYes");
    if (modalRadioNo) modalRadioNo.checked = true;
    if (modalRadioYes) modalRadioYes.checked = false;
    const warnWrap = document.getElementById("priorWarnSelectWrapper");
    if (warnWrap) warnWrap.classList.add("hidden");
    const modalWarnWrap = document.getElementById("modalPriorWarnCountWrapper");
    if (modalWarnWrap) modalWarnWrap.classList.add("hidden");

    const cb1 = document.getElementById("checkSummerTrain1");
    const cb2 = document.getElementById("checkSummerTrain2");
    if (cb1) cb1.checked = false;
    if (cb2) cb2.checked = false;

    // 4. تحديث الواجهة وبناء الفصل الأول للمستجدين
    handleBatchChange(false);
    loadYearCoursesToTable("الفرقة الأولى");

    if (document.getElementById("profile-modal") && !document.getElementById("profile-modal").classList.contains("hidden")) {
      closeProfileModal();
    }

    // 5. حفظ الحالة المصفّرة (محلياً وسحابياً) حتى لا تُسترجع البيانات القديمة عند إعادة تسجيل الدخول
    autoSaveAll();

    showToast("تمت إعادة ضبط السجل والمصنع بنجاح! 🔄");
  };

  // 2) التدريب الصيفي: منع التفعيل عند عدم الأهلية مع توضيح السبب (المادة 22)
  window.toggleSummerTraining = function (trainNum, isChecked) {
    const totalEarned = parseInt(document.getElementById("gradEarnedHours")?.innerText) || 0;
    const box = document.getElementById(`checkSummerTrain${trainNum}`);
    if (isChecked && totalEarned < 30) {
      if (box) box.checked = false;
      summerTrainingState[`train${trainNum}`] = false;
      showToast(`⚠️ لا يمكن تسجيل التدريب الصيفي ${trainNum}: تشترط اللائحة (المادة 22) إنهاء 30 ساعة معتمدة أولاً، وأنت أنجزت ${totalEarned} ساعة فقط.`, true);
      recalculateAll();
      autoSaveAll();
      return;
    }
    if (trainNum === 2 && isChecked && !summerTrainingState.train1) {
      if (box) box.checked = false;
      summerTrainingState.train2 = false;
      showToast("⚠️ لا يمكن تسجيل التدريب الصيفي الثاني قبل إتمام التدريب الصيفي الأول (المادة 22).", true);
      recalculateAll();
      autoSaveAll();
      return;
    }
    summerTrainingState[`train${trainNum}`] = isChecked;
    recalculateAll();
    autoSaveAll();
  };
});
