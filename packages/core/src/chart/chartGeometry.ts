import type { HistoryPoint } from '@trading-app/shared';

export interface ChartGeometry {
  line: string;
  area: string;
  min: number;
  max: number;
  x: (index: number) => number;
  y: (price: number) => number;
  /** Nearest point index for a touch at horizontal position `px`. */
  indexAt: (px: number) => number;
}

/**
 * Maps price points onto an SVG box. Pure and framework-free so it is unit
 * tested without rendering anything.
 */
export function buildChartGeometry(
  points: readonly HistoryPoint[],
  width: number,
  height: number,
  {
    paddingY = 16,
    paddingRight = 0,
    baseline,
  }: { paddingY?: number; paddingRight?: number; baseline?: number } = {},
): ChartGeometry | null {
  if (points.length < 2 || width <= 0 || height <= 0) return null;

  let min = Infinity;
  let max = -Infinity;
  for (const { p } of points) {
    if (p < min) min = p;
    if (p > max) max = p;
  }
  // Keep the reference line (previous close) in view.
  if (baseline !== undefined) {
    min = Math.min(min, baseline);
    max = Math.max(max, baseline);
  }
  // A flat series would divide by zero; give it a little room.
  if (max === min) {
    max += 1;
    min -= 1;
  }

  const last = points.length - 1;
  const usable = height - paddingY * 2;
  const plotWidth = width - paddingRight;
  const x = (i: number) => (i / last) * plotWidth;
  const y = (p: number) => paddingY + (1 - (p - min) / (max - min)) * usable;

  let line = '';
  for (let i = 0; i < points.length; i++) {
    line += `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)},${y(points[i]!.p).toFixed(2)}`;
  }
  const area = `${line}L${plotWidth},${height}L0,${height}Z`;

  const indexAt = (px: number) => Math.max(0, Math.min(last, Math.round((px / plotWidth) * last)));

  return { line, area, min, max, x, y, indexAt };
}

/** The history ends at the last fetched price; splice in the live one so the chart moves with the ticker. */
export function withLivePrice(points: readonly HistoryPoint[], price: number | undefined, now = Date.now()) {
  if (price === undefined || points.length === 0) return points;
  const lastPoint = points[points.length - 1]!;
  if (lastPoint.p === price) return points;
  return [...points.slice(0, -1), { t: Math.max(lastPoint.t, now), p: price }];
}
