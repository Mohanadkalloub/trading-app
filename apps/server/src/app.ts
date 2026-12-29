import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createHttpHandler } from './http';
import { Market, type MarketOptions } from '@trading-app/market';
import { attachPriceSocket } from './socket';

export interface AppOptions {
  port: number;
  host?: string;
  tickMs: number;
  latencyMs: number;
  market?: MarketOptions;
}

/** Wires the market, REST API and WebSocket feed. Kept separate from index.ts so tests can boot it. */
export async function startApp(options: AppOptions) {
  const market = new Market(undefined, options.market);
  const server = createServer(createHttpHandler(market, { latencyMs: options.latencyMs }));
  const socket = attachPriceSocket(server, market);

  let last = Date.now();
  const ticker = setInterval(() => {
    const now = Date.now();
    market.tick(now - last);
    last = now;
  }, options.tickMs);

  await new Promise<void>((resolve) => server.listen(options.port, options.host ?? '0.0.0.0', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    port,
    market,
    async close() {
      clearInterval(ticker);
      socket.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
