import { create } from 'zustand';
import type { Quote } from '@trading-app/shared';
import type { ConnectionStatus } from './PriceSocket';

interface QuotesState {
  quotes: Record<string, Quote>;
  status: ConnectionStatus;
  /** Merge quotes, ignoring anything older than what we already have (REST vs socket races). */
  apply: (quotes: Quote[]) => void;
  setStatus: (status: ConnectionStatus) => void;
}

export const useQuotesStore = create<QuotesState>((set) => ({
  quotes: {},
  status: 'idle',
  apply: (incoming) =>
    set((state) => {
      let next: Record<string, Quote> | null = null;
      for (const quote of incoming) {
        const current = state.quotes[quote.symbol];
        if (current && current.timestamp > quote.timestamp) continue;
        if (current && current.price === quote.price && current.timestamp === quote.timestamp) continue;
        next ??= { ...state.quotes };
        next[quote.symbol] = quote;
      }
      return next ? { quotes: next } : state;
    }),
  setStatus: (status) => set({ status }),
}));

/**
 * Per-symbol selector: a row only re-renders when *its* quote changes,
 * which keeps long lists cheap while dozens of prices tick per second.
 */
export const useQuote = (symbol: string) => useQuotesStore((s) => s.quotes[symbol]);

export const useConnectionStatus = () => useQuotesStore((s) => s.status);
