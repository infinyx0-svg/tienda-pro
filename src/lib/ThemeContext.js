import React, { createContext, useContext, useMemo } from 'react';
import { makeTheme, makeShadow } from '../theme';

// El tema activo lo publica StoreContext (que conoce el color y el modo
// elegidos por el anfitrión). Este contexto solo lo distribuye a los
// componentes para que no tengan que leer todo el store.
const ThemeCtx = createContext(null);

export function ThemeProvider({ accentKey, mode, children }) {
  const value = useMemo(() => {
    const theme = makeTheme(accentKey, mode);
    return { theme, shadow: makeShadow(theme) };
  }, [accentKey, mode]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) {
    // Fuera del provider: tema claro por defecto (no rompe nada)
    const theme = makeTheme('indigo', 'light');
    return { theme, shadow: makeShadow(theme) };
  }
  return ctx;
}
