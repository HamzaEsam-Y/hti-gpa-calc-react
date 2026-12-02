// سلم التقديرات ونقاط الجودة المعتمد (اللائحة الرسمية - المادة 12)
export const GRADE_POINTS = {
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
export const RETAKE_CAPS = {
  fail_1: { grade: "B+", points: GRADE_POINTS["B+"] },  // إعادة لأول مرة: حد أقصى B+
  fail_2: { grade: "C+", points: GRADE_POINTS["C+"] },  // إعادة لثاني مرة: حد أقصى C+
  fail_3: { grade: "D+", points: GRADE_POINTS["D+"] }   // إعادة لثالث مرة فأكثر: حد أقصى D+
};

// أسماء التقديرات الكاملة بالعربي
export const GRADE_FULL_NAMES = {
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
export function retakeCapForFails(prevFails) {
  return RETAKE_CAPS[prevFails >= 3 ? "fail_3" : (prevFails === 2 ? "fail_2" : "fail_1")];
}

export const ALL_BATCHES = ["الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة", "الفرقة الرابعة"];
export const SEMESTER_CONFIGS = [
  { id: "term_1", name: "الفصل الدراسي الأول", icon: "book-open" },
  { id: "term_2", name: "الفصل الدراسي الثاني", icon: "award" },
  { id: "summer_term", name: "الفصل الصيفي (Summer)", icon: "sun" }
];
export const emptyYears = () => ({
  "الفرقة الأولى": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الثانية": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الثالثة": { term_1: [], term_2: [], summer_term: [] },
  "الفرقة الرابعة": { term_1: [], term_2: [], summer_term: [] }
});
