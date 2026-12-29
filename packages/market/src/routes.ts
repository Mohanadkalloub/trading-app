import { isRange } from '@trading-app/shared';
import type { Market } from './market';

export interface ApiResponse {
  status: number;
  body: unknown;
}

/**
 * The REST API as a pure function, shared by the Node server and the
 * in-browser demo backend so both answer identically:
 *
 *   GET /health
 *   GET /api/stocks
 *   GET /api/stocks/:symbol
 *   GET /api/stocks/:symbol/history?range=1D|1W|1M|3M|1Y|5Y
 */
export function handleApiRequest(market: Market, url: URL): ApiResponse {
  const path = url.pathname;

  if (path === '/health') return { status: 200, body: { ok: true } };
  if (path === '/api/stocks') return { status: 200, body: market.list() };

  const detail = /^\/api\/stocks\/([A-Za-z.]{1,10})$/.exec(path);
  if (detail) {
    const stock = market.get(detail[1]!);
    return stock ? { status: 200, body: stock } : notFound(`Unknown symbol ${detail[1]}`);
  }

  const history = /^\/api\/stocks\/([A-Za-z.]{1,10})\/history$/.exec(path);
  if (history) {
    const range = url.searchParams.get('range') ?? '1D';
    if (!isRange(range)) return { status: 400, body: { error: `Invalid range ${range}` } };
    const result = market.history(history[1]!, range);
    return result ? { status: 200, body: result } : notFound(`Unknown symbol ${history[1]}`);
  }

  return notFound('Not found');
}

function notFound(error: string): ApiResponse {
  return { status: 404, body: { error } };
}
