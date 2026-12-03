import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

let app = null;
let db = null;
let auth = null;
let currentConfigKey = null;

export function isConfigured(cfg) {
  return !!(cfg && cfg.apiKey && cfg.projectId && cfg.appId);
}

export function initFirebase(cfg) {
  if (!isConfigured(cfg)) return null;
  const key = `${cfg.projectId}|${cfg.appId}`;
  if (app && currentConfigKey === key) return { app, db, auth };

  try {
    app = getApps().length ? getApp() : initializeApp(cfg);
    db = getFirestore(app);
    auth = getAuth(app);
    currentConfigKey = key;
    return { app, db, auth };
  } catch (e) {
    console.warn('Firebase init error', e);
    return null;
  }
}

export function getDb() {
  return db;
}
export function getAuthInstance() {
  return auth;
}

export async function ensureAuth() {
  if (!auth) return null;
  if (auth.currentUser) return auth.currentUser;
  try {
    const cred = await signInAnonymously(auth);
    return cred.user;
  } catch (e) {
    console.warn('Anonymous auth failed', e);
    return null;
  }
}

export function watchAuth(cb) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, cb);
}

export async function loginEmail(email, password) {
  if (!auth) throw new Error('Firebase no esta configurado');
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerEmail(email, password) {
  if (!auth) throw new Error('Firebase no esta configurado');
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function logout() {
  if (!auth) return;
  try {
    await signOut(auth);
  } catch (e) {}
}

// ---------- Suscripciones en tiempo real ----------

export function subscribeCollection(storeId, name, cb, onError) {
  if (!db) return () => {};
  const col = collection(db, 'stores', storeId, name);
  const q = query(col, orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      cb(rows);
    },
    (err) => {
      console.warn(`snapshot ${name}`, err);
      if (onError) onError(err);
    }
  );
}

export async function addDocTo(storeId, name, data) {
  if (!db) throw new Error('Firebase no esta configurado');
  const col = collection(db, 'stores', storeId, name);
  const ref = doc(col);
  await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}

export async function updateDocIn(storeId, name, id, data) {
  if (!db) throw new Error('Firebase no esta configurado');
  const ref = doc(db, 'stores', storeId, name, id);
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
}

export async function deleteDocIn(storeId, name, id) {
  if (!db) throw new Error('Firebase no esta configurado');
  await deleteDoc(doc(db, 'stores', storeId, name, id));
}

export async function setStoreMeta(storeId, data) {
  if (!db) throw new Error('Firebase no esta configurado');
  await setDoc(doc(db, 'stores', storeId), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}
