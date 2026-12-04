/* pdf-export.js - cleaner transcript PDF export.
   Replaces exportTranscriptToPDF() only. The on-screen modal is not changed:
   the PDF is built from an off-screen copy of the transcript.
   - header with student name, ID, batch, CGPA and hours
   - no letter-spacing, course codes isolated from Arabic text
   - delete buttons and other controls removed from the copy
   - rows are not split across pages */
  function txt(id, fallback) {
    var el = document.getElementById(id);
    var t = el ? (el.innerText || el.textContent || "").trim() : "";
    return t && t !== "-" ? t : fallback;
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  // The header and the modal are RTL, so a Latin name gets its words reordered
  // ("Yosry Hamza"). Isolate the name in a run whose base direction follows its
  // script: Latin reads left-to-right, Arabic keeps RTL.
  function bdiName(s) {
    var isArabic = /[\u0600-\u06FF]/.test(String(s));
    return '<bdi dir="' + (isArabic ? "rtl" : "ltr") + '" style="unicode-bidi:isolate;display:inline-block">' + esc(s) + '</bdi>';
  }
  function isolateCodes(root) {
    // wrap Latin course codes (e.g. "CS 101", "H101") in an isolated LTR run
    var re = /[A-Za-z]{1,6}\s?-?\d{2,4}[A-Za-z]?/g;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) { if (re.test(n.nodeValue)) nodes.push(n); re.lastIndex = 0; }
    nodes.forEach(function (node) {
      var s = node.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var b = document.createElement("bdi");
        b.setAttribute("dir", "ltr");
        b.style.unicodeBidi = "isolate";
        b.style.display = "inline-block";
        b.style.letterSpacing = "0";
        b.style.whiteSpace = "nowrap";
        b.textContent = m[0].replace(/\s+/g, "\u00A0");
        frag.appendChild(b);
        last = m.index + m[0].length;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  function splitWords(root) {
    // html2canvas draws each word on its own, so every word gets its own
    // direction resolution. Put each word in its own inline-block so Arabic word
    // gaps come from layout, not from the drawn text.
    // - Latin runs (English course names) stay ONE left-to-right block so the
    //   RTL layout does not reverse their word order.
    // - A parenthesised group stays ONE block too: parentheses are neutral
    //   characters, and drawing "(" and ")" as separate blocks put them on the
    //   wrong sides (the flipped brackets in the PDF). Inside an Arabic group the
    //   spaces are non-breaking so the group is drawn as a single run.
    // - A trailing colon/comma is its own block so it lands on the correct side.
    var AR = /[\u0600-\u06FF]/, LAT = /[A-Za-z]/, TAIL = /[:\u060C\u061B]+$/;
    function mk(text, ltr) {
      var sp = document.createElement("span");
      sp.style.display = "inline-block";
      if (ltr) {
        sp.setAttribute("dir", "ltr");
        sp.style.unicodeBidi = "isolate";
        sp.style.direction = "ltr";
      }
      sp.textContent = text;
      return sp;
    }
    // React renders "({n} مقررات)" as three adjacent text nodes ("(", "45",
    // " مقررات)"), so the group would never be seen as one run. Merge
    // adjacent text nodes first, otherwise its parentheses stay split apart.
    root.normalize();
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.parentNode && n.parentNode.nodeName !== "STYLE" && n.nodeValue.trim() !== "") nodes.push(n);
    }
    nodes.forEach(function (node) {
      var parts = node.nodeValue.split(/\s+/).filter(function (w) { return w !== ""; });
      if (parts.length === 1 && parts[0].charAt(0) !== "(" && !TAIL.test(parts[0]) && !LAT.test(parts[0])) return;
      var frag = document.createDocumentFragment(), i = 0;
      function space() { frag.appendChild(document.createTextNode(" ")); }
      while (i < parts.length) {
        var w = parts[i];
        // parenthesised group, e.g. "(45 مقررات)", "(SGPA):", "(Communication Skills)"
        if (w.charAt(0) === "(") {
          var j = i;
          while (j < parts.length && !/\)[:\u060C\u061B]*$/.test(parts[j])) j++;
          if (j < parts.length) {
            var mEnd = /^(.*\))([:\u060C\u061B]+)$/.exec(parts[j]);
            var groupWords = parts.slice(i, j);
            groupWords.push(mEnd ? mEnd[1] : parts[j]);
            var tail = mEnd ? mEnd[2] : "";
            var hasArabic = groupWords.some(function (p) { return AR.test(p); });
            var g = document.createElement("span");
            g.style.display = "inline-block";
            g.style.unicodeBidi = "isolate";
            if (hasArabic) {
              g.textContent = groupWords.join("\u00A0");
            } else {
              g.setAttribute("dir", "ltr");
              g.style.direction = "ltr";
              g.textContent = groupWords.join(" ");
            }
            frag.appendChild(g);
            if (tail) frag.appendChild(mk(tail, false));
            i = j + 1;
            if (i < parts.length) space();
            continue;
          }
        }
        if (LAT.test(w) && !AR.test(w)) {
          var j2 = i, last2 = i;
          while (j2 < parts.length && !AR.test(parts[j2])) { if (LAT.test(parts[j2])) last2 = j2; j2++; }
          frag.appendChild(mk(parts.slice(i, last2 + 1).join(" "), true));
          i = last2 + 1;
        } else {
          var m = /^(.*?)([:\u060C\u061B]+)$/.exec(w);
          if (m && m[1]) { frag.appendChild(mk(m[1], false)); frag.appendChild(mk(m[2], false)); }
          else frag.appendChild(mk(w, false));
          i++;
        }
        if (i < parts.length) space();
      }
      node.parentNode.replaceChild(frag, node);
    });
  }

  export function exportTranscriptToPDF(showToast, currentViewYear) {
    var body = document.getElementById("transcriptContentBody");
    var name = txt("transcriptStudentName", "طالب");
    var code = txt("transcriptStudentCode", "سجل");
    if (!body || body.children.length === 0) {
      showToast("لا توجد بيانات مقررات في السجل لتصديرها!", true);
      return;
    }
    showToast("جاري إعداد وتحميل ملف الـ PDF... 📄");

    var batch = "";
    batch = currentViewYear || "";
    var cgpa = txt("transcriptCgpa", "0.00");
    var hours = txt("transcriptHours", "");
    var today = new Date().toLocaleDateString("ar-EG");

    var wrap = document.createElement("div");
    wrap.id = "pdfExportRoot";
    wrap.setAttribute("dir", "rtl");
    wrap.style.cssText = "width:740px;background:#fff;color:#0f172a;padding:0;font-family:Tahoma,Arial,'Noto Sans Arabic',sans-serif;";
    var holder = document.createElement("div");
    holder.style.cssText = "position:fixed;left:-10000px;top:0;width:740px;pointer-events:none;";
    holder.appendChild(wrap);

    var style = document.createElement("style");
    style.textContent =
      "#pdfExportRoot, #pdfExportRoot * { letter-spacing:0 !important; word-spacing:normal !important; text-shadow:none !important; box-shadow:none !important; transition:none !important; }" +
      "#pdfExportRoot, #pdfExportRoot * { font-family:Tahoma,Arial,'Noto Sans Arabic',sans-serif !important; }" +
      "#pdfExportRoot table { width:100%; border-collapse:collapse; }" +
      "#pdfExportRoot tr, #pdfExportRoot thead, #pdfExportRoot .pdf-keep { page-break-inside:avoid; break-inside:avoid; }" +
      "#pdfExportRoot .overflow-x-auto, #pdfExportRoot .overflow-y-auto, #pdfExportRoot .overflow-hidden { overflow:visible !important; }" +
      "#pdfExportRoot td, #pdfExportRoot th { padding:6px 6px; vertical-align:middle; }";
    wrap.appendChild(style);

    // years with no courses: dropped from the PDF body (their cards could split at a
    // page break and left page 2 nearly empty) and listed in one line in the header
    var emptyYears = [];
    Array.prototype.forEach.call(body.children, function (el) {
      if (el.classList && el.classList.contains("pdf-empty-year")) {
        var h = el.querySelector("h4");
        if (h && h.textContent.trim()) emptyYears.push(h.textContent.trim());
      }
    });

    var header = document.createElement("div");
    header.className = "pdf-keep";
    header.style.cssText = "padding:6px 0 10px;border-bottom:2px solid #059669;margin-bottom:12px;";
    header.innerHTML =
      '<div style="text-align:center;font-size:18px;font-weight:800;margin-bottom:8px;">السجل الأكاديمي التراكمي</div>' +
      '<div dir="ltr" style="text-align:center;font-size:11px;color:#64748b;margin:-4px 0 8px;">Official Transcript</div>' +
      '<table style="width:100%;font-size:13px;"><tbody>' +
      '<tr><td style="width:50%"><span style="color:#64748b">اسم الطالب: </span><strong>' + bdiName(name) + '</strong></td>' +
      '<td style="width:50%"><span style="color:#64748b">الرقم الأكاديمي: </span><strong><bdi dir="ltr">' + esc(code) + '</bdi></strong></td></tr>' +
      '<tr><td><span style="color:#64748b">الفرقة: </span><strong>' + esc(batch || "-") + '</strong></td>' +
      '<td><span style="color:#64748b">المعدل التراكمي العام <bdi dir="ltr">(CGPA)</bdi>: </span><strong style="color:#047857"><bdi dir="ltr">' + esc(cgpa) + '</bdi></strong></td></tr>' +
      '<tr><td><span style="color:#64748b">الساعات المكتسبة: </span><strong>' + esc(hours || "-") + '</strong></td>' +
      '<td><span style="color:#64748b">تاريخ الإصدار: </span><strong>' + esc(today) + '</strong></td></tr>' +
      '</tbody></table>';
    if (emptyYears.length) {
      var note = document.createElement("div");
      note.className = "pdf-keep";
      note.style.cssText = "text-align:center;font-size:10.5px;color:#64748b;padding-top:6px;";
      note.textContent = "لم يتم تسجيل مقررات بعد في: " + emptyYears.join("، ");
      header.appendChild(note);
    }
    wrap.appendChild(header);

    var clone = body.cloneNode(true);
    clone.removeAttribute("id");
    clone.style.cssText = "overflow:visible;padding:0;";
    clone.querySelectorAll(".pdf-empty-year").forEach(function (el) { el.parentNode.removeChild(el); });
    // remove delete buttons, controls, icons
    clone.querySelectorAll("button, .no-print, svg, i[data-lucide], input, select").forEach(function (el) { el.remove(); });
    // drop the now-empty delete column cells/headers
    clone.querySelectorAll("th, td").forEach(function (c) {
      if (c.textContent.trim() === "" && !c.querySelector("*")) {
        // keep empty cells only if the row has no delete-column alignment issue
      }
    });
    clone.querySelectorAll("tr").forEach(function (tr) {
      var cells = tr.children, last = cells[cells.length - 1];
      if (last && last.textContent.trim() === "" && cells.length > 7) last.remove();
    });
    clone.querySelectorAll("tr").forEach(function (tr) { tr.classList.add("pdf-keep"); });
    // semester blocks: keep title with table start
    clone.querySelectorAll("h4, h5").forEach(function (h) { h.style.pageBreakAfter = "avoid"; });
    isolateCodes(clone);
    splitWords(clone);
    splitWords(header);
    wrap.appendChild(clone);
    document.body.appendChild(holder);

    var safeName = name.replace(/\s+/g, "_").replace(/[\\\/:*?"<>|]/g, "");
    var opt = {
      margin: [10, 10, 12, 10],
      filename: "HTI_Transcript_" + code.replace(/[\\\/:*?"<>|\s]/g, "") + "_" + safeName + ".pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: "#ffffff", scrollX: 0, scrollY: 0 },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      pagebreak: { mode: ["css", "legacy"], avoid: ["tr", ".pdf-keep", "h4", "h5"] }
    };
    window.__lastPdfOpt = opt;
    function cleanup() { if (holder.parentNode) holder.parentNode.removeChild(holder); }

    var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    if (typeof html2pdf === "undefined") { cleanup(); window.print(); return; }
    fontsReady.then(function () {
      return html2pdf().set(opt).from(wrap).save();
    }).then(function () {
      cleanup();
      showToast("تم تنزيل كشف الدرجات بصيغة PDF بنجاح! 🎉");
    }).catch(function (err) {
      console.error(err);
      cleanup();
      window.print();
    });
  }
