import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  query,
  orderBy,
  serverTimestamp,
  enableIndexedDbPersistence,
} from 'firebase/firestore';
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
  onAuthStateChanged,
  signOut,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
} from 'firebase/auth';
import { firebaseConfig, googleAuth, isFirebaseConfigured } from '../firebaseConfig';

let app = null;
let db = null;
let auth = null;
let initialized = false;

export function isConfigured() {
  return isFirebaseConfigured();
}

export function initFirebase() {
  if (!isConfigured()) return null;
  if (initialized) return { app, db, auth };
  try {
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app);
    if (Platform.OS === 'web') {
      auth = getAuth(app);
    } else {
      try {
        auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
      } catch (e) {
        // La instancia puede existir si el módulo se recargó en desarrollo.
        auth = getAuth(app);
      }
    }
    // Persistencia offline: si se cae el internet, la app sigue mostrando datos.
    if (Platform.OS !== 'web') {
      enableIndexedDbPersistence(db).catch(() => {});
    }
    initialized = true;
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

export function watchAuth(cb) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, cb);
}

// ---------- Google Sign-In ----------

let nativeGoogleReady = false;

async function ensureNativeGoogle() {
  if (nativeGoogleReady) return;
  const mod = require('@react-native-google-signin/google-signin');
  mod.GoogleSignin.configure({
    webClientId: googleAuth.webClientId || undefined,
    iosClientId: googleAuth.iosClientId || undefined,
    offlineAccess: false,
  });
  nativeGoogleReady = true;
}

/**
 * Inicia sesión con Google y devuelve el usuario de Firebase.
 * - Web: popup de Firebase (no necesita client ID nativo).
 * - Android/iOS: GoogleSignin nativo -> credencial -> Firebase.
 */
export async function signInWithGoogle() {
  if (!auth) throw new Error('Firebase no está configurado.');

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const res = await signInWithPopup(auth, provider);
    return res.user;
  }

  await ensureNativeGoogle();
  const { GoogleSignin } = require('@react-native-google-signin/google-signin');
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();

  // v13 devuelve { idToken } directamente; versiones nuevas anidan en data.
  const idToken = result?.idToken || result?.data?.idToken;
  if (!idToken) throw new Error('Google no devolvió un token. Revisa el Web client ID.');

  const credential = GoogleAuthProvider.credential(idToken);
  const userCred = await signInWithCredential(auth, credential);
  return userCred.user;
}

export async function logout() {
  if (!auth) return;
  try {
    if (Platform.OS !== 'web') {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      await GoogleSignin.signOut().catch(() => {});
    }
  } catch (e) {}
  await signOut(auth);
}

// ---------- Tienda (documento raíz) ----------

export function subscribeStore(storeId, cb, onError) {
  if (!db) return () => {};
  return onSnapshot(
    doc(db, 'stores', storeId),
    (snap) => cb(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    (err) => onError && onError(err)
  );
}

export async function getStore(storeId) {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'stores', storeId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function createStore(storeId, data) {
  if (!db) throw new Error('Firebase no está configurado.');
  await setDoc(doc(db, 'stores', storeId), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  // Registro privado del dueño, también usado por las reglas para validar acceso.
  await setDoc(doc(db, 'stores', storeId, 'members', data.hostUid), {
    uid: data.hostUid,
    name: data.members?.[data.hostUid]?.name || '',
    email: data.members?.[data.hostUid]?.email || '',
    role: 'host',
    joinedAt: serverTimestamp(),
  });
}

/**
 * Crea la membresía solo si el código coincide con el de la tienda según Firestore Rules.
 * No necesita leer información de la tienda antes de demostrar que conoce el código.
 */
export async function joinStoreByCode(storeId, code, member) {
  if (!db) throw new Error('Firebase no está configurado.');
  const ref = doc(db, 'stores', storeId, 'members', member.uid);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    const data = existing.data();
    if (data.role === 'host' || data.inviteCode === code) return getStore(storeId);
    throw new Error('Esta cuenta ya está vinculada a otra invitación para esta tienda.');
  }
  try {
    await setDoc(ref, {
      uid: member.uid,
      name: member.name || '',
      email: member.email || '',
      role: 'member',
      inviteCode: code,
      joinedAt: serverTimestamp(),
    });
  } catch (e) {
    // Idempotencia ante dos dispositivos de la misma cuenta uniéndose a la vez.
    const after = await getDoc(ref).catch(() => null);
    if (!after?.exists() || after.data()?.inviteCode !== code) throw e;
  }
  const store = await getStore(storeId);
  if (!store || store.code !== code) throw new Error('No existe una tienda con ese código. Revísalo.');
  return store;
}

export async function updateStore(storeId, data) {
  if (!db) throw new Error('Firebase no está configurado.');
  await setDoc(doc(db, 'stores', storeId), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

// ---------- Colecciones en tiempo real ----------

export function subscribeCollection(storeId, name, cb, onError) {
  if (!db) return () => {};
  const col = collection(db, 'stores', storeId, name);
  const q = query(col, orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.warn(`snapshot ${name}`, err);
      if (onError) onError(err);
    }
  );
}

export async function addDocTo(storeId, name, data) {
  if (!db) throw new Error('Firebase no está configurado.');
  const ref = doc(collection(db, 'stores', storeId, name));
  await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}

export async function updateDocIn(storeId, name, id, data) {
  if (!db) throw new Error('Firebase no está configurado.');
  await updateDoc(doc(db, 'stores', storeId, name, id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteDocIn(storeId, name, id) {
  if (!db) throw new Error('Firebase no está configurado.');
  await deleteDoc(doc(db, 'stores', storeId, name, id));
}
