// Utilidades de formato y fechas

export function money(value, currency = 'Bs') {
  const n = Number(value) || 0;
  const fixed = Math.abs(n).toFixed(2);
  const [int, dec] = fixed.split('.');
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 ? '-' : ''}${currency} ${withSep},${dec}`;
}

export function num(value) {
  if (typeof value === 'number') return isNaN(value) ? 0 : value;
  const n = Number(String(value ?? '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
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

// Código de tienda legible: BODEGA-4F2A
export function makeStoreCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += letters[Math.floor(Math.random() * letters.length)];
  return `TIENDA-${s}`;
}
