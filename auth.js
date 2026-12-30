import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore,
  serverTimestamp,
  setDoc,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const LOGIN_BTN_ID = "googleLoginBtn";
const LOGOUT_BTN_ID = "googleLogoutBtn";
const AUTH_SIGNED_OUT_ID = "authSignedOut";
const AUTH_SIGNED_IN_ID = "authSignedIn";
const AUTH_AVATAR_ID = "authAvatar";
const AUTH_NAME_ID = "authUserName";
const AUTH_EMAIL_ID = "authUserEmail";
const AUTH_FALLBACK_ID = "authFallbackLink";

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

const POPUP_FALLBACK_CODES = new Set([
  "auth/popup-blocked",
  "auth/popup-closed-by-user",
  "auth/cancelled-popup-request",
  "auth/unauthorized-domain",
]);

let auth = null;
let db = null;
let currentUser = null;
let initPromise = null;

function showAuthToast(message, isError = false) {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  container.appendChild(toast);
  while (container.children.length > 3) {
    container.removeChild(container.firstChild);
  }
  setTimeout(() => toast.remove(), 2900);
}

function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === "127.0.0.1") {
    url.hostname = "localhost";
  }
  return url;
}

function normalizeLocalhostIfNeeded() {
  const url = new URL(window.location.href);
  if (url.hostname === "127.0.0.1") {
    url.hostname = "localhost";
    window.location.replace(url.toString());
    return true;
  }
  return false;
}

function showFallbackLink(show, message) {
  for (const id of [AUTH_FALLBACK_ID, "landingAuthFallbackLink"]) {
    const link = document.getElementById(id);
    if (!link) continue;
    link.href = getStandaloneUrl().toString();
    if (message) link.textContent = message;
    link.classList.toggle("hidden", !show);
  }
}

function handleFirestoreError(error, operationType, path) {
  const u = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo:
        u && Array.isArray(u.providerData)
          ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
          : [],
    },
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function renderAuthSlot(user, ids) {
  const signedOutEl = document.getElementById(ids.signedOut);
  const signedInEl = document.getElementById(ids.signedIn);
  const avatarEl = document.getElementById(ids.avatar);
  const nameEl = document.getElementById(ids.name);
  const emailEl = document.getElementById(ids.email);
  if (!signedOutEl || !signedInEl) return;

  if (user) {
    signedOutEl.classList.add("hidden");
    signedInEl.classList.remove("hidden");
    if (nameEl) nameEl.textContent = user.displayName || "Pemain Google";
    if (emailEl) emailEl.textContent = user.email || "";
    if (avatarEl) {
      if (user.photoURL) {
        avatarEl.src = user.photoURL;
        avatarEl.classList.remove("hidden");
      } else {
        avatarEl.classList.add("hidden");
      }
    }
  } else {
    signedOutEl.classList.remove("hidden");
    signedInEl.classList.add("hidden");
  }
}

function renderAuthUI(user) {
  renderAuthSlot(user, {
    signedOut: AUTH_SIGNED_OUT_ID,
    signedIn: AUTH_SIGNED_IN_ID,
    avatar: AUTH_AVATAR_ID,
    name: AUTH_NAME_ID,
    email: AUTH_EMAIL_ID,
  });
  renderAuthSlot(user, {
    signedOut: "landingAuthSignedOut",
    signedIn: "landingAuthSignedIn",
    avatar: "landingAuthAvatar",
    name: "landingAuthName",
    email: "landingAuthEmail",
  });

  if (user) {
    showFallbackLink(false);
  } else if (window.self !== window.top) {
    showFallbackLink(true, "Buka di Browser untuk Login");
  }
}

async function initFirebase() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    try {
      const res = await fetch("./firebase-applet-config.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`Gagal memuat firebase-applet-config.json (${res.status})`);
      const config = await res.json();
      const app = initializeApp(config);
      auth = getAuth(app);
      db = config.firestoreDatabaseId
        ? getFirestore(app, config.firestoreDatabaseId)
        : getFirestore(app);

      onAuthStateChanged(auth, (user) => {
        currentUser = user || null;
        renderAuthUI(currentUser);
      });
      return true;
    } catch (err) {
      console.warn("Firebase Auth belum tersedia:", err);
      return false;
    }
  })();
  return initPromise;
}

async function signInWithGoogle() {
  if (normalizeLocalhostIfNeeded()) return null;
  const ready = await initFirebase();
  if (!ready || !auth) {
    showAuthToast("Login Google belum siap. Coba muat ulang halaman.", true);
    return null;
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    currentUser = cred.user;
    renderAuthUI(currentUser);
    showAuthToast(`Halo, ${cred.user.displayName || cred.user.email}!`);
    return cred.user;
  } catch (err) {
    const code = err && err.code ? err.code : "";
    if (POPUP_FALLBACK_CODES.has(code)) {
      showFallbackLink(true, "Buka di Browser untuk Login");
      showAuthToast(
        code === "auth/unauthorized-domain"
          ? "Domain belum diizinkan untuk login Google. Buka dari URL resmi."
          : "Popup login diblokir/ditutup. Gunakan tautan 'Buka di Browser untuk Login'.",
        true
      );
    } else {
      showAuthToast("Login Google gagal. Silakan coba lagi.", true);
    }
    console.error("Google Sign-In error:", err);
    return null;
  }
}

async function signOutGoogle() {
  await initFirebase();
  if (!auth) return;
  try {
    await firebaseSignOut(auth);
    currentUser = null;
    renderAuthUI(null);
    showAuthToast("Berhasil keluar dari akun Google.");
  } catch (err) {
    console.error("Sign-out error:", err);
    showAuthToast("Gagal keluar dari akun Google.", true);
  }
}

async function saveToCloud(payload) {
  await initFirebase();
  if (!auth || !db || !payload) return false;
  if (!auth.currentUser) return false;

  const user = auth.currentUser;
  const path = `saves/${user.uid}`;
  const saveJson = JSON.stringify(payload);
  if (saveJson.length > 500000) {
    showAuthToast("Ukuran data save melebihi batas cloud (500 KB).", true);
    return false;
  }

  const docData = {
    ownerId: user.uid,
    email: user.email || "",
    displayName: (user.displayName || "").slice(0, 120),
    saveJson,
    day: Math.max(1, Number(payload.day) || 1),
    balance: Number.isFinite(Number(payload.balance)) ? Number(payload.balance) : 0,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, "saves", user.uid), docData);
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("Missing or insufficient permissions")) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
    console.error("Cloud save error:", err);
    return false;
  }
}

async function loadFromCloud() {
  await initFirebase();
  if (!auth || !db || !auth.currentUser) return null;

  const user = auth.currentUser;
  const path = `saves/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, "saves", user.uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data || typeof data.saveJson !== "string") return null;
    return JSON.parse(data.saveJson);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("Missing or insufficient permissions")) {
      handleFirestoreError(err, OperationType.GET, path);
    }
    console.error("Cloud load error:", err);
    return null;
  }
}

function wireAuthDOM() {
  for (const id of [LOGIN_BTN_ID, "landingGoogleLoginBtn"]) {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener("click", () => {
        signInWithGoogle();
      });
    }
  }
  for (const id of [LOGOUT_BTN_ID, "landingLogoutBtn"]) {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener("click", () => {
        signOutGoogle();
      });
    }
  }
  renderAuthUI(currentUser);
}

window.BobocabinAuth = {
  getUser: () => currentUser,
  signIn: signInWithGoogle,
  signOut: signOutGoogle,
  saveCloud: saveToCloud,
  loadCloud: loadFromCloud,
};

wireAuthDOM();
initFirebase();
