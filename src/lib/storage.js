import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  firebase: '@tienda/firebaseConfig',
  storeId: '@tienda/storeId',
  storeName: '@tienda/storeName',
  currency: '@tienda/currency',
  localProducts: '@tienda/local/products',
  localSales: '@tienda/local/sales',
  localDebts: '@tienda/local/debts',
  authRequired: '@tienda/authRequired',
};

export async function getItem(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

export async function setItem(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export async function removeItem(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (e) {}
}

export { KEYS };
