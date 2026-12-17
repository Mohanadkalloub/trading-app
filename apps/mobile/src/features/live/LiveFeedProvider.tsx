import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { WS_URL } from '@/config';
import { PriceSocket } from './PriceSocket';
import { useQuotesStore } from './quotesStore';

const LiveFeedContext = createContext<PriceSocket | null>(null);

/**
 * Owns the app-wide socket. Disconnects in the background (saves battery and
 * data; the OS would kill it anyway) and reconnects when the app returns.
 */
export function LiveFeedProvider({ children, url = WS_URL }: { children: ReactNode; url?: string }) {
  const [socket] = useState(
    () =>
      new PriceSocket({
        url,
        onQuotes: (quotes) => useQuotesStore.getState().apply(quotes),
        onStatus: (status) => useQuotesStore.getState().setStatus(status),
      }),
  );

  useEffect(() => {
    socket.start();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') socket.start();
      else if (state === 'background') socket.stop();
    });
    return () => {
      sub.remove();
      socket.stop();
    };
  }, [socket]);

  return <LiveFeedContext.Provider value={socket}>{children}</LiveFeedContext.Provider>;
}

/** Keeps the given symbols streaming while the calling component is mounted. */
export function useLiveSubscription(symbols: readonly string[]) {
  const socket = useContext(LiveFeedContext);
  if (!socket) throw new Error('useLiveSubscription must be used inside <LiveFeedProvider>');

  // Stable key so a new array with the same symbols doesn't resubscribe.
  const key = useMemo(() => [...new Set(symbols)].sort().join(','), [symbols]);

  const release = useRef<(() => void) | null>(null);

  // Subscribe to the new set *before* releasing the old one, so symbols present
  // in both (e.g. while scrolling a list) never bounce through unsubscribe.
  useEffect(() => {
    const next = key ? socket.subscribe(key.split(',')) : null;
    release.current?.();
    release.current = next;
  }, [socket, key]);

  useEffect(
    () => () => {
      release.current?.();
      release.current = null;
    },
    [socket],
  );
}
