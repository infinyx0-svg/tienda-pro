import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, Alert, Platform, Image } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Button, Card, Field, Badge, EmptyState, Sheet, Divider } from '../components/ui';
import { money, num, isNumericInput, lineTotal, todayKey, prettyDay, dayKey } from '../lib/format';
import { playCashSound } from '../lib/sound';
import { radius } from '../theme';

export default function DayScreen({ onOpenCalendar }) {
  const { categories, records, addCategory, deleteCategory, addRecord, deleteRecord, store } = useStore();
  const { theme } = useTheme();

  const [activeCat, setActiveCat] = useState(null); // null = todas
  const [sheet, setSheet] = useState(false);
  const [catSheet, setCatSheet] = useState(false);
  const [newCat, setNewCat] = useState('');
  const [product, setProduct] = useState('');
  const [qty, setQty] = useState('1');
  const [unitPrice, setUnitPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  const today = todayKey();

  const todayRecords = useMemo(() => records.filter((r) => r.date === today), [records, today]);

  const visible = useMemo(
    () => (activeCat ? todayRecords.filter((r) => r.categoryId === activeCat) : todayRecords),
    [todayRecords, activeCat]
  );

  const dayTotal = useMemo(() => todayRecords.reduce((a, r) => a + num(r.total), 0), [todayRecords]);
  const dayQty = useMemo(() => todayRecords.reduce((a, r) => a + num(r.qty), 0), [todayRecords]);

  const catTotals = useMemo(() => {
    const map = {};
    todayRecords.forEach((r) => {
      map[r.categoryId] = (map[r.categoryId] || 0) + num(r.total);
    });
    return map;
  }, [todayRecords]);

  function openNew() {
    setProduct('');
    setQty('1');
    setUnitPrice('');
    setErr(null);
    setSheet(true);
  }

  async function saveRecord() {
    setErr(null);
    if (!product.trim()) {
      setErr('Escribe el nombre del producto.');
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
    if (!activeCat && categories.length === 0) {
      setErr('Primero crea una categoría.');
      return;
    }
    setSaving(true);
    try {
      await addRecord({
        categoryId: activeCat || categories[0]?.id,
        product,
        qty: quantity,
        unitPrice: price,
        total: lineTotal(quantity, price),
        date: today,
      });
      await playCashSound();
      setSheet(false);
    } catch (e) {
      setErr(e?.message || 'No se pudo guardar el registro.');
    } finally {
      setSaving(false);
    }
  }

  async function saveCategory() {
    if (!newCat.trim()) return;
    try {
      await addCategory(newCat);
      setNewCat('');
      setCatSheet(false);
    } catch (e) {
      Alert.alert('Error', e?.message || 'No se pudo crear la categoría.');
    }
  }

  function confirmDeleteRecord(r) {
    const doIt = () => deleteRecord(r.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`¿Eliminar "${r.product}"?`)) doIt();
      return;
    }
    Alert.alert('Eliminar registro', `¿Eliminar "${r.product}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doIt },
    ]);
  }

  function confirmDeleteCategory(c) {
    const doIt = () => deleteCategory(c.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`¿Eliminar la categoría "${c.name}"? Los registros quedan guardados.`)) doIt();
      return;
    }
    Alert.alert('Eliminar categoría', `¿Eliminar "${c.name}"? Los registros quedan guardados.`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doIt },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {/* Cabecera del día */}
        <Card
          style={{
            marginBottom: 14,
            backgroundColor: theme.primary,
            borderColor: theme.primary,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  color: 'rgba(255,255,255,0.75)',
                  letterSpacing: 1.2,
                }}
              >
                VENDIDO HOY
              </Text>
              <Text style={{ fontSize: 32, fontWeight: '800', color: '#fff', marginTop: 6 }}>
                {money(dayTotal, store.currency)}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
                {todayRecords.length} registro(s) · {dayQty} unidades
              </Text>
            </View>
            <Pressable
              onPress={onOpenCalendar}
              style={{
                backgroundColor: 'rgba(255,255,255,0.18)',
                borderRadius: radius.md,
                paddingHorizontal: 12,
                paddingVertical: 9,
              }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>📅 Calendario</Text>
            </Pressable>
          </View>
          <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.8)', marginTop: 10 }}>
            {prettyDay(today)}
          </Text>
        </Card>

        {/* Categorías */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>Categorías</Text>
          <Button title="Nueva" size="sm" variant="soft" onPress={() => setCatSheet(true)} icon="＋" />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 4, marginBottom: 14 }}
        >
          <Pressable
            onPress={() => setActiveCat(null)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: radius.pill,
              backgroundColor: activeCat === null ? theme.primary : theme.surface,
              borderWidth: 1,
              borderColor: activeCat === null ? theme.primary : theme.border,
              marginRight: 8,
            }}
          >
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: '700',
                color: activeCat === null ? '#fff' : theme.textMuted,
              }}
            >
              Todas
            </Text>
          </Pressable>
          {categories.map((c) => {
            const active = activeCat === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setActiveCat(c.id)}
                onLongPress={() => confirmDeleteCategory(c)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: radius.pill,
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderWidth: 1,
                  borderColor: active ? theme.primary : theme.border,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: active ? '#fff' : theme.textMuted,
                  }}
                >
                  {c.name}
                  {catTotals[c.id] ? ` · ${money(catTotals[c.id], store.currency)}` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Registros del día */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>
            {activeCat ? categories.find((c) => c.id === activeCat)?.name || 'Registros' : 'Registros de hoy'}
          </Text>
          <Badge text={`${visible.length}`} tone="primary" />
        </View>

        {visible.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="Sin registros hoy"
            subtitle="Anota lo que vendiste: producto, cantidad y total. Al día siguiente desaparece de aquí y queda en el calendario."
            action={<Button title="Anotar venta" onPress={openNew} />}
          />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {/* Cabecera de tabla */}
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
                  width: 52,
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
                  width: 92,
                  textAlign: 'right',
                  fontSize: 10,
                  fontWeight: '800',
                  color: theme.primary,
                  letterSpacing: 0.6,
                }}
              >
                TOTAL
              </Text>
              <View style={{ width: 26 }} />
            </View>

            {visible.map((r, i) => (
              <View
                key={r.id}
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
                    {r.product}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: theme.textFaint, marginTop: 2 }}>
                    {!activeCat ? `${categories.find((c) => c.id === r.categoryId)?.name || 'Sin categoría'} · ` : ''}
                    Unitario: {money(r.unitPrice ?? (num(r.qty) ? num(r.total) / num(r.qty) : 0), store.currency)}
                  </Text>
                </View>
                <Text style={{ width: 52, textAlign: 'center', fontSize: 13, color: theme.text }}>
                  {r.qty}
                </Text>
                <Text style={{ width: 92, textAlign: 'right', fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                  {money(r.total, store.currency)}
                </Text>
                <Pressable onPress={() => confirmDeleteRecord(r)} hitSlop={8} style={{ width: 26, alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 12, color: theme.textFaint }}>✕</Text>
                </Pressable>
              </View>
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
                TOTAL DEL DÍA
              </Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#fff' }}>
                {money(visible.reduce((a, r) => a + num(r.total), 0), store.currency)}
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>

      {/* Botón flotante */}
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
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>＋ Anotar venta</Text>
      </Pressable>

      {/* Hoja: nuevo registro */}
      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title="Anotar venta"
        footer={<Button title="Guardar registro" onPress={saveRecord} loading={saving} size="lg" />}
      >
        <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 12 }}>
          Se guarda en el día de hoy ({prettyDay(today)}).
        </Text>

        {categories.length > 0 ? (
          <>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted, marginBottom: 8 }}>
              CATEGORÍA
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              {categories.map((c) => {
                const active = (activeCat || categories[0]?.id) === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setActiveCat(c.id)}
                    style={{
                      paddingHorizontal: 13,
                      paddingVertical: 8,
                      borderRadius: radius.pill,
                      backgroundColor: active ? theme.primary : theme.surfaceAlt,
                      marginRight: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : theme.textMuted }}>
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </>
        ) : (
          <View style={{ backgroundColor: theme.warningSoft, padding: 11, borderRadius: radius.sm, marginBottom: 14 }}>
            <Text style={{ fontSize: 11.5, color: theme.warning, lineHeight: 17 }}>
              No tienes categorías. Crea una primero con el botón "Nueva" en la pantalla principal.
            </Text>
          </View>
        )}

        <Field label="PRODUCTO" value={product} onChangeText={setProduct} placeholder="Ej: Pan francés" autoFocus />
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

        {err ? (
          <View style={{ backgroundColor: theme.dangerSoft, padding: 11, borderRadius: radius.sm }}>
            <Text style={{ fontSize: 12, color: theme.danger }}>{err}</Text>
          </View>
        ) : null}
      </Sheet>

      {/* Hoja: nueva categoría */}
      <Sheet
        visible={catSheet}
        onClose={() => setCatSheet(false)}
        title="Nueva categoría"
        footer={<Button title="Crear categoría" onPress={saveCategory} size="lg" />}
      >
        <Field
          label="NOMBRE DE LA CATEGORÍA"
          value={newCat}
          onChangeText={setNewCat}
          placeholder="Ej: Bebidas, Panadería, Limpieza"
          autoFocus
        />
        <Text style={{ fontSize: 11.5, color: theme.textMuted, lineHeight: 17 }}>
          Las categorías agrupan tus registros. Puedes crear las que quieras y anotar dentro de cada una.
        </Text>
      </Sheet>
    </View>
  );
}
