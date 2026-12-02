/**
 * calculator.js - GPA Engine & Academic Regulations Compliance
 * Handles SGPA, CGPA, Academic Warnings (Article 21), Retake/Replacement,
 * Credit Limits & Summer Training Eligibility.
 */

// تقريب المعدل قبل أي مقارنة بحد (يمنع خطأ الفاصلة العائمة مثل 1.9999999999999998 بدل 2.00)
function _cgpaRound(v) {
  return Math.round(v * 1e9) / 1e9;
}

// حساب الحد الأقصى المسموح به للتسجيل بناءً على المعدل التراكمي والفصل وحالة التخرج
// cgpa والساعات المحاولة هنا هي ما قبل الفصل فقط (بدون درجات الفصل الحالي)
function getMaxAllowedSemesterCredits(cgpa, semId, totalCompletedHours = 0) {
  cgpa = _cgpaRound(cgpa);
  // المادة (14) من اللائحة الرسمية
  if (semId === "summer_term") {
    if (cgpa >= 3.00) return { max: 9, reason: "فصل صيفي (المادة 14): حد أقصى 9 ساعات لمعدل 3.00 فأكثر" };
    return { max: 6, reason: "فصل صيفي (المادة 14): حد أقصى 6 ساعات لمعدل أقل من 3.00" };
  }
  if (totalCompletedHours <= 0) {
    return { max: 21, reason: "أول فصل للطالب (بلا معدل تراكمي): حد أقصى 21 ساعة (المادة 14)" };
  }
  if (cgpa >= 3.00) return { max: 21, reason: "المعدل 3.00 فأكثر: حد أقصى 21 ساعة معتمدة (المادة 14)" };
  if (cgpa >= 2.00) return { max: 18, reason: "المعدل من 2.00 إلى أقل من 3.00: حد أقصى 18 ساعة معتمدة (المادة 14)" };
  if (cgpa >= 1.00) return { max: 15, reason: "⚠️ المعدل من 1.00 إلى أقل من 2.00: حد أقصى 15 ساعة معتمدة (المادة 14)" };
  return { max: 12, reason: "⚠️ المعدل أقل من 1.00: حد أقصى 12 ساعة معتمدة (المادة 14)" };
}

// فحص أهلية التدريب الصيفي وفق الساعات المجتازة
function checkSummerTrainingEligibility(totalEarnedHours, isTrain1Completed) {
  return {
    train1: {
      eligible: totalEarnedHours >= 30,
      requiredHours: 30,
      diff: Math.max(0, 30 - totalEarnedHours),
      message: totalEarnedHours >= 30 
        ? "مؤهل للتسجيل في التدريب الصيفي (1) ✓ (أتممت 30 ساعة فأكثر)" 
        : `غير مؤهل للتدريب الصيفي (1): يلزم إتمام 30 ساعة معتمدة (متبقي ${30 - totalEarnedHours} س)`
    },
    train2: {
      eligible: totalEarnedHours >= 30 && isTrain1Completed,
      requiredHours: 30,
      diff: Math.max(0, 30 - totalEarnedHours),
      message: (totalEarnedHours >= 30 && isTrain1Completed)
        ? "مؤهل للتسجيل في التدريب الصيفي (2) ✓ (أتممت 30 ساعة وأنهيت تدريب 1)"
        : !isTrain1Completed
          ? "غير مؤهل للتدريب الصيفي (2): يجب إنهاء التدريب الصيفي (1) أولاً"
          : `غير مؤهل للتدريب الصيفي (2): يلزم إتمام 30 ساعة معتمدة (متبقي ${30 - totalEarnedHours} س)`
    }
  };
}

// محرك حساب التكرار والتحسين اللائحي (Retake & Replacement Engine)
// اللائحة: إذا كرر الطالب مقرراً دراسياً، يُحسب له التقدير الجديد وتلغى نقاط وساعات المحاولة القديمة من المعدل التراكمي
function resolveRetakeCourses(allCoursesChronological) {
  // allCoursesChronological: قائمة مرتبة زمنياً بكل المواد المسجلة عبر الفصول
  const seenCodes = new Map();
  const resolvedList = [];

  // نمر من الأحدث إلى الأقدم لتحديد آخر محاولة
  for (let i = allCoursesChronological.length - 1; i >= 0; i--) {
    const item = allCoursesChronological[i];
    const code = extractCourseCode(item.searchVal);

    if (code && !seenCodes.has(code)) {
      // هذه أحدث محاولة للمقرر
      seenCodes.set(code, {
        latestGrade: item.grade,
        latestIndex: i
      });
      resolvedList.unshift({
        ...item,
        isSuperseded: false, // المحاولة الفعالة
        code: code
      });
    } else if (code && seenCodes.has(code)) {
      // هذه محاولة قديمة سابقة لمقرر تمت إعادته
      resolvedList.unshift({
        ...item,
        isSuperseded: true, // محاولة ملغاة من التراكمي
        code: code,
        supersededByGrade: seenCodes.get(code).latestGrade
      });
    } else {
      resolvedList.unshift({
        ...item,
        isSuperseded: false,
        code: ""
      });
    }
  }

  return resolvedList;
}

// دالة فحص المتطلب السابق للمقرر
function checkCoursePrerequisite(courseCode, currentBatch, currentSemId) {
  if (!courseCode) return { status: "valid", text: "" };
  const catalogItem = COURSE_CATALOG.find(c => c.code.toUpperCase() === courseCode.toUpperCase());
  if (!catalogItem || !catalogItem.prereq || catalogItem.prereq === "-" || catalogItem.prereq === "To be determined") {
    return { status: "valid", text: "" };
  }

  const reqCode = catalogItem.prereq.trim();
  const currentBatchIdx = ALL_BATCHES.indexOf(currentBatch);
  const currentSemIdx = SEMESTER_CONFIGS.findIndex(s => s.id === currentSemId);

  // جمع كافة المقررات المجتازة بنجاح في فصول سابقة
  let passedPrereq = false;

  for (let b = 0; b < ALL_BATCHES.length; b++) {
    const bName = ALL_BATCHES[b];
    const yearData = (bName === currentViewYear) ? getCurrentTableCourses() : (allYearsCourses[bName] || {});

    for (let s = 0; s < SEMESTER_CONFIGS.length; s++) {
      const sId = SEMESTER_CONFIGS[s].id;
      // لا نحتسب فصولاً مستقبلية أو نفس الفصل الحالي
      if (b > currentBatchIdx) continue;
      if (b === currentBatchIdx && s >= currentSemIdx) continue;

      const list = yearData[sId] || [];
      list.forEach(c => {
        const cCode = extractCourseCode(c.searchVal);
        if (cCode.toUpperCase() === reqCode.toUpperCase() && c.grade !== "F" && c.grade !== "W") {
          passedPrereq = true;
        }
      });
    }
  }

  if (passedPrereq) {
    return { status: "valid", text: `المتطلب السابق (${reqCode}) مجتاز بنجاح ✓` };
  } else {
    return {
      status: "warning",
      text: `⚠️ تنبيه لائحي: يتطلب اجتياز المقرر السابق (${reqCode}) قبل التسجيل.`
    };
  }
}

// Alert for a repeated course without the retake tick (js/retake-hint.js)
// retake-hint.js loaded by src/loadLegacy.js after main.js

// Validated backup restore with undo (js/restore-validate.js)
// restore-validate.js loaded by src/loadLegacy.js after main.js
// Safe custom course names (js/safe-names.js), loaded synchronously before main.js
// safe-names.js is loaded by the React shell loader (src/loadLegacy.js) right after calculator.js

// Cleaner transcript PDF export (js/pdf-export.js)
(function(){var s=document.createElement("script");s.src="js/pdf-export.js";document.head.appendChild(s);})();

// Arabic count agreement for hours: "9 ساعة" -> "9 ساعات" (js/arabic-hours.js)
// arabic-hours.js loaded by src/loadLegacy.js after main.js

// Catalog credits locked in the best/worst tool (js/bestworst-credits.js)
// bestworst-credits.js loaded by src/loadLegacy.js after main.js
