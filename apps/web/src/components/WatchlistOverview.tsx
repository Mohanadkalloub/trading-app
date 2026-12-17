'use client';

import { useLiveSubscription, useQuote } from '@trading-app/core';
import type { Stock } from '@trading-app/shared';
import Link from 'next/link';
import { useMemo } from 'react';
import { useStocks } from '@/lib/stocks';
import { useWatchlistHydrated, useWatchlistSymbols } from '@/lib/watchlist';
import { WatchCardsSkeleton } from './skeletons';
import { StarButton } from './StarButton';
import { ChangePill } from './ui/ChangePill';
import { FlashingPrice } from './ui/FlashingPrice';
import { StarIcon } from './ui/icons';
import { StateView } from './ui/StateView';
import { SymbolAvatar } from './ui/SymbolAvatar';
import styles from './WatchlistOverview.module.css';

/** Home pane on desktop: the user's starred stocks as live cards. */
export function WatchlistOverview() {
  const { data, isPending, error, refetch } = useStocks();
  const symbols = useWatchlistSymbols();
  const hydrated = useWatchlistHydrated();
  useLiveSubscription(symbols);

  const stocks = useMemo(() => {
    const bySymbol = new Map((data ?? []).map((s) => [s.symbol, s]));
    return symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  }, [data, symbols]);

  return (
    <section className={styles.overview} aria-labelledby="watchlist-title">
      <h1 id="watchlist-title" className={styles.title}>
        Your watchlist
      </h1>
      {!hydrated || (isPending && symbols.length > 0) ? (
        <WatchCardsSkeleton count={Math.max(symbols.length, 3)} />
      ) : error ? (
        <StateView kind="error" message={error.message} onRetry={() => void refetch()} />
      ) : stocks.length === 0 ? (
        <StateView
          kind="empty"
          icon={<StarIcon size={34} />}
          title="Nothing here yet"
          message="Pick a stock from the list to see its chart, and star the ones you want to follow."
        />
      ) : (
        <ul className={styles.grid}>
          {stocks.map((stock) => (
            <WatchCard key={stock.symbol} stock={stock} />
          ))}
        </ul>
      )}
    </section>
  );
}

function WatchCard({ stock }: { stock: Stock }) {
  const quote = useQuote(stock.symbol);
  return (
    <li className={styles.card}>
      <Link
        href={`/stocks/${stock.symbol}`}
        className={styles.cardLink}
        aria-label={`${stock.name}, ${stock.symbol}`}
      >
        <span className={styles.cardHead}>
          <SymbolAvatar symbol={stock.symbol} size={36} />
          <span>
            <span className={styles.symbol}>{stock.symbol}</span>
            <span className={styles.name}>{stock.name}</span>
          </span>
        </span>
        {quote && (
          <span className={styles.cardPrice}>
            <FlashingPrice value={quote.price} className={styles.price} />
            <ChangePill percent={quote.changePercent} />
          </span>
        )}
      </Link>
      <span className={styles.star}>
        <StarButton symbol={stock.symbol} />
      </span>
    </li>
  );
}
