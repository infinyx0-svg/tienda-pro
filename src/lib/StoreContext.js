import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS, getItem, setItem, removeItem } from './storage';
import {
  isConfigured,
  initFirebase,
  watchAuth,
  signInWithGoogle,
  logout as fbLogout,
  subscribeStore,
  getStore,
  createStore,
  joinStoreByCode,
  updateStore,
  subscribeCollection,
  addDocTo,
  updateDocIn,
  deleteDocIn,
} from './firebase';
import { uid, makeStoreCode, todayKey, num, lineTotal, roundMoney } from './format';

const StoreCtx = createContext(null);

const DEFAULT_STORE = {
  name: 'Mi Tienda',
  accent: 'indigo',
  mode: 'light',
  logo: null,
  currency: 'Bs',
  hostUid: null,
  members: {},
  code: null,
};

export function StoreProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null); // { uid, name, email, photo }
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState(null);

  const [storeId, setStoreId] = useState(null);
  const [store, setStore] = useState(DEFAULT_STORE);
  const [online, setOnline] = useState(false);
  const [connError, setConnError] = useState(null);

  const [categories, setCategories] = useState([]);
  const [records, setRecords] = useState([]);
  const [debts, setDebts] = useState([]);

  const unsubs = useRef([]);
  const authUidRef = useRef(null);
  const localRef = useRef({ categories: [], records: [], debts: [] });
  const demoMode = !isConfigured();

  // ---------- arranque ----------
  useEffect(() => {
    (async () => {
      if (demoMode) {
        // Modo demo: el usuario solo existe si ya pulsó "Entrar" (así se ve el login).
        const saved = await getItem(KEYS.demoUser, null);
        if (!saved) {
          setUser(null);
          setReady(true);
          return;
        }
        const u = saved;
        setUser(u);
        // Solo hay tienda si el usuario ya la creó (si no, se muestra el onboarding).
        const savedStore = await getItem(KEYS.localStore, null);
        const sid = await getItem(KEYS.storeId, null);
        if (savedStore && sid) {
          setStoreId(sid);
          setStore({ ...DEFAULT_STORE, ...savedStore, hostUid: u.uid });
        } else {
          setStoreId(null);
          setStore({ ...DEFAULT_STORE, hostUid: u.uid });
        }
        setReady(true);
        return;
      }

      const fb = initFirebase();
      if (!fb) {
        setConnError('No se pudo iniciar Firebase. Revisa src/firebaseConfig.js.');
        setReady(true);
        return;
      }
      const unsub = watchAuth(async (fbUser) => {
        const nextUid = fbUser?.uid || null;
        if (authUidRef.current && authUidRef.current !== nextUid) {
          setStoreId(null);
          setStore({ ...DEFAULT_STORE });
          setCategories([]);
          setRecords([]);
          setDebts([]);
          await removeItem(KEYS.storeId);
        }
        authUidRef.current = nextUid;
        if (!fbUser) {
          setUser(null);
          setStoreId(null);
          setStore({ ...DEFAULT_STORE });
          setCategories([]);
          setRecords([]);
          setDebts([]);
          setReady(true);
          return;
        }
        setUser({
          uid: fbUser.uid,
          name: fbUser.displayName || (fbUser.email || '').split('@')[0] || 'Usuario',
          email: fbUser.email || '',
          photo: fbUser.photoURL || null,
        });
        const sid = await getItem(KEYS.storeId, null);
        setStoreId(sid || null);
        setReady(true);
      });
      unsubs.current.push(unsub);
    })();

    return () => {
      unsubs.current.forEach((u) => u && u());
      unsubs.current = [];
    };
  }, [demoMode]);

  // ---------- suscripción a la tienda ----------
  useEffect(() => {
    if (!ready || !storeId) return;

    if (demoMode) {
      setOnline(false);
      (async () => {
        const c = await getItem(KEYS.localCategories, []);
        const r = await getItem(KEYS.localRecords, []);
        const d = await getItem(KEYS.localDebts, []);
        localRef.current = { categories: c, records: r, debts: d };
        setCategories(c);
        setRecords(r);
        setDebts(d);
      })();
      return;
    }

    const unsubStore = subscribeStore(
      storeId,
      (s) => {
        if (s) {
          setStore({ ...DEFAULT_STORE, ...s });
          setOnline(true);
          setConnError(null);
        } else {
          setStore(DEFAULT_STORE);
        }
      },
      (err) => {
        setOnline(false);
        setConnError(
          err?.code === 'permission-denied'
            ? 'Esta cuenta aún no está vinculada a la tienda. Únete otra vez con el código compartido por el anfitrión.'
            : 'Sin conexión con Firebase.'
        );
        if (err?.code === 'permission-denied') {
          setStoreId(null);
          removeItem(KEYS.storeId);
          setStore({ ...DEFAULT_STORE });
          setCategories([]);
          setRecords([]);
          setDebts([]);
        }
      }
    );

    const names = ['categories', 'records', 'debts'];
    const setters = { categories: setCategories, records: setRecords, debts: setDebts };
    const subs = names.map((name) =>
      subscribeCollection(
        storeId,
        name,
        (rows) => setters[name](rows),
        (err) => {
          if (err?.code === 'permission-denied') {
            setConnError('Firebase rechazó la lectura. Revisa las reglas de Firestore.');
          }
        }
      )
    );

    return () => {
      unsubStore();
      subs.forEach((u) => u && u());
    };
  }, [ready, storeId, demoMode]);

  // ---------- persistencia local (modo demo) ----------
  const persistLocal = useCallback(async (name, rows) => {
    localRef.current[name] = rows;
    const key =
      name === 'categories' ? KEYS.localCategories : name === 'records' ? KEYS.localRecords : KEYS.localDebts;
    await AsyncStorage.setItem(key, JSON.stringify(rows));
  }, []);

  const setLocal = useCallback((name, rows) => {
    if (name === 'categories') setCategories(rows);
    if (name === 'records') setRecords(rows);
    if (name === 'debts') setDebts(rows);
  }, []);

  // ---------- escritura genérica ----------
  const write = useCallback(
    async (name, action, payload) => {
      if (!demoMode && storeId) {
        try {
          if (action === 'add') return await addDocTo(storeId, name, payload);
          if (action === 'update') return await updateDocIn(storeId, name, payload.id, payload.data);
          if (action === 'delete') return await deleteDocIn(storeId, name, payload.id);
        } catch (e) {
          console.warn('write firebase failed', e);
          throw e;
        }
      }
      // Modo demo / respaldo local
      const rows = [...(localRef.current[name] || [])];
      if (action === 'add') {
        const row = { id: uid(), ...payload, createdAt: new Date().toISOString() };
        rows.unshift(row);
        await persistLocal(name, rows);
        setLocal(name, rows);
        return row.id;
      }
      if (action === 'update') {
        const idx = rows.findIndex((r) => r.id === payload.id);
        if (idx >= 0) rows[idx] = { ...rows[idx], ...payload.data };
        await persistLocal(name, rows);
        setLocal(name, rows);
        return payload.id;
      }
      if (action === 'delete') {
        const next = rows.filter((r) => r.id !== payload.id);
        await persistLocal(name, next);
        setLocal(name, next);
        return payload.id;
      }
    },
    [demoMode, storeId, persistLocal, setLocal]
  );

  // ---------- auth ----------
  const login = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      if (demoMode) {
        const saved = await getItem(KEYS.demoUser, null);
        const u = saved || {
          uid: `demo-${uid()}`,
          name: 'Dueño de la tienda',
          email: 'demo@local',
          photo: null,
          demo: true,
        };
        await setItem(KEYS.demoUser, u);
        setUser(u);
        const savedStore = await getItem(KEYS.localStore, null);
        const sid = await getItem(KEYS.storeId, null);
        if (savedStore && sid) {
          setStoreId(sid);
          setStore({ ...DEFAULT_STORE, ...savedStore, hostUid: u.uid });
        }
        return u;
      }
      const fbUser = await signInWithGoogle();
      return fbUser;
    } catch (e) {
      console.warn('login error', e);
      const msg =
        e?.code === 'auth/popup-closed-by-user'
          ? 'Cerraste la ventana de Google antes de terminar.'
          : e?.code === 'auth/unauthorized-domain'
          ? 'Este dominio no está autorizado en Firebase Authentication.'
          : e?.message || 'No se pudo iniciar sesión con Google.';
      setAuthError(msg);
      throw e;
    } finally {
      setAuthBusy(false);
    }
  }, [demoMode]);

  const logout = useCallback(async () => {
    if (demoMode) {
      await removeItem(KEYS.demoUser);
      setUser(null);
      return;
    }
    await fbLogout();
    await removeItem(KEYS.storeId);
    setUser(null);
    setStoreId(null);
    setStore({ ...DEFAULT_STORE });
    setCategories([]);
    setRecords([]);
    setDebts([]);
    localRef.current = { categories: [], records: [], debts: [] };
  }, [demoMode]);

  // ---------- tienda ----------
  const isHost = !!user && !!store.hostUid && user.uid === store.hostUid;

  // Crea la tienda: el usuario actual queda como anfitrión.
  const createNewStore = useCallback(
    async ({ name, accent, mode, logo, currency }) => {
      if (!user) throw new Error('Necesitas iniciar sesión.');
      const code = await makeStoreCode();
      const sid = demoMode ? `demo-${user.uid}` : `store_${code.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      const data = {
        name: name?.trim() || 'Mi Tienda',
        accent: accent || 'indigo',
        mode: mode || 'light',
        logo: logo || null,
        currency: currency || 'Bs',
        hostUid: user.uid,
        code,
        members: { [user.uid]: { name: user.name, email: user.email, role: 'host' } },
      };
      if (demoMode) {
        await setItem(KEYS.localStore, data);
        await setItem(KEYS.storeId, sid);
        setStore({ ...DEFAULT_STORE, ...data });
        setStoreId(sid);
        return sid;
      }
      await createStore(sid, data);
      await setItem(KEYS.storeId, sid);
      setCategories([]);
      setRecords([]);
      setDebts([]);
      setStoreId(sid);
      return sid;
    },
    [user, demoMode]
  );

  // Une a una tienda existente con su código.
  const joinStore = useCallback(
    async (code) => {
      if (!user) throw new Error('Necesitas iniciar sesión.');
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) throw new Error('Escribe el código de la tienda.');
      const sid = `store_${clean.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      if (demoMode) {
        throw new Error('En modo demo no hay tiendas compartidas. Configura Firebase para unirte a otra tienda.');
      }

      try {
        const existing = await joinStoreByCode(sid, clean, user);
        if (!existing) throw new Error('No existe ninguna tienda con ese código. Revísalo.');
      } catch (e) {
        if (e?.code === 'permission-denied') {
          throw new Error('El código no es válido o la tienda ya no está disponible. Revísalo.');
        }
        throw e;
      }
      await setItem(KEYS.storeId, sid);
      setCategories([]);
      setRecords([]);
      setDebts([]);
      setStoreId(sid);
      return sid;
    },
    [user, demoMode]
  );

  // Solo el anfitrión puede cambiar color, modo, nombre y logo.
  const updateStoreSettings = useCallback(
    async (patch) => {
      if (!isHost) throw new Error('Solo el anfitrión puede cambiar el diseño de la tienda.');
      const next = { ...store, ...patch };
      if (demoMode) {
        await setItem(KEYS.localStore, next);
        setStore(next);
        return;
      }
      await updateStore(storeId, patch);
      setStore(next);
    },
    [isHost, store, demoMode, storeId]
  );

  // ---------- API de datos ----------
  const api = useMemo(
    () => ({
      // categorías
      addCategory: (name) => write('categories', 'add', { name: String(name).trim() }),
      renameCategory: (id, name) => write('categories', 'update', { id, data: { name: String(name).trim() } }),
      deleteCategory: (id) => write('categories', 'delete', { id }),

      // registros: { categoryId, product, qty, total, date: 'YYYY-MM-DD' }
      addRecord: (r) => {
        const qty = num(r.qty);
        const unitPrice = roundMoney(r.unitPrice ?? r.price ?? (qty ? num(r.total) / qty : 0));
        return write('records', 'add', {
          categoryId: r.categoryId,
          product: String(r.product).trim(),
          qty,
          unitPrice,
          total: lineTotal(qty, unitPrice),
          date: r.date || todayKey(),
          recordedAt: r.recordedAt || new Date().toISOString(),
          by: user?.name || '',
        });
      },
      updateRecord: (id, data) => write('records', 'update', { id, data }),
      deleteRecord: (id) => write('records', 'delete', { id }),

      // deudas: { product, qty, total, person }
      addDebt: (d) => {
        const qty = num(d.qty);
        const unitPrice = roundMoney(d.unitPrice ?? d.price ?? (qty ? num(d.total) / qty : 0));
        return write('debts', 'add', {
          product: String(d.product).trim(),
          qty,
          unitPrice,
          total: lineTotal(qty, unitPrice),
          person: String(d.person || '').trim(),
          recordedAt: d.recordedAt || new Date().toISOString(),
        });
      },
      updateDebt: (id, data) => write('debts', 'update', { id, data }),
      deleteDebt: (id) => write('debts', 'delete', { id }),
    }),
    [write, user]
  );

  const value = {
    ready,
    demoMode,
    user,
    authBusy,
    authError,
    login,
    logout,
    storeId,
    store,
    isHost,
    online,
    connError,
    categories,
    records,
    debts,
    createNewStore,
    joinStore,
    updateStoreSettings,
    ...api,
  };

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}
