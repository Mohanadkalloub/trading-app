'use client';

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PriceSocket, type SocketLike } from './PriceSocket';
import { useQuotesStore } from './quotesStore';

/**
 * Platform hook for pausing the feed: AppState on native, page visibility on
 * web. Receives `resume`/`pause` and returns an unsubscribe function.
 */
export type Lifecycle = (handlers: { resume: () => void; pause: () => void }) => () => void;

const LiveFeedContext = createContext<PriceSocket | null>(null);

/**
 * Owns the app-wide socket. Pauses when the app is hidden (saves battery and
 * data; mobile OSes would kill it anyway) and resumes when it comes back.
 */
export function LiveFeedProvider({
  url,
  lifecycle,
  createSocket,
  children,
}: {
  url: string;
  lifecycle?: Lifecycle;
  /** Override the transport, e.g. the in-memory demo backend. Defaults to a real WebSocket. */
  createSocket?: (url: string) => SocketLike;
  children: ReactNode;
}) {
  const [socket] = useState(
    () =>
      new PriceSocket({
        url,
        createSocket,
        onQuotes: (quotes) => useQuotesStore.getState().apply(quotes),
        onStatus: (status) => useQuotesStore.getState().setStatus(status),
      }),
  );

  useEffect(() => {
    socket.start();
    const unsubscribe = lifecycle?.({ resume: () => socket.start(), pause: () => socket.stop() });
    return () => {
      unsubscribe?.();
      socket.stop();
    };
  }, [socket, lifecycle]);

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
