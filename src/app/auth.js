// Google sign-in and saving go through the Node.js server only (/api/auth, /api/me, /api/data).
// Safety: nothing is written until the signed-in user's saved data has been read (or confirmed missing).
let cloud = { user: null, ready: false, timer: null, lastKey: "", hooks: null, skipNext: false };

function payload(state) {
  const d = JSON.parse(JSON.stringify(state));
  d.semesters = (d.allYearsCourses || {})[d.currentViewYear] || {};
  d.updatedAt = new Date().toISOString();
  return d;
}
const keyOf = (state) => { const p = payload(state); delete p.updatedAt; return JSON.stringify(p); };

export function cloudSave(state) {
  if (!cloud.ready || !cloud.user) return;
  const k = keyOf(state);
  if (cloud.skipNext) { cloud.skipNext = false; cloud.lastKey = k; return; }
  if (k === cloud.lastKey) return;
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(() => {
    cloud.lastKey = k;
    fetch("/api/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: payload(state) }) })
      .then((r) => { if (!r.ok) console.warn("cloud save failed", r.status); })
      .catch((e) => console.warn("cloud save failed", e));
  }, 1000);
}

async function cloudLoad(user) {
  cloud.ready = false;
  try {
    const r = await fetch("/api/data");
    if (!r.ok) throw new Error("load " + r.status);
    const { data } = await r.json();
    if (!cloud.user || cloud.user.email !== user.email) return;
    if (data) {
      cloud.hooks.applyCloud(data);
      cloud.lastKey = "";
      cloud.skipNext = true;
      cloud.ready = true;
      cloud.hooks.afterLoad(data);
    } else {
      cloud.ready = true;
      cloud.hooks.afterLoad(null);
      // First sign-in with nothing stored: save the blank profile flagged "auto" so the one-time import can still replace it.
      const st = cloud.hooks.getState(); cloud.lastKey = keyOf(st);
      fetch("/api/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: payload(st), auto: true }) }).catch(() => {});
    }
  } catch (e) { console.warn("cloud load failed", e); }
}

function loadGsi() {
  return new Promise((resolve) => {
    if (window.google && window.google.accounts) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => resolve(true); s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

export function initAuth(showToast, hooks) {
  cloud.hooks = hooks;
  let dead = false;
  const overlay = document.getElementById("login-overlay");
  const signInBtn = document.getElementById("googleSignInBtn"), box = document.getElementById("userProfileBox");
  const avatar = document.getElementById("userAvatar"), nameEl = document.getElementById("userName");
  const overlayBtn = document.getElementById("loginOverlayBtn"), outBtn = document.getElementById("signOutBtn");

  const showUser = (user) => {
    cloud.user = user; cloudLoad(user);
    if (overlay) overlay.style.display = "none";
    signInBtn && signInBtn.classList.add("hidden"); box && box.classList.remove("hidden");
    if (avatar) avatar.src = user.picture || "https://api.dicebear.com/7.x/bottts/svg?seed=student";
    if (nameEl) nameEl.innerText = user.name ? user.name.split(" ")[0] : "طالب";
  };
  const showLoggedOut = () => {
    cloud.user = null; cloud.ready = false; clearTimeout(cloud.timer);
    if (overlay) overlay.style.display = "flex";
    signInBtn && signInBtn.classList.remove("hidden"); box && box.classList.add("hidden");
  };
  const onCredential = async (resp) => {
    try {
      const r = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: resp.credential }) });
      if (!r.ok) throw new Error("status " + r.status);
      const { user } = await r.json();
      showUser(user); showToast("مرحباً بك! تم تسجيل الدخول بنجاح ✓");
    } catch (err) { showToast("تعذر تسجيل الدخول: " + err.message, true); }
  };
  const signOut = async () => {
    try { await fetch("/api/logout", { method: "POST" }); } catch (e) {}
    if (window.google && window.google.accounts) window.google.accounts.id.disableAutoSelect();
    showLoggedOut(); showToast("تم تسجيل الخروج.");
  };
  outBtn && outBtn.addEventListener("click", signOut);

  (async () => {
    const cfg = await fetch("/api/config").then((r) => r.json()).catch(() => ({}));
    const ok = cfg.googleClientId && (await loadGsi());
    if (dead) return;
    if (!ok) { showToast("تسجيل الدخول غير متاح الآن", true); return; }
    window.google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: onCredential, ux_mode: "popup" });
    // Official Google buttons replace the two old sign-in buttons.
    [overlayBtn, signInBtn].forEach((btn, i) => {
      if (!btn) return;
      const holder = document.createElement("div");
      holder.className = "gsi-holder flex justify-center";
      btn.style.display = "none"; btn.parentNode.insertBefore(holder, btn);
      window.google.accounts.id.renderButton(holder, { theme: i ? "outline" : "filled_black", size: i ? "medium" : "large", text: "signin_with", locale: "ar", shape: "pill" });
    });
    try {
      const r = await fetch("/api/me");
      if (!dead && r.ok) showUser((await r.json()).user);
    } catch (e) {}
  })();

  showLoggedOut();
  return () => { dead = true; outBtn && outBtn.removeEventListener("click", signOut); };
}
