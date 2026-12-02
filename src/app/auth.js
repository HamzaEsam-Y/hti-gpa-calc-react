// Firebase Auth only (Google sign-in). No Firestore: nothing is read from or written to the cloud database.
const firebaseConfig = {
  apiKey: "AIzaSyDpd3JM18bcwWYfyduVR5zTDT4xTxR_A-Q",
  authDomain: "gpaa-c66e0.firebaseapp.com",
  projectId: "gpaa-c66e0",
  storageBucket: "gpaa-c66e0.firebasestorage.app",
  messagingSenderId: "337071312380",
  appId: "1:337071312380:web:afce41e0475fa4cac03679",
  measurementId: "G-Q67B8L9HW6"
};

export function initAuth(showToast) {
  const fb = window.firebase;
  const overlay = document.getElementById("login-overlay");
  if (!fb) { return () => {}; }
  if (!fb.apps.length) fb.initializeApp(firebaseConfig);
  const auth = fb.auth();
  const signInBtn = document.getElementById("googleSignInBtn"), box = document.getElementById("userProfileBox");
  const avatar = document.getElementById("userAvatar"), nameEl = document.getElementById("userName");
  const unsub = auth.onAuthStateChanged((user) => {
    if (user) {
      if (overlay) overlay.style.display = "none";
      signInBtn && signInBtn.classList.add("hidden"); box && box.classList.remove("hidden");
      if (avatar) avatar.src = user.photoURL || "https://api.dicebear.com/7.x/bottts/svg?seed=student";
      if (nameEl) nameEl.innerText = user.displayName ? user.displayName.split(" ")[0] : "طالب";
    } else {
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
