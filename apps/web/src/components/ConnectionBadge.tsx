'use client';

import { useConnectionStatus } from '@trading-app/core';
import styles from './ui/ui.module.css';

const LABEL = {
  idle: 'Offline',
  connecting: 'Connecting',
  open: 'Live',
  reconnecting: 'Reconnecting',
} as const;

/** Users should always know whether the prices they see are live. */
export function ConnectionBadge() {
  const status = useConnectionStatus();
  const tone = status === 'open' ? styles.badgeLive : status === 'idle' ? styles.badgeOff : styles.badgeWait;
  return (
    <span className={`${styles.badge} ${tone}`} role="status" aria-label={`Price feed ${LABEL[status]}`}>
      <span className={styles.dot} />
      {LABEL[status]}
    </span>
  );
}
