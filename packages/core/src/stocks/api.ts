import type { History, Range, StockWithQuote } from '@trading-app/shared';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type StocksApi = ReturnType<typeof createStocksApi>;

/**
 * REST client. The base URL is injected because each platform resolves it
 * differently (Expo dev host vs. a web env var); everything else is shared.
 */
export function createStocksApi(baseUrl: string, fetchImpl: typeof fetch = (...a) => fetch(...a)) {
  const root = baseUrl.replace(/\/$/, '');

  async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(`${root}${path}`, { signal });
    } catch (error) {
      if ((error as Error).name === 'AbortError') throw error;
      throw new ApiError(`Can't reach the price server at ${root}. Is it running?`);
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
    }
    return res.json() as Promise<T>;
  }

  return {
    list: (signal?: AbortSignal) => get<StockWithQuote[]>('/api/stocks', signal),
    get: (symbol: string, signal?: AbortSignal) =>
      get<StockWithQuote>(`/api/stocks/${encodeURIComponent(symbol)}`, signal),
    history: (symbol: string, range: Range, signal?: AbortSignal) =>
      get<History>(`/api/stocks/${encodeURIComponent(symbol)}/history?range=${range}`, signal),
  };
}
