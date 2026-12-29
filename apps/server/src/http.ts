import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApiRequest, type Market } from '@trading-app/market';

export interface HttpOptions {
  /** Artificial delay so the app's loading states are exercised like a real network. */
  latencyMs: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Node HTTP adapter around the shared routes in @trading-app/market (CORS, latency, JSON). */
export function createHttpHandler(market: Market, options: HttpOptions) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });

    const url = new URL(req.url ?? '/', 'http://localhost');
    if (options.latencyMs > 0 && url.pathname !== '/health') await sleep(options.latencyMs);
    const { status, body } = handleApiRequest(market, url);
    send(res, status, body);
  };
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
}
