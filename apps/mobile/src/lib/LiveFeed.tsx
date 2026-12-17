import { LiveFeedProvider, type Lifecycle } from '@trading-app/core';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { WS_URL } from '@/config';

/** Native lifecycle: drop the socket in the background, reconnect in the foreground. */
const appStateLifecycle: Lifecycle = ({ resume, pause }) => {
  const sub = AppState.addEventListener('change', (state) => {
    if (state === 'active') resume();
    else if (state === 'background') pause();
  });
  return () => sub.remove();
};

export function AppLiveFeed({ children }: { children: ReactNode }) {
  return (
    <LiveFeedProvider url={WS_URL} lifecycle={appStateLifecycle}>
      {children}
    </LiveFeedProvider>
  );
}
