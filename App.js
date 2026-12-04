import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, SafeAreaView, StatusBar, Platform, Image } from 'react-native';
import { StoreProvider, useStore } from './src/lib/StoreContext';
import { ThemeProvider, useTheme } from './src/lib/ThemeContext';
import { radius } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import DayScreen from './src/screens/DayScreen';
import CalendarScreen from './src/screens/CalendarScreen';
import DebtsScreen from './src/screens/DebtsScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const TABS = [
  { key: 'day', label: 'Hoy', icon: '🧾' },
  { key: 'calendar', label: 'Calendario', icon: '📅' },
  { key: 'debts', label: 'Deudas', icon: '💳' },
  { key: 'settings', label: 'Ajustes', icon: '⚙️' },
];

function Shell() {
  const { ready, user, storeId, store, demoMode } = useStore();
  const { theme, shadow } = useTheme();
  const [tab, setTab] = useState('day');

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 34, marginBottom: 10 }}>🏪</Text>
        <Text style={{ fontSize: 15, fontWeight: '700', color: theme.text }}>Cargando Tienda Pro…</Text>
      </View>
    );
  }

  if (!user) return <LoginScreen />;
  if (!storeId) return <OnboardingScreen />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.statusBar === 'dark' ? 'dark-content' : 'light-content'} backgroundColor={theme.surface} />

      {/* Header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: theme.surface,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: theme.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {store.logo ? (
            <Image source={{ uri: store.logo }} style={{ width: 40, height: 40 }} />
          ) : (
            <Text style={{ fontSize: 18 }}>🏪</Text>
          )}
        </View>
        <View style={{ marginLeft: 10, flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text, letterSpacing: -0.2 }} numberOfLines={1}>
            {store.name || 'Mi Tienda'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
            <View
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                marginRight: 5,
                backgroundColor: demoMode ? theme.warning : theme.success,
              }}
            />
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>
              {demoMode ? 'Modo demo' : 'Sincronizado'}
            </Text>
          </View>
        </View>
      </View>

      {/* Contenido */}
      <View style={{ flex: 1 }}>
        {tab === 'day' && <DayScreen onOpenCalendar={() => setTab('calendar')} />}
        {tab === 'calendar' && <CalendarScreen />}
        {tab === 'debts' && <DebtsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </View>

      {/* Tab bar */}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: theme.surface,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 22 : 8,
          ...shadow.card,
        }}
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View
                style={{
                  width: 40,
                  height: 26,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: active ? theme.primarySoft : 'transparent',
                }}
              >
                <Text style={{ fontSize: 17, opacity: active ? 1 : 0.55 }}>{t.icon}</Text>
              </View>
              <Text
                style={{
                  fontSize: 10.5,
                  color: active ? theme.primary : theme.textMuted,
                  fontWeight: active ? '800' : '600',
                  marginTop: 2,
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

// Puente: lee el tema del store y lo publica al ThemeProvider
function Themed() {
  const { store } = useStore();
  return (
    <ThemeProvider accentKey={store.accent || 'indigo'} mode={store.mode || 'light'}>
      <Shell />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Themed />
    </StoreProvider>
  );
}
