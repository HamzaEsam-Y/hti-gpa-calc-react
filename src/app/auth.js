// Google sign-in plus cloud sync, same Firestore shape as the fixed site: students/<uid>, set(..., {merge:true}).
// Safety: nothing is written until the signed-in user's document has been read (or confirmed missing).
const firebaseConfig = {
  apiKey: "AIzaSyDpd3JM18bcwWYfyduVR5zTDT4xTxR_A-Q",
  authDomain: "gpaa-c66e0.firebaseapp.com",
  projectId: "gpaa-c66e0",
  storageBucket: "gpaa-c66e0.firebasestorage.app",
  messagingSenderId: "337071312380",
  appId: "1:337071312380:web:afce41e0475fa4cac03679",
  measurementId: "G-Q67B8L9HW6"
};

let cloud = { user: null, db: null, ready: false, timer: null, lastKey: "", hooks: null };

function payload(state) {
  const d = JSON.parse(JSON.stringify(state));
  d.semesters = (d.allYearsCourses || {})[d.currentViewYear] || {};
  d.updatedAt = new Date().toISOString();
  return d;
}
const keyOf = (state) => { const p = payload(state); delete p.updatedAt; return JSON.stringify(p); };

export function cloudSave(state) {
  if (!cloud.ready || !cloud.user || !cloud.db) return;
  const k = keyOf(state);
  if (cloud.skipNext) { cloud.skipNext = false; cloud.lastKey = k; return; }
  if (k === cloud.lastKey) return;
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(() => {
    cloud.lastKey = k;
    cloud.db.collection("students").doc(cloud.user.uid).set(payload(state), { merge: true }).catch((e) => console.warn("cloud save failed", e));
  }, 1000);
}

async function cloudLoad(user) {
  cloud.ready = false;
  try {
    const doc = await cloud.db.collection("students").doc(user.uid).get();
    if (!cloud.user || cloud.user.uid !== user.uid) return;
    if (doc.exists) {
      const data = doc.data();
      cloud.hooks.applyCloud(data);
      cloud.lastKey = "";
      cloud.skipNext = true;
      cloud.ready = true;
      cloud.hooks.afterLoad(data);
    } else {
      cloud.ready = true;
      cloud.hooks.afterLoad(null);
      cloudSave(cloud.hooks.getState());
    }
  } catch (e) { console.warn("cloud load failed", e); }
}

export function initAuth(showToast, hooks) {
  cloud.hooks = hooks;
  const fb = window.firebase;
  const overlay = document.getElementById("login-overlay");
  if (!fb) { return () => {}; }
  if (!fb.apps.length) fb.initializeApp(firebaseConfig);
  const auth = fb.auth();
  cloud.db = fb.firestore();
  const signInBtn = document.getElementById("googleSignInBtn"), box = document.getElementById("userProfileBox");
  const avatar = document.getElementById("userAvatar"), nameEl = document.getElementById("userName");
  const unsub = auth.onAuthStateChanged((user) => {
    if (user) {
      cloud.user = user; cloudLoad(user);
      if (overlay) overlay.style.display = "none";
      signInBtn && signInBtn.classList.add("hidden"); box && box.classList.remove("hidden");
      if (avatar) avatar.src = user.photoURL || "https://api.dicebear.com/7.x/bottts/svg?seed=student";
      if (nameEl) nameEl.innerText = user.displayName ? user.displayName.split(" ")[0] : "طالب";
    } else {
      cloud.user = null; cloud.ready = false; clearTimeout(cloud.timer);
      if (overlay) overlay.style.display = "flex";
      signInBtn && signInBtn.classList.remove("hidden"); box && box.classList.add("hidden");
    }
  });
  const signIn = async () => {
    try { await auth.signInWithPopup(new fb.auth.GoogleAuthProvider()); showToast("مرحباً بك! تم تسجيل الدخول بنجاح ✓"); }
    catch (err) { showToast("تعذر تسجيل الدخول: " + err.message, true); }
  };
  const signOut = async () => { await auth.signOut(); showToast("تم تسجيل الخروج."); };
  const a = document.getElementById("loginOverlayBtn"), b = signInBtn, c = document.getElementById("signOutBtn");
  a && a.addEventListener("click", signIn); b && b.addEventListener("click", signIn); c && c.addEventListener("click", signOut);
  return () => { unsub(); a && a.removeEventListener("click", signIn); b && b.removeEventListener("click", signIn); c && c.removeEventListener("click", signOut); };
}
