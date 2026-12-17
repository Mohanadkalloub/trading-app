import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { RANGE_CONFIG, type Range } from '@trading-app/shared';
import { useQuotesStore } from '../live/quotesStore';
import type { StocksApi } from './api';

/** Query keys in one place so invalidation stays consistent as the app grows. */
export const stockKeys = {
  all: ['stocks'] as const,
  list: () => [...stockKeys.all, 'list'] as const,
  detail: (symbol: string) => [...stockKeys.all, 'detail', symbol] as const,
  history: (symbol: string, range: Range) => [...stockKeys.all, 'history', symbol, range] as const,
};

/**
 * Data hooks bound to an API client. Each app creates them once with its own
 * client (see `src/lib/stocks.ts` in each app).
 */
export function createStockQueries(api: StocksApi) {
  /**
   * Static stock metadata from REST. The REST quotes seed the live store so the
   * list renders prices immediately; the socket takes over from there.
   */
  function useStocks() {
    const query = useQuery({
      queryKey: stockKeys.list(),
      queryFn: ({ signal }) => api.list(signal),
      staleTime: 5 * 60_000,
    });

    useEffect(() => {
      if (query.data) useQuotesStore.getState().apply(query.data.map((s) => s.quote));
    }, [query.data]);

    return query;
  }

  function useStock(symbol: string) {
    const query = useQuery({
      queryKey: stockKeys.detail(symbol),
      queryFn: ({ signal }) => api.get(symbol, signal),
      staleTime: 5 * 60_000,
    });

    useEffect(() => {
      if (query.data) useQuotesStore.getState().apply([query.data.quote]);
    }, [query.data]);

    return query;
  }

  function useHistory(symbol: string, range: Range) {
    return useQuery({
      queryKey: stockKeys.history(symbol, range),
      queryFn: ({ signal }) => api.history(symbol, range, signal),
      // A point older than one step is stale; refresh on that cadence.
      staleTime: RANGE_CONFIG[range].step,
      // Keep the old chart on screen while switching ranges instead of flashing a spinner.
      placeholderData: keepPreviousData,
    });
  }

  return { useStocks, useStock, useHistory };
}
