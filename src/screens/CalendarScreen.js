import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useStore } from '../lib/StoreContext';
import { useTheme } from '../lib/ThemeContext';
import { Card, Badge, EmptyState, Button } from '../components/ui';
import { money, num, dayKey, todayKey, monthName, weekdayShort, prettyDay, parseDayKey } from '../lib/format';
import { radius } from '../theme';

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function CalendarScreen() {
  const { records, categories, store } = useStore();
  const { theme } = useTheme();

  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(todayKey());

  // Totales por día, para pintar el puntito y el monto en la casilla
  const byDay = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      if (!r.date) return;
      map[r.date] = (map[r.date] || 0) + num(r.total);
    });
    return map;
  }, [records]);

  const grid = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
    // Lunes = 0
    const offset = (first.getDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(cursor.y, cursor.m, d));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const dayRecords = useMemo(() => records.filter((r) => r.date === selected), [records, selected]);
  const dayTotal = useMemo(() => dayRecords.reduce((a, r) => a + num(r.total), 0), [dayRecords]);
  const dayQty = useMemo(() => dayRecords.reduce((a, r) => a + num(r.qty), 0), [dayRecords]);

  const monthTotal = useMemo(() => {
    const prefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}`;
    return records.filter((r) => (r.date || '').startsWith(prefix)).reduce((a, r) => a + num(r.total), 0);
  }, [records, cursor]);

  function shift(delta) {
    let m = cursor.m + delta;
    let y = cursor.y;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setCursor({ y, m });
  }

  const today = todayKey();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <Pressable
            onPress={() => shift(-1)}
            hitSlop={10}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: theme.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 16, color: theme.text, fontWeight: '800' }}>‹</Text>
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.text }}>
              {monthName(cursor.m)} {cursor.y}
            </Text>
            <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
              {money(monthTotal, store.currency)} en el mes
            </Text>
          </View>
          <Pressable
            onPress={() => shift(1)}
            hitSlop={10}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: theme.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 16, color: theme.text, fontWeight: '800' }}>›</Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', marginBottom: 6 }}>
          {WEEK.map((w, i) => (
            <Text
              key={i}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 10,
                fontWeight: '800',
                color: theme.textFaint,
                letterSpacing: 0.5,
              }}
            >
              {w}
            </Text>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {grid.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1 }} />;
            const key = dayKey(d);
            const isSel = key === selected;
            const isToday = key === today;
            const amount = byDay[key] || 0;
            return (
              <Pressable
                key={i}
                onPress={() => setSelected(key)}
                style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 2 }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSel ? theme.primary : amount ? theme.primarySoft : 'transparent',
                    borderWidth: isToday && !isSel ? 1.5 : 0,
                    borderColor: theme.primary,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: isSel || amount ? '800' : '600',
                      color: isSel ? '#fff' : theme.text,
                    }}
                  >
                    {d.getDate()}
                  </Text>
                  {amount ? (
                    <View
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: 2,
                        marginTop: 2,
                        backgroundColor: isSel ? '#fff' : theme.primary,
                      }}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Detalle del día elegido */}
      <Card style={{ marginBottom: 12, backgroundColor: theme.primary, borderColor: theme.primary }}>
        <Text style={{ fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.75)', letterSpacing: 1.2 }}>
          {prettyDay(selected).toUpperCase()}
        </Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: '#fff', marginTop: 6 }}>
          {money(dayTotal, store.currency)}
        </Text>
        <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
          {dayRecords.length} registro(s) · {dayQty} unidades
        </Text>
      </Card>

      {dayRecords.length === 0 ? (
        <EmptyState
          icon="📅"
          title="Sin registros ese día"
          subtitle="Elige otra fecha en el calendario o anota una venta en la pestaña Hoy."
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
          </View>
          {dayRecords.map((r, i) => (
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
                  {categories.find((c) => c.id === r.categoryId)?.name || 'Sin categoría'}
                </Text>
              </View>
              <Text style={{ width: 52, textAlign: 'center', fontSize: 13, color: theme.text }}>{r.qty}</Text>
              <Text style={{ width: 92, textAlign: 'right', fontSize: 13.5, fontWeight: '800', color: theme.text }}>
                {money(r.total, store.currency)}
              </Text>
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
              {money(dayTotal, store.currency)}
            </Text>
          </View>
        </Card>
      )}
    </ScrollView>
  );
}
