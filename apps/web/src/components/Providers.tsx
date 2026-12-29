'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LiveFeedProvider, type Lifecycle } from '@trading-app/core';
import { useEffect, useState, type ReactNode } from 'react';
import { createBackendSocket } from '@/lib/backend';
import { WS_URL } from '@/lib/config';
import { useWatchlistStore } from '@/lib/watchlist';

/**
 * Pause the feed when the tab is hidden. Browsers throttle background tabs
 * anyway; reconnecting on return gives a fresh snapshot instead of a backlog.
 */
const visibilityLifecycle: Lifecycle = ({ resume, pause }) => {
  const onChange = () => (document.visibilityState === 'visible' ? resume() : pause());
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } } }),
  );

  useEffect(() => {
    void useWatchlistStore.persist.rehydrate();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LiveFeedProvider url={WS_URL} lifecycle={visibilityLifecycle} createSocket={createBackendSocket}>
        {children}
      </LiveFeedProvider>
    </QueryClientProvider>
  );
}
