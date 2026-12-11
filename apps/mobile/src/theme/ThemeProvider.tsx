import { colors, type ColorScheme, type Colors } from '@sedum/shared/theme';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

type Theme = { scheme: ColorScheme; colors: Colors; fontScale: number };

const ThemeContext = createContext<Theme | null>(null);

/**
 * Light/dark theme from tokens (REQ-UX-02). `scheme` and `fontScale` overrides exist for /dev/gallery only;
 * the app follows the system color scheme and the system font scale.
 */
export function ThemeProvider({ children, scheme, fontScale = 1 }: { children: ReactNode; scheme?: ColorScheme; fontScale?: number }) {
  const system = useColorScheme();
  const resolved: ColorScheme = scheme ?? (system === 'dark' ? 'dark' : 'light');
  const value = useMemo(() => ({ scheme: resolved, colors: colors(resolved), fontScale }), [resolved, fontScale]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const t = useContext(ThemeContext);
  if (!t) throw new Error('useTheme must be used inside <ThemeProvider>');
  return t;
}
