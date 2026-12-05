// Utilidades de formato y fechas
import * as Crypto from 'expo-crypto';

export function money(value, currency = 'Bs') {
  const n = Number(value) || 0;
  const fixed = Math.abs(n).toFixed(2);
  const [int, dec] = fixed.split('.');
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}${currency} ${withSep},${dec}`;
}

// Normaliza formatos habituales en español e internacional y rechaza texto no numérico.
export function parseNumericInput(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  let s = String(value ?? '').trim().replace(/[\s\u00a0]/g, '');
  if (!s || !/^[+-]?[0-9.,]+$/.test(s) || !/[0-9]/.test(s)) return null;
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? ',' : '.';
    const grouping = decimal === ',' ? /\./g : /,/g;
    s = s.replace(grouping, '').replace(decimal, '.');
  } else {
    const separator = comma >= 0 ? ',' : dot >= 0 ? '.' : null;
    if (separator) {
      const pieces = s.split(separator);
      if (pieces.length > 2 && pieces.slice(1).every((part) => part.length === 3)) {
        s = pieces.join('');
      } else if (pieces.length === 2 && pieces[1].length === 3 && pieces[0].replace(/^[+-]/, '').length <= 3) {
        s = pieces.join('');
      } else {
        s = pieces.slice(0, -1).join('') + '.' + pieces[pieces.length - 1];
      }
    }
  }
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function isNumericInput(value) {
  return String(value ?? '').trim() !== '' && parseNumericInput(value) !== null;
}

export function num(value) {
  return parseNumericInput(value) ?? 0;
}

export function roundMoney(value) {
  return Math.round((num(value) + Number.EPSILON) * 100) / 100;
}

export function lineTotal(quantity, unitPrice) {
  return roundMoney(num(quantity) * num(unitPrice));
}

export function toDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  const d = new Date(ts);
  return isNaN(d.getTime()) ? null : d;
}

export function dateLabel(ts) {
  const d = toDate(ts);
  if (!d) return '';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${hh}:${mi}`;
}

// Clave de día local: 'YYYY-MM-DD'. Se usa para agrupar registros por fecha.
export function dayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayKey() {
  return dayKey(new Date());
}

// 'YYYY-MM-DD' -> Date local a medianoche
export function parseDayKey(key) {
  if (!key) return new Date();
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export function monthName(m) {
  return MONTHS[m] || '';
}

export function weekdayShort(d) {
  return WEEKDAYS[d.getDay()] || '';
}

// "Hoy, 4 de diciembre" / "3 de diciembre de 2026"
export function prettyDay(key) {
  const d = parseDayKey(key);
  const today = todayKey();
  const base = `${d.getDate()} de ${MONTHS[d.getMonth()]}`;
  if (key === today) return `Hoy, ${base}`;
  const y = new Date().getFullYear();
  return d.getFullYear() === y ? base : `${base} de ${d.getFullYear()}`;
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

// Código de tienda legible y con entropía ampliada: TIENDA-XXXXXX
export async function makeStoreCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = await Crypto.getRandomBytesAsync(6);
  let s = '';
  for (const byte of bytes) s += letters[byte % letters.length];
  return `TIENDA-${s}`;
}
