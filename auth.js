import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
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

const FRIEND_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

let auth = null;
let db = null;
let currentUser = null;
let initPromise = null;

function getFriendCodeForUid(uid) {
  if (!uid) return "";
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < uid.length; i++) {
    const ch = uid.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ ch, 0x85ebca6b);
  }
  let code = "";
  let seed = ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
  for (let i = 0; i < 6; i++) {
    code += FRIEND_CODE_ALPHABET[seed % FRIEND_CODE_ALPHABET.length];
    seed = Math.imul(seed ^ (i * 0x45d9f3b), 0x27d4eb2d) >>> 0;
  }
  return `BC-${code}`;
}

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

function notifyAuthChanged(user) {
  window.dispatchEvent(
    new CustomEvent("bobocabin:auth-changed", {
      detail: {
        user: user || null,
        friendCode: user ? getFriendCodeForUid(user.uid) : "",
      },
    })
  );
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
  notifyAuthChanged(user);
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

function buildCompactPublicGrid(grid) {
  if (!Array.isArray(grid)) return [];
  return grid.map((row) =>
    Array.isArray(row)
      ? row.map((cell) => {
          if (!cell || !cell.type) return null;
          const out = { type: cell.type };
          if (cell.cabinType) out.cabinType = cell.cabinType;
          if (cell.status) out.status = cell.status;
          if (cell.isBroken) out.isBroken = true;
          if (typeof cell.health === "number") out.health = cell.health;
          if (cell.plantStatus) out.plantStatus = cell.plantStatus;
          return out;
        })
      : []
  );
}

async function publishPublicResort(payload) {
  await initFirebase();
  if (!auth || !db || !auth.currentUser || !payload) return false;

  const user = auth.currentUser;
  const friendCode = getFriendCodeForUid(user.uid);
  const displayName = (user.displayName || "Pengelola Bobocabin").trim().slice(0, 80) || "Pengelola Bobocabin";
  const compactGrid = buildCompactPublicGrid(payload.grid);
  const gridJson = JSON.stringify(compactGrid);
  if (gridJson.length > 200000) return false;

  const publicDoc = {
    ownerId: user.uid,
    displayName,
    friendCode,
    day: Math.max(1, Math.min(100000, Math.round(Number(payload.day) || 1))),
    profit: Math.max(-100000000, Math.min(10000000000, Math.round(Number(payload.profit) || 0))),
    balance: Math.max(-10000000, Math.min(1000000000, Math.round(Number(payload.balance) || 0))),
    rating: Math.max(1, Math.min(5, Number((Number(payload.rating) || 4.2).toFixed(2)))),
    parkingSlots: Math.max(3, Math.min(6, Math.round(Number(payload.parkingSlots) || 3))),
    weather: payload.weather === "rain" ? "rain" : "sunny",
    gridJson,
    updatedAt: serverTimestamp(),
  };
  if (user.photoURL && user.photoURL.length <= 500) {
    publicDoc.photoURL = user.photoURL;
  }

  const codeDoc = {
    ownerId: user.uid,
    displayName,
    friendCode,
    updatedAt: serverTimestamp(),
  };

  try {
    await Promise.all([
      setDoc(doc(db, "publicResorts", user.uid), publicDoc),
      setDoc(doc(db, "friendCodes", friendCode), codeDoc),
    ]);
    return true;
  } catch (err) {
    console.warn("Gagal publikasikan profil resort:", err);
    return false;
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
    await publishPublicResort(payload);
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

async function fetchLeaderboard(maxItems = 20) {
  await initFirebase();
  if (!db) return [];
  try {
    const q = query(
      collection(db, "publicResorts"),
      orderBy("profit", "desc"),
      limit(Math.max(1, Math.min(50, maxItems)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn("Gagal memuat leaderboard:", err);
    return [];
  }
}

async function addFriendByCode(rawCode) {
  await initFirebase();
  if (!auth || !db || !auth.currentUser) {
    return { ok: false, message: "Login Gmail dulu untuk menambah teman." };
  }
  const code = String(rawCode || "").trim().toUpperCase();
  if (!/^BC-[A-Z0-9]{4,9}$/.test(code)) {
    return { ok: false, message: "Format kode teman tidak valid (contoh: BC-7X9K2M)." };
  }
  const myCode = getFriendCodeForUid(auth.currentUser.uid);
  if (code === myCode) {
    return { ok: false, message: "Itu adalah kode teman milikmu sendiri!" };
  }

  try {
    const codeSnap = await getDoc(doc(db, "friendCodes", code));
    if (!codeSnap.exists()) {
      return {
        ok: false,
        message: "Kode teman tidak ditemukan. Pastikan teman sudah login & klik Save minimal sekali.",
      };
    }
    const target = codeSnap.data();
    const friendUid = target.ownerId;
    if (!friendUid || friendUid === auth.currentUser.uid) {
      return { ok: false, message: "Tidak bisa menambahkan akun sendiri." };
    }

    const displayName = (target.displayName || "Pengelola Bobocabin").slice(0, 80);
    await setDoc(doc(db, "users", auth.currentUser.uid, "friends", friendUid), {
      friendUid,
      friendCode: code,
      displayName,
      addedAt: serverTimestamp(),
    });
    return { ok: true, message: `${displayName} berhasil ditambahkan sebagai teman!` };
  } catch (err) {
    console.error("Add friend error:", err);
    return { ok: false, message: "Gagal menambahkan teman. Coba lagi." };
  }
}

async function fetchFriends() {
  await initFirebase();
  if (!auth || !db || !auth.currentUser) return [];
  try {
    const snap = await getDocs(collection(db, "users", auth.currentUser.uid, "friends"));
    const baseList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const enriched = await Promise.all(
      baseList.map(async (f) => {
        try {
          const rSnap = await getDoc(doc(db, "publicResorts", f.friendUid));
          if (rSnap.exists()) {
            const rd = rSnap.data();
            return {
              ...f,
              displayName: rd.displayName || f.displayName,
              day: rd.day || 1,
              profit: rd.profit || 0,
              rating: rd.rating || 4.2,
              hasResort: true,
            };
          }
        } catch {
          // Abaikan jika gagal enrich satu teman
        }
        return { ...f, hasResort: false };
      })
    );
    return enriched;
  } catch (err) {
    console.warn("Gagal memuat daftar teman:", err);
    return [];
  }
}

async function removeFriend(friendUid) {
  await initFirebase();
  if (!auth || !db || !auth.currentUser || !friendUid) return false;
  try {
    await deleteDoc(doc(db, "users", auth.currentUser.uid, "friends", friendUid));
    return true;
  } catch (err) {
    console.error("Remove friend error:", err);
    return false;
  }
}

async function fetchFriendResort(friendUid) {
  await initFirebase();
  if (!db || !friendUid) return null;
  try {
    const snap = await getDoc(doc(db, "publicResorts", friendUid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const grid = typeof data.gridJson === "string" ? JSON.parse(data.gridJson) : null;
    if (!Array.isArray(grid)) return null;
    return {
      ownerId: data.ownerId || friendUid,
      displayName: data.displayName || "Pemain",
      friendCode: data.friendCode || "",
      day: data.day || 1,
      profit: data.profit || 0,
      balance: data.balance || 0,
      rating: data.rating || 4.2,
      parkingSlots: data.parkingSlots || 3,
      weather: data.weather === "rain" ? "rain" : "sunny",
      grid,
    };
  } catch (err) {
    console.error("Fetch friend resort error:", err);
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
  getFriendCode: () => (currentUser ? getFriendCodeForUid(currentUser.uid) : ""),
  signIn: signInWithGoogle,
  signOut: signOutGoogle,
  saveCloud: saveToCloud,
  loadCloud: loadFromCloud,
  publishResort: publishPublicResort,
  fetchLeaderboard,
  addFriendByCode,
  fetchFriends,
  removeFriend,
  fetchFriendResort,
};

wireAuthDOM();
initFirebase();
