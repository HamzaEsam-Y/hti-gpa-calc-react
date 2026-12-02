/**
 * undo.js - Full History State Manager (Undo / Redo System)
 * Stores snapshots of tables and year states to allow restoring
 * after accidental deletions, clear semester, or grade modifications.
 *
 * Model: the undo stack holds the sequence of states AFTER each change
 * (plus an initial baseline captured when data loads). Undo pops the
 * current state onto the redo stack and re-applies the previous one, so
 * Undo/Redo always restore the exact state with no data loss.
 */

class HistoryManager {
  constructor(maxHistory = 30) {
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = maxHistory;
    this.isApplyingSnapshot = false;
  }

  // التقاط الحالة الحالية كاملة (جداول كل السنوات + الفرقة + الساعات والمعدل السابق)
  _capture(description) {
    // حفظ الجدول المعروض حالياً في ذاكرة السنة أولاً حتى تكون اللقطة محدثة
    if (typeof saveCurrentTableToState === "function") {
      saveCurrentTableToState();
    }

    const snapshot = {
      description: description,
      timestamp: Date.now(),
      currentViewYear: typeof currentViewYear !== "undefined" ? currentViewYear : "الفرقة الأولى",
      currentBatch: document.getElementById("displayStudentBatch")?.innerText || "الفرقة الأولى",
      allYearsCourses: JSON.parse(JSON.stringify(allYearsCourses)),
      prevHours: document.getElementById("prevHoursInput")?.value || "0",
      prevGpa: document.getElementById("prevGpaInput")?.value || "0",
      prevAttemptedHours: window.prevAttemptedHours || 0,
      prevAttemptedFor: window.prevAttemptedFor || 0,
      extra: this._captureExtra()
    };

    // بصمة الحالة لمنع تكرار اللقطات المتطابقة.
    // تُختصر المقررات إلى الحقول المؤثرة فقط (الظاهرة للطالب أو الداخلة في
    // الحساب) حتى لا تُسجَّل خطوة فارغة عند تغيّر حقل داخلي غير مرئي، مثل
    // تأكيد تقدير مقرر فارغ لم يُختَر بعد (لا يغيّر شيئاً على الشاشة).
    const keyCourses = {};
    Object.keys(snapshot.allYearsCourses).forEach((y) => {
      keyCourses[y] = {};
      Object.keys(snapshot.allYearsCourses[y]).forEach((s) => {
        keyCourses[y][s] = (snapshot.allYearsCourses[y][s] || []).map((c) => [
          c.searchVal || "",
          c.credits,
          c.grade,
          !!c.isRetake,
          c.searchVal ? !!c.gradeConfirmed : null
        ]);
      });
    });
    snapshot._key = JSON.stringify({
      y: snapshot.currentViewYear,
      b: snapshot.currentBatch,
      c: keyCourses,
      h: snapshot.prevHours,
      g: snapshot.prevGpa,
      pa: snapshot.prevAttemptedHours,
      st: snapshot.extra && snapshot.extra.summer ? [!!snapshot.extra.summer.train1, !!snapshot.extra.summer.train2] : null
    });
    return snapshot;
  }

  // بيانات إضافية تصفّرها إعادة الضبط (الاسم، الرقم الأكاديمي، علامات المقررات السابقة، الإنذارات، التدريب الصيفي)
  _captureExtra() {
    const g = (id) => document.getElementById(id);
    const t = (id) => (g(id) ? g(id).innerText || "" : "");
    const val = (id) => (g(id) ? g(id).value : "");
    const chk = (id) => (g(id) ? !!g(id).checked : false);
    const hid = (id) => (g(id) ? g(id).classList.contains("hidden") : true);
    return {
      name: t("displayStudentName"),
      code: t("displayStudentCode"),
      year: t("displayAcademicYear"),
      mYear: val("modalAcademicYear"),
      mName: val("modalStudentName"),
      mCode: val("modalStudentCode"),
      hasConfiguredPastCourses: typeof hasConfiguredPastCourses !== "undefined" ? hasConfiguredPastCourses : false,
      priorWarnAnswered: typeof priorWarnAnswered !== "undefined" ? priorWarnAnswered : false,
      summer: typeof summerTrainingState !== "undefined" ? JSON.parse(JSON.stringify(summerTrainingState)) : null,
      warnYes: chk("priorWarnRadioYes"),
      warnNo: chk("priorWarnRadioNo"),
      warnCount: val("priorWarningsCountSelect"),
      warnWrapHidden: hid("priorWarnSelectWrapper"),
      mWarnYes: chk("modalPriorWarnYes"),
      mWarnNo: chk("modalPriorWarnNo"),
      mWarnCount: val("modalPriorWarnCount"),
      mWarnWrapHidden: hid("modalPriorWarnCountWrapper"),
      train1: chk("checkSummerTrain1"),
      train2: chk("checkSummerTrain2")
    };
  }

  // استرجاع البيانات الإضافية (فقط للقطات الكاملة الخاصة بإعادة الضبط)
  _applyExtra(snapshot) {
    const x = snapshot && snapshot._full ? snapshot.extra : null;
    if (!x) return;
    const g = (id) => document.getElementById(id);
    const setText = (id, v) => { if (g(id)) g(id).innerText = v; };
    const setVal = (id, v) => { if (g(id) && v !== undefined && v !== null) g(id).value = v; };
    const setChk = (id, v) => { if (g(id)) g(id).checked = !!v; };
    const setHid = (id, h) => { if (g(id)) g(id).classList.toggle("hidden", !!h); };
    setText("displayStudentName", x.name);
    setText("displayStudentCode", x.code);
    setVal("modalStudentName", x.mName);
    setVal("modalStudentCode", x.mCode);
    if (x.year !== undefined) setText("displayAcademicYear", x.year);
    if (x.mYear !== undefined) setVal("modalAcademicYear", x.mYear);
    hasConfiguredPastCourses = !!x.hasConfiguredPastCourses;
    priorWarnAnswered = !!x.priorWarnAnswered;
    if (x.summer) summerTrainingState = JSON.parse(JSON.stringify(x.summer));
    setChk("priorWarnRadioYes", x.warnYes);
    setChk("priorWarnRadioNo", x.warnNo);
    setVal("priorWarningsCountSelect", x.warnCount);
    setHid("priorWarnSelectWrapper", x.warnWrapHidden);
    setChk("modalPriorWarnYes", x.mWarnYes);
    setChk("modalPriorWarnNo", x.mWarnNo);
    setVal("modalPriorWarnCount", x.mWarnCount);
    setHid("modalPriorWarnCountWrapper", x.mWarnWrapHidden);
    setChk("checkSummerTrain1", x.train1);
    setChk("checkSummerTrain2", x.train2);
  }

  // تخزين حالة بعد حدوث تعديل فعلي
  pushState(description = "تعديل في البيانات") {
    if (this.isApplyingSnapshot) return;

    try {
      const snapshot = this._capture(description);
      const top = this.undoStack[this.undoStack.length - 1];

      // تجاهل اللقطة إذا لم يتغير شيء فعلياً (مثلاً إلغاء تأكيد الحذف)
      if (top && top._key === snapshot._key) {
        this.updateUndoUI();
        return;
      }

      this.undoStack.push(snapshot);
      if (this.undoStack.length > this.maxHistory) {
        this.undoStack.shift();
      }

      // تفريغ الـ Redo عند حدوث تعديل جديد
      this.redoStack = [];
      this.updateUndoUI();
    } catch (e) {
      console.warn("History push state failed:", e);
    }
  }

  // تخزين الحالة الابتدائية (Baseline) عند تحميل البيانات دون مسح الـ Redo
  pushBaseline(description = "الحالة المحفوظة", provisional = false) {
    try {
      const snapshot = this._capture(description);
      snapshot._provisional = provisional;
      const top = this.undoStack[this.undoStack.length - 1];

      // استبدال الحالة الابتدائية المؤقتة (الفارغة) بالبيانات المحملة فعلياً
      if (top && top._provisional && !provisional) {
        this.undoStack.pop();
      } else if (top && top._key === snapshot._key) {
        this.updateUndoUI();
        return;
      }

      this.undoStack.push(snapshot);
      if (this.undoStack.length > this.maxHistory) {
        this.undoStack.shift();
      }
      this.updateUndoUI();
    } catch (e) {
      console.warn("History baseline failed:", e);
    }
  }

  // تحديث اللقطة الأخيرة لتطابق الحالة الفعلية بعد تصحيح آلي (مثل الإزالة
  // التلقائية لعلامات التدريب الصيفي عند نزول الساعات تحت 30): يُدمج التصحيح
  // في نفس الخطوة التي سببته بدلاً من ترك قمة السجل بلقطة لا تطابق الواقع،
  // فيسترجع التراجع الحالة السابقة كاملة (المقرر والعلامات معاً) بخطوة واحدة.
  amendTopSnapshot() {
    if (this.isApplyingSnapshot || this.undoStack.length === 0) return;
    try {
      const idx = this.undoStack.length - 1;
      const top = this.undoStack[idx];
      const snap = this._capture(top.description);
      if (snap._key === top._key) {
        this.updateUndoUI();
        return;
      }
      snap._full = top._full;
      snap._provisional = top._provisional;
      this.undoStack[idx] = snap;
      this.updateUndoUI();
    } catch (e) {
      console.warn("History amend failed:", e);
    }
  }

  // التراجع خطوة للخلف
  undo() {
    if (this.undoStack.length <= 1) {
      if (typeof showToast === "function") {
        showToast("لا توجد عمليات سابقة للتراجع عنها!", true);
      }
      return;
    }

    this.isApplyingSnapshot = true;
    try {
      // نقل الحالة الحالية إلى Redo
      const currentState = this.undoStack.pop();
      this.redoStack.push(currentState);

      // تطبيق الحالة السابقة
      const previousState = this.undoStack[this.undoStack.length - 1];
      this.applySnapshot(previousState);

      if (typeof showToast === "function") {
        showToast(`↩️ تم التراجع عن: ${currentState.description}`);
      }
    } finally {
      this.isApplyingSnapshot = false;
      this.updateUndoUI();
    }
  }

  // الإعادة خطوة للأمام
  redo() {
    if (this.redoStack.length === 0) return;

    this.isApplyingSnapshot = true;
    try {
      const nextState = this.redoStack.pop();
      this.undoStack.push(nextState);
      this.applySnapshot(nextState);

      if (typeof showToast === "function") {
        showToast(`↪️ تمت إعادة: ${nextState.description}`);
      }
    } finally {
      this.isApplyingSnapshot = false;
      this.updateUndoUI();
    }
  }

  // استرجاع لقطة محفوظة
  applySnapshot(snapshot) {
    if (!snapshot) return;

    allYearsCourses = JSON.parse(JSON.stringify(snapshot.allYearsCourses));
    currentViewYear = snapshot.currentViewYear;

    const batchEl = document.getElementById("displayStudentBatch");
    if (batchEl && snapshot.currentBatch) batchEl.innerText = snapshot.currentBatch;
    const modalBatchEl = document.getElementById("modalStudentBatch");
    if (modalBatchEl && snapshot.currentBatch) modalBatchEl.value = snapshot.currentBatch;

    const hInput = document.getElementById("prevHoursInput");
    const gInput = document.getElementById("prevGpaInput");
    if (hInput) hInput.value = snapshot.prevHours;
    if (gInput) gInput.value = snapshot.prevGpa;
    window.prevAttemptedHours = snapshot.prevAttemptedHours || 0;
    window.prevAttemptedFor = snapshot.prevAttemptedFor || 0;

    // استرجاع الاسم والرقم الأكاديمي وعلامات المقررات السابقة (للقطات إعادة الضبط)
    this._applyExtra(snapshot);

    // تحديث واجهة الفرقة (خانات السجل السابق وزر الانتقال) قبل إعادة رسم الجدول
    if (typeof handleBatchChange === "function") {
      handleBatchChange(false);
    }
    if (typeof loadYearCoursesToTable === "function") {
      loadYearCoursesToTable(currentViewYear);
    }
    if (typeof updateYearTabsUI === "function") {
      updateYearTabsUI();
    }
    this._applyExtra(snapshot);

    // علامات التدريب الصيفي تُسترجع مع كل لقطة (وليس لقطات إعادة الضبط فقط)
    const sx = snapshot.extra;
    if (sx) {
      if (sx.summer && typeof summerTrainingState !== "undefined") {
        summerTrainingState = JSON.parse(JSON.stringify(sx.summer));
      }
      const st1 = document.getElementById("checkSummerTrain1");
      const st2 = document.getElementById("checkSummerTrain2");
      if (st1 && sx.train1 !== undefined) st1.checked = !!sx.train1;
      if (st2 && sx.train2 !== undefined) st2.checked = !!sx.train2;
    }
    if (typeof recalculateAll === "function") {
      recalculateAll();
    }
    if (typeof autoSaveAll === "function") {
      autoSaveAll();
    }
  }

  // تحديث حالة زر التراجع في الواجهة
  updateUndoUI() {
    const undoBtn = document.getElementById("globalUndoBtn");
    const redoBtn = document.getElementById("globalRedoBtn");
    const canUndo = this.undoStack.length > 1;
    const canRedo = this.redoStack.length > 0;

    if (undoBtn) {
      undoBtn.disabled = !canUndo;
      undoBtn.classList.toggle("opacity-50", !canUndo);
      undoBtn.classList.toggle("cursor-not-allowed", !canUndo);
    }
    if (redoBtn) {
      redoBtn.disabled = !canRedo;
      redoBtn.classList.toggle("opacity-50", !canRedo);
      redoBtn.classList.toggle("cursor-not-allowed", !canRedo);
    }
  }
}

// إنشاء نسخة عامة للنظام
const historyManager = new HistoryManager(30);

// ===================================================================
// ربط سجل التاريخ بنقاط التعديل الفعلية (إضافة/حذف/تغيير تقدير/تفريغ/انتقال)
// ===================================================================

// تغليف دالة عامة لتنفيذ إجراء بعد انتهائها مع الحفاظ على قيمة الإرجاع
function _hmWrapAfter(name, afterFn) {
  const orig = window[name];
  if (typeof orig !== "function" || orig._hmWrapped) return;
  const wrapped = function () {
    const result = orig.apply(this, arguments);
    try {
      afterFn(Array.prototype.slice.call(arguments));
    } catch (e) {
      console.warn("History hook failed for " + name + ":", e);
    }
    return result;
  };
  wrapped._hmWrapped = true;
  window[name] = wrapped;
}

function _hmSetupHistoryHooks() {
  // كتم اللقطات القديمة المضللة داخل إعادة رسم الجدول (كانت تُخزن حالة نصف فارغة
  // بعنوان "تفريغ الفصل" وتتسبب في فقدان المقررات عند التراجع)
  const origLoad = window.loadYearCoursesToTable;
  if (typeof origLoad === "function" && !origLoad._hmWrapped) {
    const wrappedLoad = function () {
      const prevFlag = historyManager.isApplyingSnapshot;
      historyManager.isApplyingSnapshot = true;
      try {
        return origLoad.apply(this, arguments);
      } finally {
        historyManager.isApplyingSnapshot = prevFlag;
      }
    };
    wrappedLoad._hmWrapped = true;
    window.loadYearCoursesToTable = wrappedLoad;
  }

  // إضافة مقرر جديد من زر "إضافة مقرر" فقط (وليس أثناء تحميل الجدول أو الاستعادة)
  _hmWrapAfter("addCourseRow", (args) => {
    if (args[1] == null && args[2] !== false) {
      historyManager.pushState("إضافة مقرر جديد");
    }
  });

  // حذف مقرر من الجدول
  _hmWrapAfter("deleteCourseRow", () => {
    historyManager.pushState("حذف مقرر");
  });

  // استعادة مقرر محذوف من زر التراجع السريع في التنبيه
  _hmWrapAfter("undoLastDelete", () => {
    historyManager.pushState("استعادة مقرر محذوف");
  });

  // تفريغ فصل دراسي بالكامل
  _hmWrapAfter("clearSemesterCourses", (args) => {
    const semCfg = (typeof SEMESTER_CONFIGS !== "undefined") ? SEMESTER_CONFIGS.find(s => s.id === args[0]) : null;
    historyManager.pushState("تفريغ " + (semCfg ? semCfg.name : "الفصل الدراسي"));
  });

  // الانتقال إلى العام الدراسي التالي
  _hmWrapAfter("progressToNextYear", () => {
    historyManager.pushState("الانتقال إلى العام الدراسي التالي");
  });

  // حذف مقرر من نافذة السجل الأكاديمي الشامل
  _hmWrapAfter("deleteTranscriptCourse", () => {
    historyManager.pushState("حذف مقرر من السجل الأكاديمي");
  });

  // تأكيد المقررات السابقة المجتازة (يغيّر ساعات السجل والسنوات السابقة)
  _hmWrapAfter("savePastCoursesSelection", () => {
    historyManager.pushState("تحديد المقررات السابقة المجتازة");
  });

  // الحالة الابتدائية بعد تحميل بيانات الحساب أو التخزين المحلي
  _hmWrapAfter("applyLoadedData", () => {
    historyManager.pushBaseline("البيانات المحفوظة", false);
  });

  // تعديل الساعات/المعدل التراكمي السابق (بتجميع الكتابة المتتالية)
  let prevDataTimer = null;
  _hmWrapAfter("handlePrevDataInput", (args) => {
    if (args[0] === false) return;
    clearTimeout(prevDataTimer);
    prevDataTimer = setTimeout(() => {
      historyManager.pushState("تعديل الساعات أو المعدل السابق");
    }, 700);
  });

  // تغيير التقدير أو الساعات أو حالة الإعادة أو المقرر داخل صفوف الجداول
  // (مستمع على مستوى المستند يعمل بعد معالجات الصف نفسها فيلتقط الحالة النهائية)
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (!t || !t.id || historyManager.isApplyingSnapshot) return;
    if (t.id.indexOf("grade_") === 0) {
      historyManager.pushState("تغيير التقدير");
    } else if (t.id.indexOf("credits_") === 0) {
      historyManager.pushState("تغيير عدد الساعات المعتمدة");
    } else if (t.id.indexOf("retake_") === 0) {
      historyManager.pushState("تغيير حالة إعادة المقرر");
    } else if (t.id.indexOf("search_") === 0) {
      historyManager.pushState("تغيير المقرر");
    }
  });
}

document.addEventListener("DOMContentLoaded", _hmSetupHistoryHooks);

// إعادة ضبط جميع البيانات: config.js يعيد تعريف الدالة عند window DOMContentLoaded،
// لذلك نغلّفها هنا في مستمع window مسجّل بعده (undo.js يُحمَّل بعد config.js)
// حتى يُطبَّق الغلاف على النسخة النهائية. بعد إعادة الضبط المؤكدة (بالتأكيدين)
// نحفظ لقطة كاملة قبلها (مقررات + اسم + رقم أكاديمي + علامات المقررات السابقة)
// ولقطة بعدها، فيرجع زر التراجع خطوة واحدة للخلف إلى الحالة السابقة كاملة.
window.addEventListener("DOMContentLoaded", () => {
  const orig = window.resetAllDataFactoryPrompt;
  if (typeof orig !== "function" || orig._hmWrapped) return;
  const wrapped = function () {
    const hm = historyManager;
    // لقطة كاملة قبل إعادة الضبط (لا تُخزَّن إلا إذا تم التأكيدان)
    let pre = null;
    try {
      pre = hm._capture("قبل إعادة الضبط");
      pre._full = true;
    } catch (e) {
      console.warn("History pre-reset capture failed:", e);
    }

    // نحسب موافقات التأكيد: إعادة الضبط تتم فقط لو وافق المستخدم على التأكيدين
    const realConfirm = window.confirm;
    let yes = 0;
    window.confirm = function () {
      const r = realConfirm.apply(window, arguments);
      if (r) yes++;
      return r;
    };
    let result;
    try {
      result = orig.apply(this, arguments);
    } finally {
      window.confirm = realConfirm;
    }

    try {
      if (yes >= 2 && pre) {
        const top = hm.undoStack[hm.undoStack.length - 1];
        const same = top && top._full && top._key === pre._key &&
          JSON.stringify(top.extra) === JSON.stringify(pre.extra);
        const push = (s) => {
          hm.undoStack.push(s);
          if (hm.undoStack.length > hm.maxHistory) hm.undoStack.shift();
        };
        if (!same) push(pre);
        const post = hm._capture("إعادة ضبط كل البيانات");
        post._full = true;
        push(post);
        hm.redoStack = [];
        hm.updateUndoUI();
      }
    } catch (e) {
      console.warn("History reset hook failed:", e);
    }
    return result;
  };
  wrapped._hmWrapped = true;
  window.resetAllDataFactoryPrompt = wrapped;
});

// حالة ابتدائية مؤقتة لمن لا تُحمّل له بيانات محفوظة (حساب جديد تماماً)
window.addEventListener("load", () => {
  setTimeout(() => {
    if (historyManager.undoStack.length === 0) {
      historyManager.pushBaseline("بداية جلسة العمل", true);
    }
    historyManager.updateUndoUI();
  }, 3000);
});

// دعم اختصار الكيبورد Ctrl+Z و Ctrl+Y
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
    // تجنب التعارض لو المستخدم بيكتب داخل input عادي
    const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
    if (tag === "input" && document.activeElement.type === "text") return;

    e.preventDefault();
    historyManager.undo();
  } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
    const tag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
    if (tag === "input" && document.activeElement.type === "text") return;

    e.preventDefault();
    historyManager.redo();
  }
});


// تفعيل أو إلغاء التدريب الصيفي: يُسجَّل في التاريخ ليسترجعه التراجع.
// يُغلَّف عند load لأن config.js يعرّف الدالة عند DOMContentLoaded (بعد مستمع document الخاص بالإعداد).
window.addEventListener("load", () => {
  // لا تُسجَّل خطوة إلا إذا تغيّرت الحالة فعلاً (الطلب المرفوض لا يغيّر شيئاً)
  const origToggle = window.toggleSummerTraining;
  if (typeof origToggle === "function" && !origToggle._hmWrapped) {
    const wrappedToggle = function () {
      const snap = () => JSON.stringify(typeof summerTrainingState !== "undefined" ? summerTrainingState : null);
      const before = snap();
      const result = origToggle.apply(this, arguments);
      try {
        if (snap() !== before) {
          historyManager.pushState("تغيير حالة التدريب الصيفي");
        }
      } catch (e) {
        console.warn("History hook failed for toggleSummerTraining:", e);
      }
      return result;
    };
    wrappedToggle._hmWrapped = true;
    window.toggleSummerTraining = wrappedToggle;
  }
});
