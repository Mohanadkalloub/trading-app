export { colors, radius, spacing, trendColor } from '@trading-app/core';

export const typography = {
  hero: { fontSize: 40, fontWeight: '700' as const, letterSpacing: -1 },
  title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  heading: { fontSize: 17, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '500' as const },
  caption: { fontSize: 13, fontWeight: '500' as const },
  /** Fixed-width digits so prices don't jitter as they tick. */
  numeric: { fontVariant: ['tabular-nums' as const] },
};
