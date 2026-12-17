import { createWatchlistStore, memoryStorage } from '@trading-app/core';

// skipHydration: the server renders an empty watchlist, so the client must too
// on its first render. <Providers> rehydrates from localStorage after mount.
export const { useWatchlistStore, useIsWatched, useWatchlistSymbols, useWatchlistHydrated } =
  createWatchlistStore(() => (typeof window === 'undefined' ? memoryStorage() : window.localStorage), {
    skipHydration: true,
  });
