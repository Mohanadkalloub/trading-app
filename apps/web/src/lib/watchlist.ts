import { useSyncExternalStore } from 'react';
import { createWatchlistStore, memoryStorage } from '@trading-app/core';

// skipHydration: the server renders an empty watchlist, so the client must too
// on its first render. <Providers> rehydrates from localStorage after mount.
export const { useWatchlistStore, useIsWatched, useWatchlistSymbols } = createWatchlistStore(
  () => (typeof window === 'undefined' ? memoryStorage() : window.localStorage),
  { skipHydration: true },
);

/** False until the persisted watchlist has been read, so views can avoid flashing an empty state. */
export function useWatchlistHydrated() {
  return useSyncExternalStore(
    (onChange) => useWatchlistStore.persist.onFinishHydration(onChange),
    () => useWatchlistStore.persist.hasHydrated(),
    () => false,
  );
}
