import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseServerMessage, type ServerMessage, type StockWithQuote } from '@trading-app/shared';
import { createInMemoryBackend } from './inMemoryBackend';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('in-memory backend', () => {
  it('serves the same REST routes as the server', async () => {
    const backend = createInMemoryBackend({ latencyMs: 10 });

    const list = backend.fetch('http://demo/api/stocks');
    await vi.advanceTimersByTimeAsync(10);
    const res = await list;
    expect(res.status).toBe(200);
    expect(((await res.json()) as StockWithQuote[]).length).toBeGreaterThan(10);

    const bad = backend.fetch('http://demo/api/stocks/AAPL/history?range=2W');
    await vi.advanceTimersByTimeAsync(10);
    expect((await bad).status).toBe(400);
  });

  it('honours abort signals like a real fetch', async () => {
    const backend = createInMemoryBackend({ latencyMs: 100 });
    const controller = new AbortController();
    const pending = backend.fetch('http://demo/api/stocks', { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('speaks the WebSocket protocol: open, snapshot, then live quotes', async () => {
    const backend = createInMemoryBackend({ tickMs: 100, market: { activity: 1 } });
    const socket = backend.createSocket();
    const received: ServerMessage[] = [];
    let opened = false;
    socket.onopen = () => (opened = true);
    socket.onmessage = (e) => received.push(parseServerMessage(e.data as string)!);

    await vi.advanceTimersByTimeAsync(60);
    expect(opened).toBe(true);

    socket.send(JSON.stringify({ type: 'subscribe', symbols: ['AAPL'] }));
    await vi.advanceTimersByTimeAsync(1);
    expect(received[0]?.type).toBe('snapshot');

    await vi.advanceTimersByTimeAsync(350);
    const updates = received.filter((m) => m.type === 'quotes');
    expect(updates.length).toBeGreaterThan(0);
    expect(updates.every((m) => m.type === 'quotes' && m.quotes.every((q) => q.symbol === 'AAPL'))).toBe(
      true,
    );
  });

  it('stops ticking when the last socket closes', async () => {
    const backend = createInMemoryBackend({ tickMs: 100 });
    const socket = backend.createSocket();
    let closed = false;
    socket.onclose = () => (closed = true);
    await vi.advanceTimersByTimeAsync(60);
    socket.close();
    await vi.advanceTimersByTimeAsync(1);
    expect(closed).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
