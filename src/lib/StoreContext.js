import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KEYS, getItem, setItem } from './storage';
import { firebaseConfig as bundledConfig, defaultStoreId } from '../firebaseConfig';
import {
  initFirebase,
  isConfigured,
  ensureAuth,
  subscribeCollection,
  addDocTo,
  updateDocIn,
  deleteDocIn,
  setStoreMeta,
} from './firebase';
import { uid } from './format';

const StoreCtx = createContext(null);

const LOCAL_KEYS = {
  products: KEYS.localProducts,
  sales: KEYS.localSales,
  debts: KEYS.localDebts,
};

export function StoreProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState(bundledConfig);
  const [storeId, setStoreId] = useState(defaultStoreId);
  const [storeName, setStoreName] = useState('Mi Tienda');
  const [currency, setCurrency] = useState('Bs');
  const [online, setOnline] = useState(false);
  const [connError, setConnError] = useState(null);

  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [debts, setDebts] = useState([]);

  const unsubs = useRef([]);
  const localRef = useRef({ products: [], sales: [], debts: [] });

  // ---- carga inicial de preferencias ----
  useEffect(() => {
    (async () => {
      const savedCfg = await getItem(KEYS.firebase, null);
      const savedStore = await getItem(KEYS.storeId, defaultStoreId);
      const savedName = await getItem(KEYS.storeName, 'Mi Tienda');
      const savedCur = await getItem(KEYS.currency, 'Bs');
      const cfg = isConfigured(savedCfg) ? savedCfg : bundledConfig;
      setConfig(cfg);
      setStoreId(savedStore || defaultStoreId);
      setStoreName(savedName || 'Mi Tienda');
      setCurrency(savedCur || 'Bs');
      setReady(true);
    })();
  }, []);

  const persistLocal = useCallback(async (name, rows) => {
    localRef.current[name] = rows;
    await AsyncStorage.setItem(LOCAL_KEYS[name], JSON.stringify(rows));
  }, []);

  // ---- conexion: Firebase si hay config, si no local ----
  useEffect(() => {
    if (!ready) return;

    unsubs.current.forEach((u) => u && u());
    unsubs.current = [];

    const configured = isConfigured(config);

    if (!configured) {
      setOnline(false);
      setConnError(null);
      (async () => {
        const p = await getItem(LOCAL_KEYS.products, []);
        const s = await getItem(LOCAL_KEYS.sales, []);
        const d = await getItem(LOCAL_KEYS.debts, []);
        localRef.current = { products: p, sales: s, debts: d };
        setProducts(p);
        setSales(s);
        setDebts(d);
      })();
      return;
    }

    const fb = initFirebase(config);
    if (!fb) {
      setOnline(false);
      setConnError('No se pudo iniciar Firebase. Revisa la configuracion.');
      return;
    }

    let cancelled = false;
    (async () => {
      await ensureAuth();
      if (cancelled) return;
      setOnline(true);
      setConnError(null);

      const names = ['products', 'sales', 'debts'];
      names.forEach((name) => {
        const unsub = subscribeCollection(
          storeId,
          name,
          (rows) => {
            if (name === 'products') setProducts(rows);
            if (name === 'sales') setSales(rows);
            if (name === 'debts') setDebts(rows);
          },
          (err) => {
            setConnError(
              err?.code === 'permission-denied'
                ? 'Firebase rechazo la lectura. Revisa las reglas de Firestore.'
                : 'Sin conexion con Firebase. Se muestran los datos locales.'
            );
          }
        );
        unsubs.current.push(unsub);
      });
    })();

    return () => {
      cancelled = true;
      unsubs.current.forEach((u) => u && u());
      unsubs.current = [];
    };
  }, [ready, config, storeId]);

  // ---- API de escritura ----
  const write = useCallback(
    async (name, action, payload) => {
      const configured = isConfigured(config) && online;
      if (configured) {
        try {
          if (action === 'add') return await addDocTo(storeId, name, payload);
          if (action === 'update') return await updateDocIn(storeId, name, payload.id, payload.data);
          if (action === 'delete') return await deleteDocIn(storeId, name, payload.id);
        } catch (e) {
          console.warn('write firebase failed, fallback local', e);
        }
      }
      // Respaldo local
      const rows = [...(localRef.current[name] || [])];
      if (action === 'add') {
        const row = { id: uid(), ...payload, createdAt: new Date().toISOString() };
        rows.unshift(row);
        await persistLocal(name, rows);
        if (name === 'products') setProducts(rows);
        if (name === 'sales') setSales(rows);
        if (name === 'debts') setDebts(rows);
        return row.id;
      }
      if (action === 'update') {
        const idx = rows.findIndex((r) => r.id === payload.id);
        if (idx >= 0) rows[idx] = { ...rows[idx], ...payload.data };
        await persistLocal(name, rows);
        if (name === 'products') setProducts(rows);
        if (name === 'sales') setSales(rows);
        if (name === 'debts') setDebts(rows);
        return payload.id;
      }
      if (action === 'delete') {
        const next = rows.filter((r) => r.id !== payload.id);
        await persistLocal(name, next);
        if (name === 'products') setProducts(next);
        if (name === 'sales') setSales(next);
        if (name === 'debts') setDebts(next);
        return payload.id;
      }
    },
    [config, online, storeId, persistLocal]
  );

  const api = useMemo(
    () => ({
      // productos
      addProduct: (p) => write('products', 'add', p),
      updateProduct: (id, data) => write('products', 'update', { id, data }),
      deleteProduct: (id) => write('products', 'delete', { id }),
      // ventas
      addSale: (s) => write('sales', 'add', s),
      deleteSale: (id) => write('sales', 'delete', { id }),
      // deudas
      addDebt: (d) => write('debts', 'add', d),
      updateDebt: (id, data) => write('debts', 'update', { id, data }),
      deleteDebt: (id) => write('debts', 'delete', { id }),
      // ajustes
      saveConfig: async (cfg) => {
        await setItem(KEYS.firebase, cfg);
        setConfig(cfg);
      },
      saveStore: async (id, name, cur) => {
        await setItem(KEYS.storeId, id);
        await setItem(KEYS.storeName, name);
        await setItem(KEYS.currency, cur);
        setStoreId(id);
        setStoreName(name);
        setCurrency(cur);
        if (isConfigured(config)) {
          try {
            await setStoreMeta(id, { name, currency: cur });
          } catch (e) {}
        }
      },
    }),
    [write, config]
  );

  const value = {
    ready,
    config,
    storeId,
    storeName,
    currency,
    online,
    connError,
    products,
    sales,
    debts,
    ...api,
  };

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error('useStore debe usarse dentro de StoreProvider');
  return ctx;
}
