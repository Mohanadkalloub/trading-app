import { describe, expect, it } from 'vitest';
import { RANGES } from '@trading-app/shared';
import { Market } from './market';
import { createRng } from './random';

const NOW = Date.UTC(2026, 0, 15, 15, 0, 0);
const make = () => new Market(undefined, { rng: createRng(42), now: () => NOW, activity: 1 });

describe('Market', () => {
  it('lists the catalogue with consistent quotes', () => {
    for (const { quote } of make().list()) {
      expect(quote.price).toBeGreaterThan(0);
      expect(quote.change).toBeCloseTo(quote.price - quote.previousClose, 2);
    }
  });

  it('ticks every active symbol and notifies listeners', () => {
    const market = make();
    const received: string[] = [];
    market.onQuotes((qs) => received.push(...qs.map((q) => q.symbol)));
    const changed = market.tick(1000);
    expect(changed.length).toBeGreaterThan(0);
    expect(received).toEqual(changed.map((q) => q.symbol));
  });

  it('never produces non-positive prices', () => {
    const market = make();
    for (let i = 0; i < 5000; i++) market.tick(60_000);
    expect(market.list().every((s) => s.quote.price > 0)).toBe(true);
  });

  it.each(RANGES)('history for %s ends at the live price and is time-ordered', (range) => {
    const market = make();
    const history = market.history('AAPL', range)!;
    const last = history.points.at(-1)!;
    expect(last.p).toBe(market.get('AAPL')!.quote.price);
    expect(last.t).toBe(NOW);
    for (let i = 1; i < history.points.length; i++) {
      expect(history.points[i]!.t).toBeGreaterThan(history.points[i - 1]!.t);
    }
  });

  it('1D history starts at the previous close', () => {
    const market = make();
    const { points } = market.history('MSFT', '1D')!;
    expect(points[0]!.p).toBeCloseTo(market.get('MSFT')!.quote.previousClose, 1);
  });

  it('history is stable between requests', () => {
    const market = make();
    expect(market.history('NVDA', '1Y')).toEqual(market.history('NVDA', '1Y'));
  });

  it('returns undefined for unknown symbols', () => {
    expect(make().history('NOPE', '1D')).toBeUndefined();
    expect(make().get('NOPE')).toBeUndefined();
  });
});
