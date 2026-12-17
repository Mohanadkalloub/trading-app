import { describe, expect, it } from 'vitest';
import { buildChartGeometry, withLivePrice } from './chartGeometry';

const pts = (...prices: number[]) => prices.map((p, i) => ({ t: i * 1000, p }));

describe('buildChartGeometry', () => {
  it('returns null when there is nothing to draw', () => {
    expect(buildChartGeometry(pts(1), 100, 100)).toBeNull();
    expect(buildChartGeometry(pts(1, 2), 0, 100)).toBeNull();
  });

  it('maps the highest price to the top and lowest to the bottom (inside padding)', () => {
    const g = buildChartGeometry(pts(10, 20, 15), 200, 100, { paddingY: 10 })!;
    expect(g.y(20)).toBe(10);
    expect(g.y(10)).toBe(90);
    expect(g.x(0)).toBe(0);
    expect(g.x(2)).toBe(200);
    expect(g.line.startsWith('M0.00,90.00')).toBe(true);
  });

  it('includes the baseline in the scale', () => {
    const g = buildChartGeometry(pts(10, 20), 100, 100, { baseline: 5 })!;
    expect(g.min).toBe(5);
  });

  it('handles a flat series without NaN', () => {
    const g = buildChartGeometry(pts(5, 5, 5), 100, 100)!;
    expect(g.line).not.toContain('NaN');
  });

  it('snaps touches to the nearest point and clamps', () => {
    const g = buildChartGeometry(pts(1, 2, 3, 4, 5), 400, 100)!;
    expect(g.indexAt(-50)).toBe(0);
    expect(g.indexAt(190)).toBe(2);
    expect(g.indexAt(9999)).toBe(4);
  });
});

describe('withLivePrice', () => {
  it('replaces the last point with the live price', () => {
    expect(withLivePrice(pts(1, 2), 3, 5000).at(-1)).toEqual({ t: 5000, p: 3 });
  });

  it('returns the same array when nothing changed', () => {
    const points = pts(1, 2);
    expect(withLivePrice(points, 2)).toBe(points);
    expect(withLivePrice(points, undefined)).toBe(points);
  });
});
