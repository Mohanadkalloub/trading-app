import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { parseServerMessage, type ServerMessage, type StockWithQuote } from '@trading-app/shared';
import { startApp } from './app';

let app: Awaited<ReturnType<typeof startApp>>;
let base: string;

beforeAll(async () => {
  app = await startApp({ port: 0, host: '127.0.0.1', tickMs: 50, latencyMs: 0, market: { activity: 1 } });
  base = `127.0.0.1:${app.port}`;
});
afterAll(() => app.close());

describe('REST', () => {
  it('GET /api/stocks', async () => {
    const res = await fetch(`http://${base}/api/stocks`);
    const body = (await res.json()) as StockWithQuote[];
    expect(res.status).toBe(200);
    expect(body.length).toBeGreaterThan(10);
    expect(body[0]).toMatchObject({ symbol: expect.any(String), quote: { price: expect.any(Number) } });
  });

  it('GET history validates range and symbol', async () => {
    expect((await fetch(`http://${base}/api/stocks/AAPL/history?range=1W`)).status).toBe(200);
    expect((await fetch(`http://${base}/api/stocks/AAPL/history?range=2W`)).status).toBe(400);
    expect((await fetch(`http://${base}/api/stocks/NOPE/history`)).status).toBe(404);
  });
});

describe('WebSocket', () => {
  const connect = () =>
    new Promise<{ ws: WebSocket; next: () => Promise<ServerMessage> }>((resolve) => {
      const ws = new WebSocket(`ws://${base}/ws`);
      const queue: ServerMessage[] = [];
      const waiters: Array<(m: ServerMessage) => void> = [];
      ws.on('message', (d) => {
        const m = parseServerMessage(d.toString())!;
        const w = waiters.shift();
        if (w) w(m);
        else queue.push(m);
      });
      const next = () =>
        new Promise<ServerMessage>((r) => {
          const m = queue.shift();
          if (m) r(m);
          else waiters.push(r);
        });
      ws.on('open', () => resolve({ ws, next }));
    });

  it('sends a snapshot then only the subscribed symbols', async () => {
    const { ws, next } = await connect();
    ws.send(JSON.stringify({ type: 'subscribe', symbols: ['aapl', 'UNKNOWN'] }));

    const snapshot = await next();
    expect(snapshot.type).toBe('snapshot');
    expect(snapshot.type === 'snapshot' && snapshot.quotes.map((q) => q.symbol)).toEqual(['AAPL']);

    const update = await next();
    expect(update.type).toBe('quotes');
    expect(update.type === 'quotes' && update.quotes.every((q) => q.symbol === 'AAPL')).toBe(true);
    ws.close();
  });

  it('answers pings and rejects malformed input', async () => {
    const { ws, next } = await connect();
    ws.send(JSON.stringify({ type: 'ping', id: 7 }));
    expect(await next()).toEqual({ type: 'pong', id: 7 });
    ws.send('garbage');
    expect((await next()).type).toBe('error');
    ws.close();
  });
});
