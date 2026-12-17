import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { RANGE_CONFIG, type Range } from '@ticker/shared';
import { useQuotesStore } from '@/features/live/quotesStore';
import { stocksApi } from './api';

/** Query keys in one place so invalidation stays consistent as the app grows. */
export const stockKeys = {
  all: ['stocks'] as const,
  list: () => [...stockKeys.all, 'list'] as const,
  detail: (symbol: string) => [...stockKeys.all, 'detail', symbol] as const,
  history: (symbol: string, range: Range) => [...stockKeys.all, 'history', symbol, range] as const,
};

/**
 * Static stock metadata from REST. The REST quotes seed the live store so the
 * list renders prices immediately; the socket takes over from there.
 */
export function useStocks() {
  const query = useQuery({
    queryKey: stockKeys.list(),
    queryFn: ({ signal }) => stocksApi.list(signal),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (query.data) useQuotesStore.getState().apply(query.data.map((s) => s.quote));
  }, [query.data]);

  return query;
}

export function useStock(symbol: string) {
  const query = useQuery({
    queryKey: stockKeys.detail(symbol),
    queryFn: ({ signal }) => stocksApi.get(symbol, signal),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (query.data) useQuotesStore.getState().apply([query.data.quote]);
  }, [query.data]);

  return query;
}

export function useHistory(symbol: string, range: Range) {
  return useQuery({
    queryKey: stockKeys.history(symbol, range),
    queryFn: ({ signal }) => stocksApi.history(symbol, range, signal),
    // A point older than one step is stale; refresh on that cadence.
    staleTime: RANGE_CONFIG[range].step,
    // Keep the old chart on screen while switching ranges instead of flashing a spinner.
    placeholderData: keepPreviousData,
  });
}
