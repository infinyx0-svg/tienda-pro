import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, StatusBar, Platform } from 'react-native';
import { StoreProvider, useStore } from './src/lib/StoreContext';
import { colors, radius, shadow } from './src/theme';
import ProductsScreen from './src/screens/ProductsScreen';
import SalesScreen from './src/screens/SalesScreen';
import DebtsScreen from './src/screens/DebtsScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const TABS = [
  { key: 'products', label: 'Productos', icon: '\u{1F4E6}' },
  { key: 'sales', label: 'Ventas', icon: '\u{1F9FE}' },
  { key: 'debts', label: 'Deudas', icon: '\u{1F4B3}' },
  { key: 'settings', label: 'Ajustes', icon: '\u2699\uFE0F' },
];

function Shell() {
  const [tab, setTab] = useState('products');
  const { storeName, online, ready } = useStore();

  if (!ready) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ fontSize: 34, marginBottom: 10 }}>\u{1F3EA}</Text>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>Cargando Tienda Pro...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.surface} />

      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={styles.logo}>
            <Text style={{ fontSize: 17 }}>\u{1F3EA}</Text>
          </View>
          <View style={{ marginLeft: 10, flex: 1 }}>
            <Text style={styles.storeName} numberOfLines={1}>
              {storeName}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: online ? colors.success : colors.warning },
                ]}
              />
              <Text style={styles.statusText}>{online ? 'Sincronizado' : 'Modo local'}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'products' && <ProductsScreen />}
        {tab === 'sales' && <SalesScreen />}
        {tab === 'debts' && <DebtsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>

      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={styles.tabItem}>
              <View style={[styles.tabIconWrap, active && styles.tabIconActive]}>
                <Text style={{ fontSize: 17, opacity: active ? 1 : 0.55 }}>{t.icon}</Text>
              </View>
              <Text style={[styles.tabLabel, active && { color: colors.primary, fontWeight: '800' }]}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: { fontSize: 16, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  statusText: { fontSize: 11, color: colors.textMuted, fontWeight: '600' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 22 : 8,
    ...shadow.card,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabIconWrap: {
    width: 40,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: { backgroundColor: colors.primarySoft },
  tabLabel: { fontSize: 10.5, color: colors.textMuted, fontWeight: '600', marginTop: 2 },
});
