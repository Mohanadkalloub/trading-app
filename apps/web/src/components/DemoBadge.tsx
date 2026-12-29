'use client';

import { useSyncExternalStore } from 'react';
import { isDemo } from '@/lib/backend';
import styles from './ui/ui.module.css';

const noop = () => () => {};

/**
 * Tells hosted-demo visitors the market runs in their browser. The mode is only
 * known in the browser, so the server renders nothing and the badge appears
 * after hydration (no mismatch).
 */
export function DemoBadge() {
  const demo = useSyncExternalStore(
    noop,
    () => isDemo,
    () => false,
  );
  if (!demo) return null;
  return (
    <span
      className={`${styles.badge} ${styles.badgeOff}`}
      title="Simulated market running in your browser. Run the project locally for the WebSocket server."
    >
      Demo
    </span>
  );
}
