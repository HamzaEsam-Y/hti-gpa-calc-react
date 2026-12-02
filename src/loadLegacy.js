// Loads the proven calculation/UI engine scripts in the same order as the fixed site,
// after React has rendered the page markup. Then replays the lifecycle events they expect.
const ORDER = ["gpa-cap", "config", "catalog", "calculator", "safe-names", "undo", "smart_tools", "ui", "pdf-export", "main", "retake-hint", "restore-validate", "arabic-hours", "bestworst-credits"];
let started = false;
function load(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.async = false;
    s.onload = res; s.onerror = () => rej(new Error("failed " + src));
    document.body.appendChild(s);
  });
}
export async function loadLegacy() {
  if (started) return; started = true;
  for (const n of ORDER) await load(`/js/${n}.js`);
  document.dispatchEvent(new Event("DOMContentLoaded"));
  window.dispatchEvent(new Event("DOMContentLoaded"));
  setTimeout(() => window.dispatchEvent(new Event("load")), 50);
}
