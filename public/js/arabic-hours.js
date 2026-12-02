/* arabic-hours.js - مطابقة العدد مع كلمة "ساعة" في كل النصوص المعروضة.
   القاعدة العربية: 1 = ساعة واحدة، 2 = ساعتان، 3 إلى 10 = ساعات، 11 فأكثر = ساعة.
   يعمل على النص بعد رسمه، فيغطي الجداول والنوافذ والرسائل وخيارات القوائم
   دون تغيير أي حساب. النص العربي المكتوب في الملفات يبقى كما هو، والتغيير يقع
   فقط على ما يظهر للمستخدم. */
(function () {
  var RE = /(\d{1,4})\s*ساعة(?![\u0621-\u064A\u0660-\u0669])/g;

  function hoursWord(n) {
    if (n === 1) return "ساعة واحدة";
    if (n === 2) return "ساعتان";
    var m = n % 100;
    if (m >= 3 && m <= 10) return n + " ساعات";
    return n + " ساعة";
  }

  function fixText(s) {
    if (!s || s.indexOf("ساعة") < 0) return s;
    return s.replace(RE, function (all, digits) {
      return hoursWord(parseInt(digits, 10));
    });
  }

  function fixNode(node) {
    var p = node.parentNode;
    if (!p) return;
    var tag = p.nodeName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "NOSCRIPT" || tag === "CODE") return;
    var v = node.nodeValue;
    var nv = fixText(v);
    if (nv !== v) node.nodeValue = nv;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixNode(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, list = [];
    while ((n = tw.nextNode())) list.push(n);
    for (var i = 0; i < list.length; i++) fixNode(list[i]);
  }

  function start() {
    walk(document.body);
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === "characterData") { fixNode(m.target); continue; }
        for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // متاح لأي شاشة تحتاج صياغة العدد بنفسها
  window._hoursWord = hoursWord;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
