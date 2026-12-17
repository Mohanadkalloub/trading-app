import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveTheme, themes, trendColorOf, type ColorTokens, type ThemeName } from '@trading-app/core';
import { useColorScheme } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export { radius, spacing } from '@trading-app/core';
export type { ColorTokens, ThemeName };

export const typography = {
  hero: { fontSize: 40, fontWeight: '700' as const, letterSpacing: -1 },
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  /** Fixed-width digits so prices don't jitter as they tick. */
  numeric: { fontVariant: ['tabular-nums' as const] },
};

/** The user's explicit choice; null means "follow the phone's setting". */
const useThemePreferenceStore = create<{
  preference: ThemeName | null;
  setPreference: (preference: ThemeName | null) => void;
}>()(
  persist((set) => ({ preference: null, setPreference: (preference) => set({ preference }) }), {
    name: 'trading-app.theme',
    storage: createJSONStorage(() => AsyncStorage),
  }),
);

export const useSetThemePreference = () => useThemePreferenceStore((s) => s.setPreference);

/** Active theme: explicit choice, else the OS setting (updates live when the user changes it). */
export function useThemeName(): ThemeName {
  const system = useColorScheme();
  const preference = useThemePreferenceStore((s) => s.preference);
  return resolveTheme(preference, system);
}

export const useColors = (): ColorTokens => themes[useThemeName()];

export const useTrendColor = (value: number) => trendColorOf(useColors(), value);

/**
 * Themed StyleSheet. The factory runs once per theme and is cached, so
 * re-renders don't rebuild styles; a theme switch swaps the whole sheet.
 *
 *   const useStyles = createStyles((c) => StyleSheet.create({ title: { color: c.text } }));
 *   const styles = useStyles();
 */
export function createStyles<T>(factory: (colors: ColorTokens) => T) {
  const cache = new Map<ThemeName, T>();
  return function useStyles(): T {
    const name = useThemeName();
    let styles = cache.get(name);
    if (!styles) {
      styles = factory(themes[name]);
      cache.set(name, styles);
    }
    return styles;
  };
}
