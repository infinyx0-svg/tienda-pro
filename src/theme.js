// Sistema de temas de Tienda Pro.
//
// Dos ejes independientes:
//   1. Color de la tienda (lo elige el anfitrión) -> tiñe iconos, botones y acentos.
//   2. Modo claro / oscuro (solo el anfitrión lo cambia).
//
// `makeTheme(accentKey, mode)` devuelve la paleta completa. Los componentes
// consumen el tema con `useTheme()` (ver src/lib/ThemeContext.js).

export const ACCENTS = {
  indigo: { name: 'Índigo', main: '#4F46E5', dark: '#3730A3', soft: '#EEF0FF', softDark: '#232447' },
  blue: { name: 'Azul', main: '#2563EB', dark: '#1D4ED8', soft: '#E8F0FE', softDark: '#1B2A4A' },
  teal: { name: 'Turquesa', main: '#0D9488', dark: '#0F766E', soft: '#E3F6F3', softDark: '#123B37' },
  green: { name: 'Verde', main: '#16A34A', dark: '#15803D', soft: '#E7F7EC', softDark: '#14351F' },
  amber: { name: 'Ámbar', main: '#D97706', dark: '#B45309', soft: '#FEF3E2', softDark: '#3D2A0E' },
  orange: { name: 'Naranja', main: '#EA580C', dark: '#C2410C', soft: '#FFEDE3', softDark: '#3F1F0D' },
  red: { name: 'Rojo', main: '#DC2626', dark: '#B91C1C', soft: '#FDECEC', softDark: '#3F1414' },
  pink: { name: 'Rosa', main: '#DB2777', dark: '#BE185D', soft: '#FDEBF4', softDark: '#3D1229' },
  purple: { name: 'Púrpura', main: '#7C3AED', dark: '#6D28D9', soft: '#F1EAFE', softDark: '#2C1B4D' },
  slate: { name: 'Grafito', main: '#475569', dark: '#334155', soft: '#EEF1F5', softDark: '#232B36' },
};

export const ACCENT_KEYS = Object.keys(ACCENTS);

const LIGHT = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F3F9',
  border: '#E4E7F0',
  text: '#111827',
  textMuted: '#6B7280',
  textFaint: '#9CA3AF',
  white: '#FFFFFF',
  success: '#059669',
  successSoft: '#E7F7F1',
  danger: '#DC2626',
  dangerSoft: '#FDECEC',
  warning: '#D97706',
  warningSoft: '#FEF3E2',
  overlay: 'rgba(15,23,42,0.45)',
  shadowColor: '#0F172A',
  statusBar: 'dark',
};

const DARK = {
  bg: '#0E1117',
  surface: '#171B24',
  surfaceAlt: '#1F2430',
  border: '#2A3040',
  text: '#F3F5F9',
  textMuted: '#9BA3B4',
  textFaint: '#6B7280',
  white: '#FFFFFF',
  success: '#34D399',
  successSoft: '#12352A',
  danger: '#F87171',
  dangerSoft: '#3A1A1A',
  warning: '#FBBF24',
  warningSoft: '#3A2C10',
  overlay: 'rgba(0,0,0,0.6)',
  shadowColor: '#000000',
  statusBar: 'light',
};

export function makeTheme(accentKey = 'indigo', mode = 'light') {
  const accent = ACCENTS[accentKey] || ACCENTS.indigo;
  const base = mode === 'dark' ? DARK : LIGHT;
  return {
    mode,
    accentKey: ACCENT_KEYS.includes(accentKey) ? accentKey : 'indigo',
    accentName: accent.name,
    ...base,
    primary: accent.main,
    primaryDark: accent.dark,
    primarySoft: mode === 'dark' ? accent.softDark : accent.soft,
    // Color de las casillas alternas de las tablas (factura / deudas)
    stripe: mode === 'dark' ? accent.softDark : accent.soft,
  };
}

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 };

export function makeShadow(theme) {
  return {
    card: {
      shadowColor: theme.shadowColor,
      shadowOpacity: theme.mode === 'dark' ? 0.35 : 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
    },
    float: {
      shadowColor: theme.shadowColor,
      shadowOpacity: theme.mode === 'dark' ? 0.5 : 0.14,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 8 },
      elevation: 8,
    },
  };
}

export const spacing = (n) => n * 4;

// Compatibilidad: paleta clara por defecto (para código que aún no usa el hook)
export const colors = makeTheme('indigo', 'light');
export const shadow = makeShadow(colors);
