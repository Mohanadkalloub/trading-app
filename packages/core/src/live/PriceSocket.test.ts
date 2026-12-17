import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Quote } from '@trading-app/shared';
import { PriceSocket, type ConnectionStatus, type SocketLike } from './PriceSocket';

class FakeSocket implements SocketLike {
  readyState = 0;
  sent: unknown[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;

  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.readyState = 3;
    this.onclose?.();
  }
  // Test helpers
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
  drop() {
    this.close();
  }
}

const quote = (symbol: string, price: number): Quote => ({
  symbol,
  price,
  previousClose: price,
  change: 0,
  changePercent: 0,
  timestamp: 1,
});

function setup() {
  const sockets: FakeSocket[] = [];
  const received: Quote[][] = [];
  const statuses: ConnectionStatus[] = [];
  const feed = new PriceSocket({
    url: 'ws://test',
    createSocket: () => {
      const s = new FakeSocket();
      sockets.push(s);
      return s;
    },
    onQuotes: (q) => received.push(q),
    onStatus: (s) => statuses.push(s),
    random: () => 1, // deterministic backoff: always the upper bound
  });
  return { feed, sockets, received, statuses, current: () => sockets[sockets.length - 1]! };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('PriceSocket', () => {
  it('sends subscriptions made before the socket opened once it opens', () => {
    const { feed, current } = setup();
    feed.start();
    feed.subscribe(['AAPL', 'MSFT']);
    current().open();
    expect(current().sent).toEqual([{ type: 'subscribe', symbols: ['AAPL', 'MSFT'] }]);
  });

  it('ref-counts symbols across subscribers', () => {
    const { feed, current } = setup();
    feed.start();
    current().open();

    const releaseA = feed.subscribe(['AAPL']);
    const releaseB = feed.subscribe(['AAPL', 'TSLA']);
    releaseA();
    expect(feed.subscribedSymbols.sort()).toEqual(['AAPL', 'TSLA']);
    releaseB();
    releaseB(); // idempotent

    expect(current().sent).toEqual([
      { type: 'subscribe', symbols: ['AAPL'] },
      { type: 'subscribe', symbols: ['TSLA'] },
      { type: 'unsubscribe', symbols: ['AAPL', 'TSLA'] },
    ]);
  });

  it('forwards valid quotes and ignores malformed messages', () => {
    const { feed, current, received } = setup();
    feed.start();
    current().open();
    current().receive({ type: 'quotes', quotes: [quote('AAPL', 10)] });
    current().receive({ type: 'quotes', quotes: [{ symbol: 'AAPL' }] });
    current().onmessage?.({ data: 'not json' });
    expect(received).toEqual([[quote('AAPL', 10)]]);
  });

  it('reconnects with backoff and replays subscriptions', () => {
    const { feed, sockets, current, statuses } = setup();
    feed.start();
    current().open();
    feed.subscribe(['NVDA']);

    current().drop();
    expect(statuses.at(-1)).toBe('reconnecting');
    expect(sockets).toHaveLength(1);

    vi.advanceTimersByTime(500); // first retry: min delay
    expect(sockets).toHaveLength(2);
    current().drop();
    vi.advanceTimersByTime(999);
    expect(sockets).toHaveLength(2); // second retry waits longer
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);

    current().open();
    expect(statuses.at(-1)).toBe('open');
    expect(current().sent).toEqual([{ type: 'subscribe', symbols: ['NVDA'] }]);
  });

  it('recycles a connection that goes silent', () => {
    const { feed, sockets, current } = setup();
    feed.start();
    current().open();
    vi.advanceTimersByTime(31_000);
    expect(sockets.length).toBeGreaterThan(1);
  });

  it('does not reconnect after stop()', () => {
    const { feed, sockets, current, statuses } = setup();
    feed.start();
    current().open();
    feed.stop();
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
    expect(statuses.at(-1)).toBe('idle');
  });
});
