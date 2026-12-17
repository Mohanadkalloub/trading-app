/**
 * Design tokens shared by web and mobile. Mobile reads them as JS values;
 * web exposes them as CSS custom properties (see apps/web/src/app/layout.tsx).
 */
export const colors = {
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

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;

export const trendColor = (value: number) =>
  value > 0 ? colors.up : value < 0 ? colors.down : colors.textMuted;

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
