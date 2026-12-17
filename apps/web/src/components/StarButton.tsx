'use client';

import { useIsWatched, useWatchlistStore } from '@/lib/watchlist';
import { StarIcon } from './ui/icons';
import styles from './ui/ui.module.css';

export function StarButton({ symbol, size = 20 }: { symbol: string; size?: number }) {
  const watched = useIsWatched(symbol);
  const toggle = useWatchlistStore((s) => s.toggle);

  return (
    <button
      type="button"
      onClick={() => toggle(symbol)}
      aria-pressed={watched}
      aria-label={watched ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`}
      title={watched ? 'Remove from watchlist' : 'Add to watchlist'}
      className={`${styles.star} ${watched ? styles.starOn : ''}`}
    >
      <StarIcon size={size} filled={watched} />
    </button>
  );
}
