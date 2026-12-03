import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Linking } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { colors, radius } from '../theme';
import { Card, Button, Field, Badge, Divider } from '../components/ui';
import { isConfigured } from '../lib/firebase';

export default function SettingsScreen() {
  const { config, storeId, storeName, currency, online, connError, saveConfig, saveStore, products, sales, debts } =
    useStore();

  const [apiKey, setApiKey] = useState(config?.apiKey || '');
  const [authDomain, setAuthDomain] = useState(config?.authDomain || '');
  const [projectId, setProjectId] = useState(config?.projectId || '');
  const [storageBucket, setStorageBucket] = useState(config?.storageBucket || '');
  const [senderId, setSenderId] = useState(config?.messagingSenderId || '');
  const [appId, setAppId] = useState(config?.appId || '');

  const [sName, setSName] = useState(storeName);
  const [sId, setSId] = useState(storeId);
  const [sCur, setSCur] = useState(currency);

  const [savingFb, setSavingFb] = useState(false);
  const [savingStore, setSavingStore] = useState(false);

  async function saveFirebase() {
    if (!apiKey.trim() || !projectId.trim() || !appId.trim()) {
      Alert.alert('Faltan datos', 'Como minimo necesitas apiKey, projectId y appId.');
      return;
    }
    setSavingFb(true);
    try {
      await saveConfig({
        apiKey: apiKey.trim(),
        authDomain: authDomain.trim(),
        projectId: projectId.trim(),
        storageBucket: storageBucket.trim(),
        messagingSenderId: senderId.trim(),
        appId: appId.trim(),
      });
      Alert.alert('Guardado', 'La app se reconectara a Firebase con la nueva configuracion.');
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar la configuracion.');
    } finally {
      setSavingFb(false);
    }
  }

  async function saveStoreInfo() {
    if (!sId.trim()) {
      Alert.alert('Falta el codigo', 'El codigo de tienda no puede estar vacio.');
      return;
    }
    setSavingStore(true);
    try {
      await saveStore(sId.trim(), sName.trim() || 'Mi Tienda', sCur.trim() || 'Bs');
      Alert.alert('Guardado', 'Los datos de la tienda se actualizaron.');
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar.');
    } finally {
      setSavingStore(false);
    }
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Card style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={styles.cardTitle}>Estado de la conexion</Text>
            <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 3 }}>
              {online ? 'Sincronizando en tiempo real' : 'Modo local (sin Firebase)'}
            </Text>
          </View>
          <Badge text={online ? 'En linea' : 'Local'} tone={online ? 'success' : 'warning'} />
        </View>
        {connError ? (
          <View style={{ marginTop: 10, backgroundColor: colors.dangerSoft, padding: 10, borderRadius: radius.sm }}>
            <Text style={{ fontSize: 12, color: colors.danger }}>{connError}</Text>
          </View>
        ) : null}
        <Divider style={{ marginVertical: 12 }} />
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.miniLabel}>PRODUCTOS</Text>
            <Text style={styles.miniValue}>{products.length}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.miniLabel}>VENTAS</Text>
            <Text style={styles.miniValue}>{sales.length}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.miniLabel}>DEUDAS</Text>
            <Text style={styles.miniValue}>{debts.length}</Text>
          </View>
        </View>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Text style={styles.cardTitle}>Datos de la tienda</Text>
        <Text style={styles.help}>
          El codigo de tienda es la clave compartida: todos los dispositivos con el mismo codigo ven los mismos datos.
        </Text>
        <View style={{ height: 12 }} />
        <Field label="NOMBRE DE LA TIENDA" value={sName} onChangeText={setSName} placeholder="Mi Tienda" />
        <Field label="CODIGO DE TIENDA" value={sId} onChangeText={setSId} placeholder="mi-tienda" />
        <Field label="SIMBOLO DE MONEDA" value={sCur} onChangeText={setSCur} placeholder="Bs" />
        <Button title="Guardar datos de la tienda" onPress={saveStoreInfo} loading={savingStore} />
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={styles.cardTitle}>Firebase</Text>
          <Badge
            text={isConfigured(config) ? 'Configurado' : 'Sin configurar'}
            tone={isConfigured(config) ? 'success' : 'warning'}
          />
        </View>
        <Text style={styles.help}>
          Pega aqui la configuracion de tu proyecto de Firebase. Sin esto, la app funciona en modo local (los datos
          quedan solo en este dispositivo).
        </Text>
        <View style={{ height: 12 }} />
        <Field label="API KEY" value={apiKey} onChangeText={setApiKey} placeholder="AIzaSy..." />
        <Field label="AUTH DOMAIN" value={authDomain} onChangeText={setAuthDomain} placeholder="mi-tienda.firebaseapp.com" />
        <Field label="PROJECT ID" value={projectId} onChangeText={setProjectId} placeholder="mi-tienda" />
        <Field label="STORAGE BUCKET" value={storageBucket} onChangeText={setStorageBucket} placeholder="mi-tienda.appspot.com" />
        <Field label="MESSAGING SENDER ID" value={senderId} onChangeText={setSenderId} placeholder="123456789" />
        <Field label="APP ID" value={appId} onChangeText={setAppId} placeholder="1:123456789:web:abc" />
        <Button title="Guardar y conectar" onPress={saveFirebase} loading={savingFb} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Ayuda</Text>
        <Text style={styles.help}>
          Para configurar Firebase necesitas crear un proyecto gratuito en console.firebase.google.com, activar
          Firestore y Authentication (Anonimo), y copiar los datos del SDK web.
        </Text>
        <View style={{ height: 10 }} />
        <Button
          title="Abrir consola de Firebase"
          variant="soft"
          onPress={() => Linking.openURL('https://console.firebase.google.com')}
        />
      </Card>

      <Text style={{ textAlign: 'center', fontSize: 11, color: colors.textFaint, marginTop: 20 }}>
        Tienda Pro v1.0.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  help: { fontSize: 12, color: colors.textMuted, lineHeight: 18, marginTop: 6 },
  miniLabel: { fontSize: 9, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.6 },
  miniValue: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 3 },
});
