'use client';

import {
  formatChange,
  formatPercent,
  formatPointTime,
  formatPrice,
  percentChange,
  RANGE_LABEL,
  useLiveSubscription,
  useQuote,
  withLivePrice,
} from '@trading-app/core';
import { RANGES, type Range } from '@trading-app/shared';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useHistory, useStock } from '@/lib/stocks';
import { trendVar } from '@/lib/theme';
import { PriceChart } from './PriceChart';
import { ChartSkeleton, StockDetailSkeleton } from './skeletons';
import { StarButton } from './StarButton';
import styles from './StockDetail.module.css';
import { FlashingPrice } from './ui/FlashingPrice';
import { BackIcon } from './ui/icons';
import { StateView } from './ui/StateView';
import { SymbolAvatar } from './ui/SymbolAvatar';

export function StockDetail({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<Range>('1D');
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  useLiveSubscription(useMemo(() => [symbol], [symbol]));
  const stock = useStock(symbol);
  const history = useHistory(symbol, range);
  const quote = useQuote(symbol);

  const points = useMemo(
    () => withLivePrice(history.data?.points ?? [], quote?.price),
    [history.data, quote?.price],
  );

  if (stock.isPending) return <StockDetailSkeleton />;
  if (stock.error || !quote) {
    return (
      <StateView
        kind="error"
        message={stock.error?.message ?? 'No price available'}
        onRetry={() => void stock.refetch()}
      />
    );
  }

  const first = points[0]?.p ?? quote.previousClose;
  const scrubbed = scrubIndex !== null ? points[scrubIndex] : undefined;
  const shownPrice = scrubbed?.p ?? quote.price;

  // For "today", change is vs. previous close (what every broker shows); otherwise vs. the range start.
  const base = range === '1D' ? quote.previousClose : first;
  const change = shownPrice - base;
  const changePct = percentChange(base, shownPrice);
  const lineColor = trendVar(range === '1D' ? quote.price - quote.previousClose : quote.price - first);

  let high = -Infinity;
  let low = Infinity;
  for (const { p } of points) {
    if (p > high) high = p;
    if (p < low) low = p;
  }

  return (
    <article className={styles.detail}>
      <Link href="/" className={styles.back}>
        <BackIcon /> All stocks
      </Link>

      <header className={styles.header}>
        <SymbolAvatar symbol={symbol} size={52} />
        <div className={styles.titles}>
          <h1 className={styles.name}>{stock.data.name}</h1>
          <p className={styles.meta}>
            {symbol} · {stock.data.sector} · {stock.data.currency}
          </p>
        </div>
        <StarButton symbol={symbol} size={22} />
      </header>

      <section className={styles.priceBlock} aria-live="polite">
        {scrubbed ? (
          <span className={`num ${styles.price}`}>{formatPrice(scrubbed.p)}</span>
        ) : (
          <FlashingPrice value={quote.price} className={styles.price} />
        )}
        <p className={`num ${styles.change}`} style={{ color: trendVar(change) }}>
          {formatChange(change)} ({formatPercent(changePct)})
          <span className={styles.changeLabel}>
            {scrubbed ? formatPointTime(scrubbed.t, range) : RANGE_LABEL[range]}
          </span>
        </p>
      </section>

      <section className={styles.chartCard}>
        <div className={styles.ranges} role="tablist" aria-label="Chart range">
          {RANGES.map((r) => (
            <button key={r} role="tab" aria-selected={r === range} onClick={() => setRange(r)}>
              {r}
            </button>
          ))}
        </div>
        {history.error ? (
          <StateView kind="error" message={history.error.message} onRetry={() => void history.refetch()} />
        ) : history.isPending ? (
          <ChartSkeleton />
        ) : (
          <div className={styles.chartArea} data-stale={history.isPlaceholderData || undefined}>
            <PriceChart
              points={points}
              range={range}
              color={lineColor}
              baseline={range === '1D' ? quote.previousClose : undefined}
              onScrub={setScrubIndex}
            />
          </div>
        )}
      </section>

      <dl className={styles.stats}>
        <Stat label="Previous close" value={formatPrice(quote.previousClose)} />
        <Stat label="Today's change" value={formatChange(quote.change)} color={trendVar(quote.change)} />
        <Stat label={`${range} high`} value={Number.isFinite(high) ? formatPrice(high) : '—'} />
        <Stat label={`${range} low`} value={Number.isFinite(low) ? formatPrice(low) : '—'} />
      </dl>

      <p className={styles.disclaimer}>Simulated data for demonstration. Not investment advice.</p>
    </article>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className={styles.stat}>
      <dt>{label}</dt>
      <dd className="num" style={{ color }}>
        {value}
      </dd>
    </div>
  );
}
