import type { History, Range, StockWithQuote } from '@ticker/shared';
import { API_URL } from '@/config';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { signal });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError(`Can't reach the price server at ${API_URL}. Is it running?`);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  }
  return res.json() as Promise<T>;
}

export const stocksApi = {
  list: (signal?: AbortSignal) => get<StockWithQuote[]>('/api/stocks', signal),
  get: (symbol: string, signal?: AbortSignal) =>
    get<StockWithQuote>(`/api/stocks/${encodeURIComponent(symbol)}`, signal),
  history: (symbol: string, range: Range, signal?: AbortSignal) =>
    get<History>(`/api/stocks/${encodeURIComponent(symbol)}/history?range=${range}`, signal),
};
