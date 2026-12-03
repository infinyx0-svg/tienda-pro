import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, Alert, Platform } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { colors, radius } from '../theme';
import { Card, Button, Field, Badge, EmptyState, Sheet, Divider } from '../components/ui';
import { money, num, dateLabel } from '../lib/format';

export default function DebtsScreen() {
  const { debts, addDebt, updateDebt, deleteDebt, currency } = useStore();
  const [sheet, setSheet] = useState(false);
  const [editing, setEditing] = useState(null);
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('pending');

  const pending = useMemo(() => debts.filter((d) => !d.paid), [debts]);
  const paid = useMemo(() => debts.filter((d) => d.paid), [debts]);

  const totalPending = useMemo(() => pending.reduce((a, d) => a + num(d.amount), 0), [pending]);
  const totalPaid = useMemo(() => paid.reduce((a, d) => a + num(d.amount), 0), [paid]);

  const list = filter === 'pending' ? pending : filter === 'paid' ? paid : debts;

  function openNew() {
    setEditing(null);
    setPerson('');
    setAmount('');
    setNote('');
    setSheet(true);
  }

  function openEdit(d) {
    setEditing(d);
    setPerson(d.person || '');
    setAmount(String(d.amount ?? ''));
    setNote(d.note || '');
    setSheet(true);
  }

  async function save() {
    if (!person.trim()) {
      Alert.alert('Falta el nombre', 'Escribe el nombre de la persona.');
      return;
    }
    setSaving(true);
    const data = { person: person.trim(), amount: num(amount), note: note.trim() };
    try {
      if (editing) await updateDebt(editing.id, data);
      else await addDebt({ ...data, paid: false });
      setSheet(false);
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar la deuda.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePaid(d) {
    try {
      await updateDebt(d.id, { paid: !d.paid, paidAt: !d.paid ? new Date().toISOString() : null });
    } catch (e) {
      Alert.alert('Error', 'No se pudo actualizar.');
    }
  }

  function confirmDelete(d) {
    const doDelete = () => deleteDebt(d.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`Eliminar la deuda de "${d.person}"?`)) doDelete();
      return;
    }
    Alert.alert('Eliminar deuda', `Eliminar la deuda de "${d.person}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: doDelete },
    ]);
  }

  return (
    <View style={styles.root}>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        ListHeaderComponent={
          <View>
            <Card style={{ marginBottom: 14, backgroundColor: colors.primary, borderColor: colors.primary }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 1 }}>
                TOTAL POR COBRAR
              </Text>
              <Text style={{ fontSize: 30, fontWeight: '800', color: colors.white, marginTop: 6 }}>
                {money(totalPending, currency)}
              </Text>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>
                {pending.length} deuda(s) pendiente(s) - {money(totalPaid, currency)} ya cobrado
              </Text>
            </Card>

            <View style={styles.tabs}>
              {[
                { k: 'pending', t: `Pendientes (${pending.length})` },
                { k: 'paid', t: `Pagadas (${paid.length})` },
                { k: 'all', t: 'Todas' },
              ].map((tab) => (
                <Pressable
                  key={tab.k}
                  onPress={() => setFilter(tab.k)}
                  style={[styles.tab, filter === tab.k && styles.tabActive]}
                >
                  <Text style={[styles.tabText, filter === tab.k && styles.tabTextActive]}>{tab.t}</Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={styles.sectionTitle}>Deudas</Text>
              <Button title="Nueva" size="sm" onPress={openNew} icon="\uFF0B" />
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="\u{1F4B3}"
            title={filter === 'paid' ? 'Sin deudas pagadas' : 'Sin deudas anotadas'}
            subtitle="Anota quien te debe, cuanto y por que. Queda en una lista aparte."
            action={filter !== 'paid' ? <Button title="Anotar deuda" onPress={openNew} /> : null}
          />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => openEdit(item)} style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
            <Card style={[styles.row, item.paid && { opacity: 0.65 }]}>
              <View style={[styles.avatar, { backgroundColor: item.paid ? colors.successSoft : colors.dangerSoft }]}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: item.paid ? colors.success : colors.danger }}>
                  {(item.person || '?').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.person, item.paid && { textDecorationLine: 'line-through' }]} numberOfLines={1}>
                  {item.person}
                </Text>
                {item.note ? (
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }} numberOfLines={2}>
                    {item.note}
                  </Text>
                ) : null}
                <Text style={{ fontSize: 11, color: colors.textFaint, marginTop: 3 }}>
                  {dateLabel(item.createdAt)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.amount, { color: item.paid ? colors.success : colors.danger }]}>
                  {money(item.amount, currency)}
                </Text>
                <Pressable onPress={() => togglePaid(item)} hitSlop={8} style={{ marginTop: 6 }}>
                  <Badge text={item.paid ? 'Pagada' : 'Pendiente'} tone={item.paid ? 'success' : 'danger'} />
                </Pressable>
              </View>
              <Pressable onPress={() => confirmDelete(item)} hitSlop={8} style={{ padding: 6, marginLeft: 4 }}>
                <Text style={{ fontSize: 13 }}>\u{1F5D1}\uFE0F</Text>
              </Pressable>
            </Card>
          </Pressable>
        )}
      />

      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title={editing ? 'Editar deuda' : 'Nueva deuda'}
        footer={<Button title={editing ? 'Guardar cambios' : 'Anotar deuda'} onPress={save} loading={saving} size="lg" />}
      >
        <Field label="NOMBRE DE LA PERSONA" value={person} onChangeText={setPerson} placeholder="Ej: Maria Gonzalez" />
        <Field
          label={`MONTO (${currency})`}
          value={amount}
          onChangeText={setAmount}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />
        <Field
          label="NOTA (OPCIONAL)"
          value={note}
          onChangeText={setNote}
          placeholder="Ej: fiado del 12/03, 2 harinas"
          multiline
        />
        {editing ? (
          <Button
            title={editing.paid ? 'Marcar como pendiente' : 'Marcar como pagada'}
            variant="soft"
            onPress={() => {
              togglePaid(editing);
              setSheet(false);
            }}
          />
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 16,
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radius.sm },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  person: { fontSize: 15, fontWeight: '700', color: colors.text },
  amount: { fontSize: 15, fontWeight: '800' },
});
