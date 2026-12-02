/* arabic-hours port: Arabic count agreement for the word "ساعة" in rendered text.
   Rule: 1 = ساعة واحدة, 2 = ساعتان, 3..10 (mod 100) = ساعات, otherwise ساعة.
   Runs on the DOM after render, exactly like the reference helper. */
const RE = /(\d{1,4})\s*ساعة(?![\u0621-\u064A\u0660-\u0669])/g;

export function hoursWord(n) {
  if (n === 1) return "ساعة واحدة";
  if (n === 2) return "ساعتان";
  const m = n % 100;
  if (m >= 3 && m <= 10) return n + " ساعات";
  return n + " ساعة";
}

function fixText(s) {
  if (!s || s.indexOf("ساعة") < 0) return s;
  return s.replace(RE, (all, digits) => hoursWord(parseInt(digits, 10)));
}

function fixNode(node) {
  const p = node.parentNode;
  if (!p) return;
  const tag = p.nodeName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "NOSCRIPT" || tag === "CODE") return;
  const v = node.nodeValue;
  const nv = fixText(v);
  if (nv !== v) node.nodeValue = nv;
}

function walk(root) {
  if (!root) return;
  if (root.nodeType === 3) { fixNode(root); return; }
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  const list = [];
  let n;
  while ((n = tw.nextNode())) list.push(n);
  for (const t of list) fixNode(t);
}

export function startArabicHours() {
  walk(document.body);
  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") { fixNode(m.target); continue; }
      m.addedNodes.forEach((nd) => walk(nd));
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => mo.disconnect();
}
