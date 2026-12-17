import detail from './StockDetail.module.css';
import row from './StockRow.module.css';
import { Skeleton } from './ui/Skeleton';
import cards from './WatchlistOverview.module.css';

/**
 * Loading placeholders that reuse each view's real layout styles, so the
 * skeleton and the loaded content occupy exactly the same space.
 */

export function StockRowsSkeleton({ count = 10 }: { count?: number }) {
  return (
    <ul aria-busy="true" aria-label="Loading stocks" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={row.row}>
          <span className={row.link}>
            <Skeleton width={40} height={40} radius={10} />
            <span className={row.names}>
              <Skeleton width={52} height={15} />
              <Skeleton width={`${50 + ((i * 17) % 35)}%`} height={12} />
            </span>
            <span className={row.prices}>
              <Skeleton width={70} height={15} />
              <Skeleton width={76} height={22} />
            </span>
          </span>
          <Skeleton width={20} height={20} radius="50%" style={{ margin: 8 }} />
        </li>
      ))}
    </ul>
  );
}

export function ChartSkeleton({ height = 320 }: { height?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading chart">
      <Skeleton height={height} radius={10} />
    </div>
  );
}

export function StockDetailSkeleton() {
  return (
    <div className={detail.detail} aria-busy="true" aria-label="Loading stock">
      <div className={detail.header}>
        <Skeleton width={52} height={52} radius={10} />
        <div className={detail.titles} style={{ display: 'grid', gap: 8 }}>
          <Skeleton width={180} height={22} />
          <Skeleton width={220} height={14} />
        </div>
      </div>
      <div className={detail.priceBlock} style={{ display: 'grid', gap: 10 }}>
        <Skeleton width={220} height={44} radius={8} />
        <Skeleton width={160} height={16} />
      </div>
      <div className={detail.chartCard}>
        <Skeleton width={260} height={28} radius={999} style={{ marginBottom: 12 }} />
        <ChartSkeleton />
      </div>
      <div className={detail.stats}>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={detail.stat} style={{ display: 'grid', gap: 8 }}>
            <Skeleton width="60%" height={12} />
            <Skeleton width="45%" height={18} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WatchCardsSkeleton({ count }: { count: number }) {
  return (
    <ul className={cards.grid} aria-busy="true" aria-label="Loading watchlist">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={cards.card}>
          <span className={cards.cardLink}>
            <span className={cards.cardHead}>
              <Skeleton width={36} height={36} radius={10} />
              <span style={{ display: 'grid', gap: 6, flex: 1 }}>
                <Skeleton width={50} height={14} />
                <Skeleton width="70%" height={12} />
              </span>
            </span>
            <span className={cards.cardPrice}>
              <Skeleton width={110} height={24} />
              <Skeleton width={76} height={22} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
