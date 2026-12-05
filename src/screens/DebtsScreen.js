import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Button, Card, Field, EmptyState, Sheet } from '../components/ui';
import { money, num, isNumericInput, lineTotal, roundMoney, dateLabel } from '../lib/format';
import { playCashSound } from '../lib/sound';
import { buildDebtsHTML, printHTML, sharePDF } from '../lib/pdf';
import { radius } from '../theme';

export default function DebtsScreen() {
  const { debts, addDebt, updateDebt, deleteDebt, store } = useStore();
  const { theme } = useTheme();

  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(null);
  const [person, setPerson] = useState('');
  const [product, setProduct] = useState('');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  const grandTotal = useMemo(() => debts.reduce((a, d) => a + num(d.total), 0), [debts]);
  const grandQty = useMemo(() => debts.reduce((a, d) => a + num(d.qty), 0), [debts]);

  function openNew() {
    setEditing(null);
    setPerson('');
    setProduct('');
    setQty('1');
    setUnitPrice('');
    setErr(null);
    setSheet(true);
  }

  function openEdit(d) {
    setEditing(d);
    setPerson(d.person || '');
    setProduct(d.product || '');
    setQty(String(d.qty ?? 1));
    setUnitPrice(String(d.unitPrice ?? d.price ?? (num(d.qty) ? roundMoney(num(d.total) / num(d.qty)) : d.total ?? '')));
    setErr(null);
    setSheet(true);
  }

  async function save() {
    setErr(null);
    if (!product.trim()) {
      setErr('Escribe el producto.');
      return;
    }
    const quantity = num(qty);
    const price = num(unitPrice);
    if (quantity <= 0) {
      setErr('La cantidad debe ser mayor que cero.');
      return;
    }
    if (!isNumericInput(unitPrice) || price < 0) {
      setErr('Escribe un precio unitario válido (cero o mayor).');
      return;
    }
    setSaving(true);
    try {
      const legacyPrice = editing && editing.unitPrice == null && editing.price == null
        ? roundMoney(num(editing.total) / (num(editing.qty) || 1))
        : null;
      const untouchedLegacyAmount = legacyPrice !== null
        && quantity === num(editing.qty)
        && price === legacyPrice;
      const data = {
        product: product.trim(),
        qty: quantity,
        unitPrice: price,
        total: untouchedLegacyAmount ? num(editing.total) : lineTotal(quantity, price),
        person,
      };
      if (editing) await updateDebt(editing.id, data);
      else {
        await addDebt(data);
        await playCashSound();
      }
      setSheet(false);
    } catch (e) {
      setErr(e?.message || 'No se pudo guardar la deuda.');
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(d) {
    const doIt = () => deleteDebt(d.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`¿Eliminar "${d.product}"?`)) doIt();
      return;
    }
    Alert.alert('Eliminar deuda', `¿Eliminar "${d.product}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doIt },
    ]);
  }

  const html = () =>
    buildDebtsHTML({
      debts,
      store: {
        name: store.name,
        logo: store.logo,
        currency: store.currency,
        accentColor: theme.primary,
        stripeColor: theme.stripe,
      },
      title: 'LISTA DE DEUDAS',
    });

  async function doPrint() {
    try {
      await printHTML(html());
    } catch (e) {
      Alert.alert('No se pudo imprimir', e?.message || 'Revisa la impresora.');
    }
  }

  async function doPDF() {
    try {
      await sharePDF(html(), 'deudas');
    } catch (e) {
      Alert.alert('No se pudo generar el PDF', e?.message || 'Intenta de nuevo.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        <Card style={{ marginBottom: 14, backgroundColor: theme.primary, borderColor: theme.primary }}>
          <Text style={{ fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 1.2 }}>
            TOTAL EN DEUDAS
          </Text>
          <Text style={{ fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 6 }}>
            {money(grandTotal, store.currency)}
          </Text>
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
            {debts.length} producto(s) · {grandQty} unidades
          </Text>

          <View style={{ flexDirection: 'row', marginTop: 14 }}>
            <Button
              title="Imprimir"
              size="sm"
              variant="outline"
              onPress={doPrint}
              style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.4)' }}
              textStyle={{ color: '#fff' }}
            />
            <View style={{ width: 10 }} />
            <Button
              title="Guardar PDF"
              size="sm"
              variant="outline"
              onPress={doPDF}
              style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.4)' }}
              textStyle={{ color: '#fff' }}
            />
          </View>
        </Card>

        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}
        >
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>Deudas anotadas</Text>
          <Button title="Nueva" size="sm" variant="soft" onPress={openNew} icon="＋" />
        </View>

        {debts.length === 0 ? (
          <EmptyState
            icon="💳"
            title="Sin deudas anotadas"
            subtitle="Anota producto, cantidad y total de lo que te deben. Puedes imprimirlo o guardarlo en PDF con el diseño de tu tienda."
            action={<Button title="Anotar deuda" onPress={openNew} />}
          />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: theme.primarySoft,
                paddingHorizontal: 12,
                paddingVertical: 9,
              }}
            >
              <Text style={{ flex: 1, fontSize: 10, fontWeight: '800', color: theme.primary, letterSpacing: 0.6 }}>
                PRODUCTO
              </Text>
              <Text
                style={{
                  width: 46,
                  textAlign: 'center',
                  fontSize: 10,
                  fontWeight: '800',
                  color: theme.primary,
                  letterSpacing: 0.6,
                }}
              >
                CANT.
              </Text>
              <Text
                style={{
                  width: 88,
                  textAlign: 'right',
                  fontSize: 10,
                  fontWeight: '800',
                  color: theme.primary,
                  letterSpacing: 0.6,
                }}
              >
                TOTAL
              </Text>
              <View style={{ width: 24 }} />
            </View>

            {debts.map((d, i) => (
              <Pressable
                key={d.id}
                onPress={() => openEdit(d)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  backgroundColor: i % 2 === 1 ? theme.stripe : theme.surface,
                  borderTopWidth: 1,
                  borderTopColor: theme.border,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.text }} numberOfLines={1}>
                    {d.product}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: theme.textFaint, marginTop: 2 }}>
                    {d.person ? `${d.person} · ` : ''}Unitario: {money(d.unitPrice ?? (num(d.qty) ? num(d.total) / num(d.qty) : 0), store.currency)} · {dateLabel(d.recordedAt || d.createdAt) || 'Sin fecha registrada'}
                  </Text>
                </View>
                <Text style={{ width: 46, textAlign: 'center', fontSize: 13, color: theme.text }}>{d.qty}</Text>
                <Text style={{ width: 88, textAlign: 'right', fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                  {money(d.total, store.currency)}
                </Text>
                <Pressable onPress={() => confirmDelete(d)} hitSlop={8} style={{ width: 24, alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 12, color: theme.textFaint }}>✕</Text>
                </Pressable>
              </Pressable>
            ))}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 12,
                paddingVertical: 12,
                backgroundColor: theme.primary,
              }}
            >
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '800', color: '#fff', letterSpacing: 0.6 }}>
                TOTAL GENERAL
              </Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#fff' }}>
                {money(grandTotal, store.currency)}
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>

      <Pressable
        onPress={openNew}
        style={{
          position: 'absolute',
          right: 18,
          bottom: 22,
          backgroundColor: theme.primary,
          borderRadius: 28,
          paddingHorizontal: 20,
          paddingVertical: 15,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: theme.shadowColor,
          shadowOpacity: 0.3,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 8,
        }}
      >
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>＋ Anotar deuda</Text>
      </Pressable>

      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title={editing ? 'Editar deuda' : 'Nueva deuda'}
        footer={<Button title={editing ? 'Guardar cambios' : 'Anotar deuda'} onPress={save} loading={saving} size="lg" />}
      >
        <Field label="PRODUCTO" value={product} onChangeText={setProduct} placeholder="Ej: 2 panes, 1 arroz" autoFocus />
        <View style={{ flexDirection: 'row' }}>
          <Field
            label="CANTIDAD"
            value={qty}
            onChangeText={setQty}
            keyboardType="decimal-pad"
            style={{ flex: 1, marginRight: 10 }}
          />
          <Field
            label={`PRECIO UNITARIO (${store.currency})`}
            value={unitPrice}
            onChangeText={setUnitPrice}
            keyboardType="decimal-pad"
            placeholder="0,00"
            style={{ flex: 1.4 }}
          />
        </View>
        <Text style={{ color: theme.primary, fontWeight: '800', marginTop: -8, marginBottom: 12 }}>
          Total calculado: {money(lineTotal(qty, unitPrice), store.currency)}
        </Text>
        <Field
          label="PERSONA (OPCIONAL)"
          value={person}
          onChangeText={setPerson}
          placeholder="Ej: Doña Marta"
        />
        {err ? (
          <View style={{ backgroundColor: theme.dangerSoft, padding: 11, borderRadius: radius.sm }}>
            <Text style={{ fontSize: 12, color: theme.danger }}>{err}</Text>
          </View>
        ) : null}
      </Sheet>
    </View>
  );
}
