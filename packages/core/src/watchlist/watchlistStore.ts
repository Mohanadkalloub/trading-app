import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

interface WatchlistState {
  /** Ordered by when they were starred (newest first). */
  symbols: string[];
  toggle: (symbol: string) => void;
  remove: (symbol: string) => void;
}

/**
 * The watchlist is user state, so it lives on the device and survives restarts.
 * Storage is injected (AsyncStorage on native, localStorage on web).
 * With a real backend, this store would become an optimistic cache in front
 * of a /watchlist endpoint; components wouldn't need to change.
 */
export function createWatchlistStore(storage: () => StateStorage, options: { skipHydration?: boolean } = {}) {
  const useWatchlistStore = create<WatchlistState>()(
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
        name: 'trading-app.watchlist',
        version: 1,
        storage: createJSONStorage(storage),
        partialize: (s) => ({ symbols: s.symbols }),
        // Web renders on the server first; it rehydrates after mount to avoid a hydration mismatch.
        skipHydration: options.skipHydration,
      },
    ),
  );

  const useIsWatched = (symbol: string) => useWatchlistStore((s) => s.symbols.includes(symbol));
  const useWatchlistSymbols = () => useWatchlistStore((s) => s.symbols);

  /** False until the saved watchlist has been read, so views don't flash an empty state. */
  const useWatchlistHydrated = () =>
    useSyncExternalStore(
      (onChange) => useWatchlistStore.persist.onFinishHydration(onChange),
      () => useWatchlistStore.persist.hasHydrated(),
      () => false,
    );

  return { useWatchlistStore, useIsWatched, useWatchlistSymbols, useWatchlistHydrated };
}

/** In-memory storage for tests and as a fallback when no persistent storage exists. */
export function memoryStorage(): StateStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
