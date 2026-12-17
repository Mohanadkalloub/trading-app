'use client';

import { useQuote } from '@trading-app/core';
import type { Stock } from '@trading-app/shared';
import Link from 'next/link';
import { memo } from 'react';
import { StarButton } from './StarButton';
import styles from './StockRow.module.css';
import { ChangePill } from './ui/ChangePill';
import { FlashingPrice } from './ui/FlashingPrice';
import { SymbolAvatar } from './ui/SymbolAvatar';

/**
 * Memoised on the static stock; the live quote comes from a per-symbol store
 * selector, so a tick re-renders exactly one row. The star is a sibling of the
 * link (never nested interactive elements).
 */
export const StockRow = memo(function StockRow({ stock, active }: { stock: Stock; active: boolean }) {
  const quote = useQuote(stock.symbol);

  return (
    <li className={styles.row} data-symbol={stock.symbol} data-active={active || undefined}>
      <Link
        href={`/stocks/${stock.symbol}`}
        className={styles.link}
        aria-current={active ? 'page' : undefined}
        aria-label={`${stock.name}, ${stock.symbol}`}
      >
        <SymbolAvatar symbol={stock.symbol} />
        <span className={styles.names}>
          <span className={styles.symbol}>{stock.symbol}</span>
          <span className={styles.name}>{stock.name}</span>
        </span>
        <span className={styles.prices}>
          {quote ? (
            <>
              <FlashingPrice value={quote.price} className={styles.price} />
              <ChangePill percent={quote.changePercent} />
            </>
          ) : (
            <span className={styles.placeholder}>—</span>
          )}
        </span>
      </Link>
      <StarButton symbol={stock.symbol} />
    </li>
  );
});
