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

export const typography = {
  hero: { fontSize: 40, fontWeight: '700' as const, letterSpacing: -1 },
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  /** Fixed-width digits so prices don't jitter as they tick. */
  numeric: { fontVariant: ['tabular-nums' as const] },
};

export const trendColor = (value: number) =>
  value > 0 ? colors.up : value < 0 ? colors.down : colors.textMuted;
