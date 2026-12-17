import type { IncomingMessage, ServerResponse } from 'node:http';
import { isRange } from '@trading-app/shared';
import type { Market } from './market';

export interface HttpOptions {
  /** Artificial delay so the app's loading states are exercised like a real network. */
  latencyMs: number;
}

type Handler = (params: Record<string, string>, url: URL) => { status: number; body: unknown };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * REST API:
 *   GET /health
 *   GET /api/stocks
 *   GET /api/stocks/:symbol
 *   GET /api/stocks/:symbol/history?range=1D|1W|1M|3M|1Y|5Y
 */
export function createHttpHandler(market: Market, options: HttpOptions) {
  const routes: Array<[RegExp, Handler]> = [
    [/^\/health$/, () => ({ status: 200, body: { ok: true } })],
    [/^\/api\/stocks$/, () => ({ status: 200, body: market.list() })],
    [
      /^\/api\/stocks\/(?<symbol>[A-Za-z.]{1,10})$/,
      ({ symbol }) => {
        const stock = market.get(symbol!);
        return stock ? { status: 200, body: stock } : notFound(`Unknown symbol ${symbol}`);
      },
    ],
    [
      /^\/api\/stocks\/(?<symbol>[A-Za-z.]{1,10})\/history$/,
      ({ symbol }, url) => {
        const range = url.searchParams.get('range') ?? '1D';
        if (!isRange(range)) return { status: 400, body: { error: `Invalid range ${range}` } };
        const history = market.history(symbol!, range);
        return history ? { status: 200, body: history } : notFound(`Unknown symbol ${symbol}`);
      },
    ],
  ];

  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });

    const url = new URL(req.url ?? '/', 'http://localhost');
    for (const [pattern, handler] of routes) {
      const match = pattern.exec(url.pathname);
      if (!match) continue;
      if (options.latencyMs > 0 && url.pathname !== '/health') await sleep(options.latencyMs);
      const { status, body } = handler(match.groups ?? {}, url);
      return send(res, status, body);
    }
    send(res, 404, { error: 'Not found' });
  };
}

function notFound(error: string) {
  return { status: 404, body: { error } };
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
}
