import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, Image, Alert, Platform, Share } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Card, Button, Field, Badge, Divider, Segmented } from '../components/ui';
import { ACCENTS, ACCENT_KEYS, radius } from '../theme';
import { pickFromGallery, takePhoto } from '../lib/images';
import { money, num } from '../lib/format';

export default function SettingsScreen() {
  const {
    user,
    store,
    isHost,
    demoMode,
    online,
    connError,
    logout,
    updateStoreSettings,
    records,
    debts,
    categories,
  } = useStore();
  const { theme } = useTheme();

  const [name, setName] = useState(store.name || '');
  const [currency, setCurrency] = useState(store.currency || 'Bs');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  const totalRecords = records.length;
  const totalDebts = debts.reduce((a, d) => a + num(d.total), 0);

  async function saveInfo() {
    setErr(null);
    setBusy(true);
    try {
      await updateStoreSettings({ name: name.trim() || 'Mi Tienda', currency: currency.trim() || 'Bs' });
      Alert.alert('Guardado', 'Los datos de la tienda se actualizaron.');
    } catch (e) {
      setErr(e?.message || 'No se pudo guardar.');
    } finally {
      setBusy(false);
    }
  }

  async function setAccent(k) {
    try {
      await updateStoreSettings({ accent: k });
    } catch (e) {
      Alert.alert('Solo el anfitrión', e?.message || 'No puedes cambiar el diseño.');
    }
  }

  async function setMode(m) {
    try {
      await updateStoreSettings({ mode: m });
    } catch (e) {
      Alert.alert('Solo el anfitrión', e?.message || 'No puedes cambiar el modo.');
    }
  }

  async function changeLogo(fromCamera) {
    if (!isHost) {
      Alert.alert('Solo el anfitrión', 'Solo el dueño de la tienda puede cambiar el logo.');
      return;
    }
    const res = fromCamera ? await takePhoto({ square: true }) : await pickFromGallery({ square: true });
    if (res?.error) {
      if (Platform.OS === 'web') setErr(res.error);
      else Alert.alert('No se pudo cargar la foto', res.error);
      return;
    }
    if (res?.dataUri) {
      try {
        await updateStoreSettings({ logo: res.dataUri });
      } catch (e) {
        Alert.alert('Error', e?.message || 'No se pudo guardar el logo.');
      }
    }
  }

  async function shareCode() {
    const code = store.code || '—';
    const msg = `Únete a mi tienda "${store.name}" en Tienda Pro. Código: ${code}`;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({ text: msg });
        else {
          await navigator.clipboard.writeText(code);
          Alert.alert('Copiado', `Código ${code} copiado al portapapeles.`);
        }
        return;
      }
      await Share.share({ message: msg });
    } catch (e) {}
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* Cuenta */}
      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: theme.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {user?.photo ? (
              <Image source={{ uri: user.photo }} style={{ width: 48, height: 48 }} />
            ) : (
              <Text style={{ fontSize: 18, fontWeight: '800', color: theme.primary }}>
                {(user?.name || '?').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }} numberOfLines={1}>
              {user?.name || 'Usuario'}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 2 }} numberOfLines={1}>
              {user?.email || ''}
            </Text>
          </View>
          <Badge text={isHost ? 'Anfitrión' : 'Miembro'} tone={isHost ? 'primary' : 'neutral'} />
        </View>

        <Divider style={{ marginVertical: 12 }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>Estado</Text>
            <Text style={{ fontSize: 12.5, color: theme.text, marginTop: 2 }}>
              {demoMode ? 'Modo demo (solo este teléfono)' : online ? 'Sincronizado en tiempo real' : 'Sin conexión'}
            </Text>
          </View>
          <Badge
            text={demoMode ? '● Demo' : online ? '● En línea' : '● Offline'}
            tone={demoMode ? 'warning' : online ? 'success' : 'warning'}
          />
        </View>

        {connError ? (
          <View style={{ marginTop: 10, backgroundColor: theme.dangerSoft, padding: 10, borderRadius: radius.sm }}>
            <Text style={{ fontSize: 11.5, color: theme.danger, lineHeight: 17 }}>{connError}</Text>
          </View>
        ) : null}
      </Card>

      {/* Código de tienda */}
      <Card style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 4 }}>
          Código de la tienda
        </Text>
        <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 18, marginBottom: 12 }}>
          Comparte este código con tu familia. Todos los que lo usen verán los mismos registros y deudas al
          instante.
        </Text>
        <View
          style={{
            backgroundColor: theme.primarySoft,
            borderRadius: radius.md,
            paddingVertical: 16,
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <Text style={{ fontSize: 22, fontWeight: '800', color: theme.primary, letterSpacing: 2 }}>
            {store.code || '—'}
          </Text>
        </View>
        <Button title="Compartir código" variant="soft" onPress={shareCode} />
      </Card>

      {/* Datos de la tienda */}
      <Card style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 12 }}>
          Datos de la tienda
        </Text>
        <Field label="NOMBRE" value={name} onChangeText={setName} placeholder="Mi Tienda" />
        <Field label="SÍMBOLO DE MONEDA" value={currency} onChangeText={setCurrency} placeholder="Bs" />
        {err ? (
          <View style={{ backgroundColor: theme.dangerSoft, padding: 10, borderRadius: radius.sm, marginBottom: 10 }}>
            <Text style={{ fontSize: 11.5, color: theme.danger }}>{err}</Text>
          </View>
        ) : null}
        <Button title="Guardar datos" onPress={saveInfo} loading={busy} />
      </Card>

      {/* Diseño — solo anfitrión */}
      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text }}>Diseño de la tienda</Text>
          {!isHost ? <Badge text="Solo anfitrión" tone="warning" /> : null}
        </View>
        <Text style={{ fontSize: 12, color: theme.textMuted, lineHeight: 18, marginTop: 4, marginBottom: 14 }}>
          {isHost
            ? 'Elige el color de los iconos y el modo claro u oscuro. Se aplica a todos los teléfonos.'
            : 'Solo el dueño de la tienda puede cambiar el color y el modo.'}
        </Text>

        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>LOGO</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 15,
              backgroundColor: theme.surfaceAlt,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {store.logo ? (
              <Image source={{ uri: store.logo }} style={{ width: 60, height: 60 }} />
            ) : (
              <Text style={{ fontSize: 22 }}>🏪</Text>
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Button
              title="Cambiar logo"
              size="sm"
              variant="soft"
              onPress={() => changeLogo(false)}
              disabled={!isHost}
            />
            <View style={{ height: 8 }} />
            <Button
              title="Tomar foto"
              size="sm"
              variant="outline"
              onPress={() => changeLogo(true)}
              disabled={!isHost}
            />
          </View>
        </View>

        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>
          COLOR DE ICONOS
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 16 }}>
          {ACCENT_KEYS.map((k) => {
            const a = ACCENTS[k];
            const active = store.accent === k;
            return (
              <Pressable
                key={k}
                onPress={() => setAccent(k)}
                disabled={!isHost}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: a.main,
                  marginRight: 9,
                  marginBottom: 9,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: active ? 3 : 0,
                  borderColor: theme.text,
                  opacity: isHost ? 1 : 0.45,
                }}
              >
                {active ? <Text style={{ color: '#fff', fontWeight: '800' }}>✓</Text> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>MODO</Text>
        <View style={{ opacity: isHost ? 1 : 0.5 }}>
          <Segmented
            options={[
              { key: 'light', label: '☀  Claro' },
              { key: 'dark', label: '🌙  Oscuro' },
            ]}
            value={store.mode || 'light'}
            onChange={(m) => isHost && setMode(m)}
          />
        </View>
      </Card>

      {/* Resumen */}
      <Card style={{ marginBottom: 14 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginBottom: 12 }}>Resumen</Text>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 9, fontWeight: '800', color: theme.textMuted, letterSpacing: 0.6 }}>
              CATEGORÍAS
            </Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 3 }}>
              {categories.length}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 9, fontWeight: '800', color: theme.textMuted, letterSpacing: 0.6 }}>
              REGISTROS
            </Text>
            <Text style={{ fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 3 }}>{totalRecords}</Text>
          </View>
          <View style={{ flex: 1.3 }}>
            <Text style={{ fontSize: 9, fontWeight: '800', color: theme.textMuted, letterSpacing: 0.6 }}>
              DEUDAS
            </Text>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.text, marginTop: 3 }} numberOfLines={1} adjustsFontSizeToFit>
              {money(totalDebts, store.currency)}
            </Text>
          </View>
        </View>
      </Card>

      <Button title="Cerrar sesión" variant="outline" onPress={logout} />

      <Text style={{ textAlign: 'center', fontSize: 11, color: theme.textFaint, marginTop: 20 }}>
        Tienda Pro v2.1.0
      </Text>
    </ScrollView>
  );
}
