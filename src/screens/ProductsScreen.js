import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Pressable,
  Alert,
  Platform,
} from 'react-native';
import { useStore } from '../lib/StoreContext';
import { colors, radius, shadow } from '../theme';
import { Card, Button, Field, Badge, EmptyState, Sheet, Divider } from '../components/ui';
import { money, num } from '../lib/format';
import { pickProductImage, takeProductPhoto } from '../lib/images';

export default function ProductsScreen() {
  const { products, addProduct, updateProduct, deleteProduct, currency } = useStore();
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [photo, setPhoto] = useState(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => (p.name || '').toLowerCase().includes(q));
  }, [products, search]);

  const totalValue = useMemo(
    () => products.reduce((acc, p) => acc + num(p.price) * num(p.stock), 0),
    [products]
  );
  const lowStock = useMemo(() => products.filter((p) => num(p.stock) <= 3).length, [products]);

  function openNew() {
    setEditing(null);
    setName('');
    setPrice('');
    setStock('');
    setPhoto(null);
    setSheet(true);
  }

  function openEdit(p) {
    setEditing(p);
    setName(p.name || '');
    setPrice(String(p.price ?? ''));
    setStock(String(p.stock ?? ''));
    setPhoto(p.photo || null);
    setSheet(true);
  }

  async function choosePhoto(fromCamera) {
    const res = fromCamera ? await takeProductPhoto() : await pickProductImage();
    if (res?.error) {
      Alert.alert('Aviso', res.error);
      return;
    }
    if (res?.dataUri) setPhoto(res.dataUri);
  }

  async function save() {
    if (!name.trim()) {
      Alert.alert('Falta el nombre', 'Escribe el nombre del producto.');
      return;
    }
    setSaving(true);
    const data = {
      name: name.trim(),
      price: num(price),
      stock: num(stock),
      photo: photo || null,
    };
    try {
      if (editing) await updateProduct(editing.id, data);
      else await addProduct(data);
      setSheet(false);
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(p) {
    const doDelete = () => deleteProduct(p.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`Eliminar "${p.name}"?`)) doDelete();
      return;
    }
    Alert.alert('Eliminar producto', `Seguro que quieres eliminar "${p.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doDelete },
    ]);
  }

  return (
    <View style={styles.root}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListHeaderComponent={
          <View>
            <View style={styles.statsRow}>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>PRODUCTOS</Text>
                <Text style={styles.statValue}>{products.length}</Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>VALOR INVENTARIO</Text>
                <Text style={[styles.statValue, { fontSize: 16 }]} numberOfLines={1} adjustsFontSizeToFit>
                  {money(totalValue, currency)}
                </Text>
              </Card>
              <Card style={styles.statCard}>
                <Text style={styles.statLabel}>STOCK BAJO</Text>
                <Text style={[styles.statValue, { color: lowStock ? colors.warning : colors.text }]}>
                  {lowStock}
                </Text>
              </Card>
            </View>

            <View style={styles.searchWrap}>
              <Text style={{ fontSize: 15, color: colors.textFaint, marginRight: 8 }}>\u{1F50D}</Text>
              <Field
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar producto..."
                style={{ flex: 1, marginBottom: 0 }}
              />
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.sectionTitle}>Inventario</Text>
              <Button title="Nuevo" size="sm" onPress={openNew} icon="\uFF0B" />
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="\u{1F4E6}"
            title={search ? 'Sin resultados' : 'Aun no hay productos'}
            subtitle={
              search
                ? 'Prueba con otro nombre.'
                : 'Agrega tu primer producto con nombre, precio, stock y foto.'
            }
            action={!search ? <Button title="Agregar producto" onPress={openNew} /> : null}
          />
        }
        renderItem={({ item }) => {
          const stockN = num(item.stock);
          const tone = stockN <= 0 ? 'danger' : stockN <= 3 ? 'warning' : 'success';
          const label = stockN <= 0 ? 'Agotado' : `${stockN} en stock`;
          return (
            <Pressable onPress={() => openEdit(item)} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
              <Card style={styles.row}>
                {item.photo ? (
                  <Image source={{ uri: item.photo }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbEmpty]}>
                    <Text style={{ fontSize: 22 }}>\u{1F4E6}</Text>
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.rowPrice}>{money(item.price, currency)}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 6 }}>
                    <Badge text={label} tone={tone} />
                  </View>
                </View>
                <Pressable onPress={() => confirmDelete(item)} hitSlop={10} style={styles.trash}>
                  <Text style={{ fontSize: 16 }}>\u{1F5D1}\uFE0F</Text>
                </Pressable>
              </Card>
            </Pressable>
          );
        }}
      />

      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        footer={
          <Button
            title={editing ? 'Guardar cambios' : 'Agregar producto'}
            onPress={save}
            loading={saving}
            size="lg"
          />
        }
      >
        <View style={{ alignItems: 'center', marginBottom: 18 }}>
          <Pressable onPress={() => choosePhoto(false)} style={styles.photoBox}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photoImg} />
            ) : (
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 30 }}>\u{1F4F7}</Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 6, fontWeight: '600' }}>
                  Agregar foto
                </Text>
              </View>
            )}
          </Pressable>
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <Button title="Galeria" size="sm" variant="soft" onPress={() => choosePhoto(false)} />
            <View style={{ width: 8 }} />
            <Button title="Camara" size="sm" variant="soft" onPress={() => choosePhoto(true)} />
            {photo ? (
              <>
                <View style={{ width: 8 }} />
                <Button title="Quitar" size="sm" variant="outline" onPress={() => setPhoto(null)} />
              </>
            ) : null}
          </View>
        </View>

        <Field label="NOMBRE DEL PRODUCTO" value={name} onChangeText={setName} placeholder="Ej: Harina PAN 1kg" />
        <View style={{ flexDirection: 'row' }}>
          <Field
            label={`PRECIO (${currency})`}
            value={price}
            onChangeText={setPrice}
            placeholder="0.00"
            keyboardType="decimal-pad"
            style={{ flex: 1, marginRight: 10 }}
          />
          <Field
            label="CANTIDAD EN STOCK"
            value={stock}
            onChangeText={setStock}
            placeholder="0"
            keyboardType="number-pad"
            style={{ flex: 1 }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  statsRow: { flexDirection: 'row', marginBottom: 14 },
  statCard: { flex: 1, padding: 12, marginRight: 8 },
  statLabel: { fontSize: 9, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.5 },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 5 },
  searchWrap: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, padding: 12 },
  thumb: { width: 58, height: 58, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  rowPrice: { fontSize: 14, fontWeight: '700', color: colors.primary, marginTop: 2 },
  trash: { padding: 8 },
  photoBox: {
    width: 120,
    height: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoImg: { width: '100%', height: '100%' },
});
