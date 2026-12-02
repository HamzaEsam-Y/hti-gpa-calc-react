// Repeated course without the retake tick: the term SGPA counts the new attempt,
// but the CGPA keeps only the first attempt. Show a clear Arabic alert on the row
// and offer a button to tick "إعادة". Nothing is changed silently.
(() => {
  const MARK = "retake-hint";
  const ok = (g) => g && g !== "F" && g !== "W";

  const earlierAttempts = (semId, code) => {
    const found = [];
    const semIds = SEMESTER_CONFIGS.map((s) => s.id);
    const semName = (id) => (SEMESTER_CONFIGS.find((s) => s.id === id) || {}).name || id;
    const curIdx = ALL_BATCHES.indexOf(currentViewYear);
    const sb = document.getElementById("displayStudentBatch")?.innerText || "الفرقة الأولى";
    const sbIdx = Math.max(0, ALL_BATCHES.indexOf(sb));
    // earlier years the engine counts as attempts (years before the student's batch sit in the prior record)
    for (let b = sbIdx; b < curIdx; b++) {
      const yd = allYearsCourses[ALL_BATCHES[b]] || {};
      semIds.forEach((id) => (yd[id] || []).forEach((c) => {
        if (extractCourseCode(c.searchVal) === code && ok(c.grade)) found.push(`${ALL_BATCHES[b]} - ${semName(id)}`);
      }));
    }
    // earlier terms of the year on screen
    for (let i = 0; i < semIds.indexOf(semId); i++) {
      const tb = document.getElementById(`coursesTableBody-${semIds[i]}`);
      if (!tb) continue;
      tb.querySelectorAll("tr").forEach((r) => {
        const c = extractCourseCode(document.getElementById(`search_${r.id}`)?.value || "");
        const g = document.getElementById(`grade_${r.id}`)?.value;
        if (c === code && ok(g)) found.push(semName(semIds[i]));
      });
    }
    return found;
  };

  const apply = () => {
    document.querySelectorAll("[data-" + MARK + "]").forEach((el) => el.remove());
    if (typeof SEMESTER_CONFIGS === "undefined") return;
    SEMESTER_CONFIGS.forEach((sem) => {
      const tb = document.getElementById(`coursesTableBody-${sem.id}`);
      if (!tb) return;
      tb.querySelectorAll("tr").forEach((row) => {
        const rid = row.id;
        const cb = document.getElementById(`retake_${rid}`);
        const box = document.getElementById(`alerts_${rid}`);
        if (!cb || !box || cb.checked) return;
        const code = extractCourseCode(document.getElementById(`search_${rid}`)?.value || "");
        const g = document.getElementById(`grade_${rid}`)?.value;
        if (!code || !g || g === "W") return;
        const prev = earlierAttempts(sem.id, code);
        if (!prev.length) return;
        const d = document.createElement("div");
        d.setAttribute("data-" + MARK, "1");
        d.className = "flex flex-wrap items-center gap-1.5 p-1.5 bg-amber-50 border border-amber-300 rounded-lg text-[10px] font-bold text-amber-900 shadow-2xs";
        const t = document.createElement("span");
        t.textContent = `⚠️ هذا المقرر مسجل من قبل (${prev[0]}) وعلامة "إعادة" غير مفعّلة: المعدل الفصلي يحسب هذه المحاولة، لكن المعدل التراكمي يحتسب المحاولة الأولى فقط ويتجاهل هذه. إن كانت إعادة أو تحسين فعلّم "إعادة" ليحل التقدير الجديد محل القديم.`;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "px-2 py-1 rounded bg-amber-600 text-white text-[10px] font-bold";
        b.textContent = "علّم كإعادة";
        b.onclick = () => { cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); };
        d.appendChild(t);
        d.appendChild(b);
        box.appendChild(d);
      });
    });
  };

  const install = () => {
    const orig = window.recalculateAll;
    if (typeof orig !== "function" || orig.__retakeHint) return;
    let scheduled = false;
    const wrapped = function () {
      const r = orig.apply(this, arguments);
      if (!scheduled) {
        scheduled = true;
        setTimeout(() => { scheduled = false; try { apply(); } catch (e) { console.error(e); } }, 0);
      }
      return r;
    };
    wrapped.__retakeHint = true;
    window.recalculateAll = wrapped;
    try { apply(); } catch (e) { console.error(e); }
  };
  if (document.readyState === "complete") setTimeout(install, 0);
  else window.addEventListener("load", () => setTimeout(install, 0));
})();
