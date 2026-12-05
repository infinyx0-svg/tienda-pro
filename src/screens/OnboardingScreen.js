import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Image, Alert, Platform } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Button, Card, Field, Segmented } from '../components/ui';
import { ACCENTS, ACCENT_KEYS, radius } from '../theme';
import { pickFromGallery, takePhoto } from '../lib/images';

export default function OnboardingScreen() {
  const { createNewStore, joinStore, user, demoMode } = useStore();
  const { theme } = useTheme();

  const [tab, setTab] = useState('create');
  const [name, setName] = useState('');
  const [accent, setAccent] = useState('indigo');
  const [mode, setMode] = useState('light');
  const [logo, setLogo] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function pickLogo(fromCamera) {
    const res = fromCamera ? await takePhoto({ square: true }) : await pickFromGallery({ square: true });
    if (res?.error) {
      if (Platform.OS === 'web') setErr(res.error);
      else Alert.alert('No se pudo cargar la foto', res.error);
      return;
    }
    if (res?.dataUri) setLogo(res.dataUri);
  }

  async function doCreate() {
    setErr(null);
    if (!name.trim()) {
      setErr('Ponle un nombre a tu tienda.');
      return;
    }
    setBusy(true);
    try {
      await createNewStore({ name, accent, mode, logo });
    } catch (e) {
      setErr(e?.message || 'No se pudo crear la tienda.');
    } finally {
      setBusy(false);
    }
  }

  async function doJoin() {
    setErr(null);
    setBusy(true);
    try {
      await joinStore(code);
    } catch (e) {
      setErr(e?.message || 'No se pudo unir a la tienda.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
    >
      <Text style={{ fontSize: 24, fontWeight: '800', color: theme.text, letterSpacing: -0.5 }}>
        Hola, {user?.name?.split(' ')[0] || 'bienvenido'}
      </Text>
      <Text style={{ fontSize: 13.5, color: theme.textMuted, marginTop: 6, marginBottom: 20, lineHeight: 20 }}>
        Vamos a preparar tu tienda. Si ya tienes una creada, únete con su código.
      </Text>

      <View style={{ marginBottom: 18 }}>
        <Segmented
          options={[
            { key: 'create', label: 'Crear tienda' },
            { key: 'join', label: 'Unirme' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>

      {tab === 'create' ? (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 14 }}>
              1. Nombre de la tienda
            </Text>
            <Field
              label="NOMBRE"
              value={name}
              onChangeText={setName}
              placeholder="Ej: Bodega Doña Rosa"
              autoFocus
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>
              LOGO (OPCIONAL)
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: theme.surfaceAlt,
                  borderWidth: 1,
                  borderColor: theme.border,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {logo ? (
                  <Image source={{ uri: logo }} style={{ width: 64, height: 64 }} />
                ) : (
                  <Text style={{ fontSize: 24 }}>🏪</Text>
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Button title="Elegir de galería" size="sm" variant="soft" onPress={() => pickLogo(false)} />
                <View style={{ height: 8 }} />
                <Button title="Tomar foto" size="sm" variant="outline" onPress={() => pickLogo(true)} />
              </View>
            </View>
          </Card>

          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 4 }}>
              2. Diseño de la tienda
            </Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 14, lineHeight: 18 }}>
              Elige el color de los iconos y si prefieres modo claro u oscuro. Después solo el anfitrión podrá
              cambiarlo.
            </Text>

            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>
              COLOR
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
              {ACCENT_KEYS.map((k) => {
                const a = ACCENTS[k];
                const active = accent === k;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setAccent(k)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: a.main,
                      marginRight: 10,
                      marginBottom: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: active ? 3 : 0,
                      borderColor: theme.text,
                    }}
                  >
                    {active ? <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text> : null}
                  </Pressable>
                );
              })}
            </View>

            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>
              MODO
            </Text>
            <Segmented
              options={[
                { key: 'light', label: '☀  Claro' },
                { key: 'dark', label: '🌙  Oscuro' },
              ]}
              value={mode}
              onChange={setMode}
            />
          </Card>

          {err ? (
            <View style={{ backgroundColor: theme.dangerSoft, padding: 12, borderRadius: radius.sm, marginBottom: 14 }}>
              <Text style={{ fontSize: 12.5, color: theme.danger, lineHeight: 18 }}>{err}</Text>
            </View>
          ) : null}

          <Button title="Crear mi tienda" onPress={doCreate} loading={busy} size="lg" />
        </>
      ) : (
        <>
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 6 }}>
              Código de la tienda
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.textMuted, lineHeight: 19, marginBottom: 14 }}>
              Pídeselo al dueño de la tienda. Se ve en Ajustes, con la forma{' '}
              <Text style={{ fontWeight: '800' }}>TIENDA-XXXXXX</Text>.
            </Text>
            <Field
              label="CÓDIGO"
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder="TIENDA-AB12CD"
              autoFocus
            />
            {demoMode ? (
              <View style={{ backgroundColor: theme.warningSoft, padding: 11, borderRadius: radius.sm }}>
                <Text style={{ fontSize: 11.5, color: theme.warning, lineHeight: 17 }}>
                  En modo demo no hay tiendas compartidas. Configura Firebase para unirte a la tienda de otro
                  teléfono.
                </Text>
              </View>
            ) : null}
          </Card>

          {err ? (
            <View style={{ backgroundColor: theme.dangerSoft, padding: 12, borderRadius: radius.sm, marginBottom: 14 }}>
              <Text style={{ fontSize: 12.5, color: theme.danger, lineHeight: 18 }}>{err}</Text>
            </View>
          ) : null}

          <Button title="Unirme a la tienda" onPress={doJoin} loading={busy} size="lg" />
        </>
      )}
    </ScrollView>
  );
}
