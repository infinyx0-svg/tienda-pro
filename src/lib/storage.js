import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  storeId: '@tienda/storeId',
  localStore: '@tienda/local/store',
  localCategories: '@tienda/local/categories',
  localRecords: '@tienda/local/records',
  localDebts: '@tienda/local/debts',
  demoUser: '@tienda/demoUser',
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
