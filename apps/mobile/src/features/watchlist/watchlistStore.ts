import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface WatchlistState {
  /** Ordered by when they were starred (newest first). */
  symbols: string[];
  toggle: (symbol: string) => void;
  remove: (symbol: string) => void;
}

/**
 * The watchlist is user state, so it lives on the device and survives restarts.
 * With a real backend, this store would become an optimistic cache in front
 * of a /watchlist endpoint; components wouldn't need to change.
 */
export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set) => ({
      symbols: [],
      toggle: (symbol) =>
        set((s) => ({
          symbols: s.symbols.includes(symbol)
            ? s.symbols.filter((x) => x !== symbol)
            : [symbol, ...s.symbols],
        })),
      remove: (symbol) => set((s) => ({ symbols: s.symbols.filter((x) => x !== symbol) })),
    }),
    {
      name: 'ticker.watchlist',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ symbols: s.symbols }),
    },
  ),
);

export const useIsWatched = (symbol: string) => useWatchlistStore((s) => s.symbols.includes(symbol));

export const useWatchlistSymbols = () => useWatchlistStore((s) => s.symbols);
