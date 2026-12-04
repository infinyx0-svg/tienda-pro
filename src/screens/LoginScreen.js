import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Button, Card, Field } from '../components/ui';
import { radius } from '../theme';

export default function LoginScreen() {
  const { login, authBusy, authError, demoMode } = useStore();
  const { theme } = useTheme();
  const [err, setErr] = useState(null);

  async function doLogin() {
    setErr(null);
    try {
      await login();
    } catch (e) {
      setErr(authError || e?.message || 'No se pudo iniciar sesión.');
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
    >
      <View style={{ alignItems: 'center', marginBottom: 28 }}>
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: 24,
            backgroundColor: theme.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 18,
          }}
        >
          <Text style={{ fontSize: 40 }}>🏪</Text>
        </View>
        <Text style={{ fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.6 }}>
          Tienda Pro
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: theme.textMuted,
            marginTop: 8,
            textAlign: 'center',
            lineHeight: 21,
            maxWidth: 300,
          }}
        >
          Registra tus ventas del día, controla tus deudas y comparte la tienda con tu familia.
        </Text>
      </View>

      <Card style={{ marginBottom: 16 }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text, marginBottom: 6 }}>
          Entrar a tu tienda
        </Text>
        <Text style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 19, marginBottom: 16 }}>
          Usa tu cuenta de Google. Todos los que entren con el mismo código de tienda ven los mismos datos al
          instante.
        </Text>

        <Button
          title={demoMode ? 'Entrar en modo demo' : 'Continuar con Google'}
          onPress={doLogin}
          loading={authBusy}
          size="lg"
          icon={demoMode ? '▶' : 'G'}
        />

        {err ? (
          <View
            style={{
              marginTop: 12,
              backgroundColor: theme.dangerSoft,
              padding: 11,
              borderRadius: radius.sm,
            }}
          >
            <Text style={{ fontSize: 12, color: theme.danger, lineHeight: 18 }}>{err}</Text>
          </View>
        ) : null}

        {demoMode ? (
          <View
            style={{
              marginTop: 14,
              backgroundColor: theme.warningSoft,
              padding: 11,
              borderRadius: radius.sm,
            }}
          >
            <Text style={{ fontSize: 11.5, color: theme.warning, lineHeight: 17 }}>
              Firebase no está configurado todavía. La app funciona en modo demo: los datos se guardan solo en
              este dispositivo. Para sincronizar entre teléfonos, rellena{' '}
              <Text style={{ fontWeight: '800' }}>src/firebaseConfig.js</Text>.
            </Text>
          </View>
        ) : null}
      </Card>

      <Text style={{ textAlign: 'center', fontSize: 11, color: theme.textFaint, lineHeight: 17 }}>
        Al entrar aceptas que los datos de tu tienda se guarden en tu proyecto de Firebase.
      </Text>
    </ScrollView>
  );
}
