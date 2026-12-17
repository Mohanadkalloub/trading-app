import { beforeEach, describe, expect, it } from 'vitest';
import type { Quote } from '@trading-app/shared';
import { useQuotesStore } from './quotesStore';

const q = (symbol: string, price: number, timestamp: number): Quote => ({
  symbol,
  price,
  previousClose: 100,
  change: price - 100,
  changePercent: price - 100,
  timestamp,
});

beforeEach(() => useQuotesStore.setState({ quotes: {} }));

describe('quotesStore.apply', () => {
  it('keeps the newest quote when REST and socket race', () => {
    const { apply } = useQuotesStore.getState();
    apply([q('AAPL', 101, 2)]);
    apply([q('AAPL', 99, 1)]); // stale REST response arriving late
    expect(useQuotesStore.getState().quotes.AAPL?.price).toBe(101);
  });

  it('only replaces the objects that changed (so other rows do not re-render)', () => {
    const { apply } = useQuotesStore.getState();
    apply([q('AAPL', 101, 1), q('MSFT', 200, 1)]);
    const before = useQuotesStore.getState().quotes;
    apply([q('AAPL', 102, 2)]);
    const after = useQuotesStore.getState().quotes;
    expect(after.MSFT).toBe(before.MSFT);
    expect(after.AAPL).not.toBe(before.AAPL);
  });

  it('is a no-op for duplicates', () => {
    const { apply } = useQuotesStore.getState();
    apply([q('AAPL', 101, 1)]);
    const before = useQuotesStore.getState();
    apply([q('AAPL', 101, 1)]);
    expect(useQuotesStore.getState()).toBe(before);
  });
});
