import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useStore } from '../lib/StoreContext';
import { colors, radius } from '../theme';
import { Card, Button, Field, Badge, EmptyState, Sheet, Divider } from '../components/ui';
import { money, num, dateLabel } from '../lib/format';
import { buildInvoiceHTML } from '../lib/invoice';

export default function SalesScreen() {
  const { products, sales, addSale, deleteSale, currency, storeName, updateProduct } = useStore();

  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [qtyFor, setQtyFor] = useState(null);
  const [qtyText, setQtyText] = useState('1');
  const [saving, setSaving] = useState(false);
  const [lastSale, setLastSale] = useState(null);

  const total = useMemo(() => cart.reduce((a, i) => a + i.qty * i.price, 0), [cart]);
  const itemCount = useMemo(() => cart.reduce((a, i) => a + i.qty, 0), [cart]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => (p.name || '').toLowerCase().includes(q));
  }, [products, search]);

  function addToCart(p) {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        { productId: p.id, name: p.name, price: num(p.price), qty: 1, photo: p.photo || null },
      ];
    });
  }

  function changeQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function removeItem(productId) {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }

  function openQty(item) {
    setQtyFor(item);
    setQtyText(String(item.qty));
  }

  function applyQty() {
    const n = Math.max(1, Math.floor(num(qtyText)));
    setCart((prev) => prev.map((i) => (i.productId === qtyFor.productId ? { ...i, qty: n } : i)));
    setQtyFor(null);
  }

  async function confirmSale() {
    if (!cart.length) {
      Alert.alert('Carrito vacio', 'Agrega al menos un producto a la venta.');
      return;
    }
    setSaving(true);
    const now = new Date();
    const year = now.getFullYear();
    // Correlativo real: el mayor `seq` del anio + 1
    const maxSeq = sales.reduce((acc, s) => {
      if (Number(s.year) === year && Number(s.seq) > acc) return Number(s.seq);
      return acc;
    }, 0);
    const sale = {
      items: cart.map((i) => ({
        productId: i.productId,
        name: i.name,
        price: i.price,
        qty: i.qty,
        subtotal: i.price * i.qty,
      })),
      total,
      customer: customer.trim() || 'Consumidor final',
      itemCount,
      year,
      seq: maxSeq + 1,
      invoiceNo: `${year}-${String(maxSeq + 1).padStart(4, '0')}`,
    };
    try {
      await addSale(sale);
      // Descontar stock
      for (const it of cart) {
        const p = products.find((x) => x.id === it.productId);
        if (p) {
          const newStock = Math.max(0, num(p.stock) - it.qty);
          try {
            await updateProduct(p.id, { stock: newStock });
          } catch (e) {}
        }
      }
      setLastSale({ ...sale, createdAt: new Date().toISOString() });
      setCart([]);
      setCustomer('');
    } catch (e) {
      Alert.alert('Error', 'No se pudo registrar la venta.');
    } finally {
      setSaving(false);
    }
  }

  async function printInvoice(sale) {
    const html = buildInvoiceHTML({
      sale,
      storeName,
      currency,
      invoiceNumber: invoiceNumberFor(sale),
    });
    try {
      if (Platform.OS === 'web') {
        const w = window.open('', '_blank');
        if (w) {
          w.document.write(html);
          w.document.close();
          w.focus();
          setTimeout(() => w.print(), 400);
        }
        return;
      }
      await Print.printAsync({ html });
    } catch (e) {
      Alert.alert('No se pudo imprimir', 'Revisa que haya una impresora o servicio de impresion disponible.');
    }
  }

  async function shareInvoice(sale) {
    const html = buildInvoiceHTML({
      sale,
      storeName,
      currency,
      invoiceNumber: invoiceNumberFor(sale),
    });
    try {
      if (Platform.OS === 'web') {
        await printInvoice(sale);
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Compartir factura',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert('Listo', `Factura guardada en: ${uri}`);
      }
    } catch (e) {
      Alert.alert('Error', 'No se pudo generar el PDF.');
    }
  }

  // Numero de factura estable: se guarda al crear la venta (sale.invoiceNo).
  // Para ventas antiguas sin numero, se deriva de su posicion cronologica.
  function invoiceNumberFor(sale) {
    if (!sale) return '';
    if (sale.invoiceNo) return sale.invoiceNo;
    const d = sale.createdAt?.toDate ? sale.createdAt.toDate() : new Date(sale.createdAt || Date.now());
    const y = isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
    const sameYear = sales
      .filter((s) => {
        const sd = s.createdAt?.toDate ? s.createdAt.toDate() : new Date(s.createdAt || 0);
        return !isNaN(sd.getTime()) && sd.getFullYear() === y;
      })
      .sort((a, b) => {
        const ad = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0);
        const bd = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt || 0);
        return ad - bd;
      });
    const idx = sameYear.findIndex((s) => s.id === sale.id);
    const seq = String((idx >= 0 ? idx : sameYear.length) + 1).padStart(4, '0');
    return `${y}-${seq}`;
  }

  function confirmDeleteSale(s) {
    const doDelete = () => deleteSale(s.id);
    if (Platform.OS === 'web') {
      if (window.confirm('Eliminar esta venta del historial?')) doDelete();
      return;
    }
    Alert.alert('Eliminar venta', 'Eliminar esta venta del historial?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doDelete },
    ]);
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Card style={{ marginBottom: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.cardTitle}>Venta actual</Text>
            {cart.length ? <Badge text={`${itemCount} art.`} tone="primary" /> : null}
          </View>

          {cart.length === 0 ? (
            <View style={{ paddingVertical: 22, alignItems: 'center' }}>
              <Text style={{ fontSize: 30, marginBottom: 8 }}>\u{1F6D2}</Text>
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center' }}>
                El carrito esta vacio. Agrega productos para armar la venta.
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 12 }}>
              {cart.map((item) => (
                <View key={item.productId} style={styles.cartRow}>
                  {item.photo ? (
                    <Image source={{ uri: item.photo }} style={styles.cartThumb} />
                  ) : (
                    <View style={[styles.cartThumb, styles.cartThumbEmpty]}>
                      <Text style={{ fontSize: 14 }}>\u{1F4E6}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                      {money(item.price, currency)} x {item.qty} ={' '}
                      <Text style={{ fontWeight: '700', color: colors.text }}>
                        {money(item.price * item.qty, currency)}
                      </Text>
                    </Text>
                  </View>
                  <View style={styles.qtyBox}>
                    <Pressable onPress={() => changeQty(item.productId, -1)} style={styles.qtyBtn}>
                      <Text style={styles.qtyBtnText}>-</Text>
                    </Pressable>
                    <Pressable onPress={() => openQty(item)} style={styles.qtyVal}>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>{item.qty}</Text>
                    </Pressable>
                    <Pressable onPress={() => changeQty(item.productId, 1)} style={styles.qtyBtn}>
                      <Text style={styles.qtyBtnText}>+</Text>
                    </Pressable>
                  </View>
                  <Pressable onPress={() => removeItem(item.productId)} hitSlop={8} style={{ padding: 6 }}>
                    <Text style={{ fontSize: 14 }}>\u2715</Text>
                  </Pressable>
                </View>
              ))}

              <Divider style={{ marginVertical: 12 }} />

              <Field
                label="CLIENTE (OPCIONAL)"
                value={customer}
                onChangeText={setCustomer}
                placeholder="Consumidor final"
              />

              <View style={styles.totalRow}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textMuted }}>TOTAL</Text>
                <Text style={styles.totalValue}>{money(total, currency)}</Text>
              </View>

              <Button
                title="Registrar venta"
                onPress={confirmSale}
                loading={saving}
                size="lg"
                style={{ marginTop: 12 }}
              />
            </View>
          )}

          <Button
            title="Agregar productos"
            variant="soft"
            onPress={() => setPickerOpen(true)}
            style={{ marginTop: 12 }}
          />
        </Card>

        <Text style={styles.sectionTitle}>Historial de ventas</Text>
        {sales.length === 0 ? (
          <EmptyState icon="\u{1F9FE}" title="Sin ventas registradas" subtitle="Cuando registres una venta aparecera aqui con su factura." />
        ) : (
          sales.map((s) => (
            <Card key={s.id} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }}>
                    {money(s.total, currency)}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 3 }}>
                    {s.customer || 'Consumidor final'} - {dateLabel(s.createdAt)}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textFaint, marginTop: 2 }}>
                    {(s.items || []).length} producto(s) - N {invoiceNumberFor(s)}
                  </Text>
                </View>
                <Pressable onPress={() => confirmDeleteSale(s)} hitSlop={8} style={{ padding: 6 }}>
                  <Text style={{ fontSize: 14 }}>\u{1F5D1}\uFE0F</Text>
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', marginTop: 12 }}>
                <Button title="Imprimir" size="sm" variant="soft" onPress={() => printInvoice(s)} style={{ flex: 1 }} />
                <View style={{ width: 8 }} />
                <Button title="Compartir PDF" size="sm" variant="outline" onPress={() => shareInvoice(s)} style={{ flex: 1 }} />
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title="Agregar productos">
        <Field value={search} onChangeText={setSearch} placeholder="Buscar producto..." />
        {filteredProducts.length === 0 ? (
          <EmptyState icon="\u{1F4E6}" title="Sin productos" subtitle="Primero agrega productos en la pestana Productos." />
        ) : (
          filteredProducts.map((p) => (
            <Pressable
              key={p.id}
              onPress={() => addToCart(p)}
              style={({ pressed }) => [styles.pickRow, { opacity: pressed ? 0.7 : 1 }]}
            >
              {p.photo ? (
                <Image source={{ uri: p.photo }} style={styles.pickThumb} />
              ) : (
                <View style={[styles.pickThumb, styles.cartThumbEmpty]}>
                  <Text style={{ fontSize: 15 }}>\u{1F4E6}</Text>
                </View>
              )}
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.text }} numberOfLines={1}>
                  {p.name}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  {money(p.price, currency)} - stock {num(p.stock)}
                </Text>
              </View>
              <Text style={{ fontSize: 20, color: colors.primary, fontWeight: '700' }}>\uFF0B</Text>
            </Pressable>
          ))
        )}
      </Sheet>

      <Sheet
        visible={!!qtyFor}
        onClose={() => setQtyFor(null)}
        title="Cantidad"
        footer={<Button title="Aplicar" onPress={applyQty} size="lg" />}
      >
        <Text style={{ fontSize: 13, color: colors.textMuted, marginBottom: 12 }}>
          {qtyFor?.name}
        </Text>
        <Field label="CANTIDAD" value={qtyText} onChangeText={setQtyText} keyboardType="number-pad" autoFocus />
      </Sheet>

      <Sheet
        visible={!!lastSale}
        onClose={() => setLastSale(null)}
        title="Venta registrada"
        footer={
          <View style={{ flexDirection: 'row' }}>
            <Button title="Imprimir" onPress={() => printInvoice(lastSale)} style={{ flex: 1 }} />
            <View style={{ width: 10 }} />
            <Button title="Compartir PDF" variant="soft" onPress={() => shareInvoice(lastSale)} style={{ flex: 1 }} />
          </View>
        }
      >
        <View style={{ alignItems: 'center', paddingVertical: 10 }}>
          <Text style={{ fontSize: 40, marginBottom: 8 }}>\u2705</Text>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>Venta guardada</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.primary, marginTop: 8 }}>
            {money(lastSale?.total, currency)}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
            {lastSale?.customer} - N {lastSale ? invoiceNumberFor(lastSale) : ''}
          </Text>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 10, marginTop: 4 },
  cartRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  cartThumb: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.surfaceAlt },
  cartThumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  qtyBtn: { width: 28, height: 30, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  qtyVal: { minWidth: 26, alignItems: 'center', justifyContent: 'center' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  totalValue: { fontSize: 20, fontWeight: '800', color: colors.primary },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickThumb: { width: 42, height: 42, borderRadius: 8, backgroundColor: colors.surfaceAlt },
});
