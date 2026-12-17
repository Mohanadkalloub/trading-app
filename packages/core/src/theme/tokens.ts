/**
 * Design tokens shared by web and mobile. Mobile reads them as JS values;
 * web exposes them as CSS custom properties (see apps/web/src/lib/theme.ts).
 */
export const darkColors = {
  background: '#0B0E14',
  surface: '#131722',
  surfaceRaised: '#1A2030',
  border: '#232A3B',
  text: '#E8ECF4',
  textMuted: '#8A93A6',
  textFaint: '#5B6478',
  up: '#22C55E',
  upSoft: 'rgba(34, 197, 94, 0.14)',
  down: '#F43F5E',
  downSoft: 'rgba(244, 63, 94, 0.14)',
  accent: '#FACC15',
  primary: '#6C8CFF',
} as const;

export type ColorTokens = { [K in keyof typeof darkColors]: string };

/** Same keys as the dark palette (enforced by a test), tuned for contrast on white. */
export const lightColors: ColorTokens = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceRaised: '#ECEFF4',
  border: '#E2E6ED',
  text: '#0E1320',
  textMuted: '#556072',
  textFaint: '#8E97A8',
  up: '#15803D',
  upSoft: 'rgba(21, 128, 61, 0.12)',
  down: '#E11D48',
  downSoft: 'rgba(225, 29, 72, 0.10)',
  accent: '#F59E0B',
  primary: '#4F6BFF',
};

export const themes = { dark: darkColors, light: lightColors } as const;
export type ThemeName = keyof typeof themes;

/** The default palette (mobile uses this directly). */
export const colors = darkColors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

/** Trend colour from a given palette (up / down / flat). */
export const trendColorOf = (palette: ColorTokens, value: number) =>
  value > 0 ? palette.up : value < 0 ? palette.down : palette.textMuted;

/** Trend colour from the default (dark) palette. */
export const trendColor = (value: number) => trendColorOf(colors, value);

/**
 * The active theme: the user's explicit choice if any, otherwise the OS
 * setting, otherwise dark (the app's original look).
 */
export function resolveTheme(
  preference: ThemeName | null | undefined,
  system: string | null | undefined,
): ThemeName {
  if (preference === 'light' || preference === 'dark') return preference;
  return system === 'light' ? 'light' : 'dark';
}

const AVATAR_PALETTE = [
  '#6C8CFF',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#8B5CF6',
  '#06B6D4',
  '#F97316',
  '#84CC16',
];

/** Stable colour per symbol for the monogram avatar (we have no licensed logos). */
export function symbolColor(symbol: string) {
  let h = 0;
  for (let i = 0; i < symbol.length; i++) h = (h * 31 + symbol.charCodeAt(i)) >>> 0;
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length]!;
}
