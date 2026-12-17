'use client';

import { useLiveSubscription } from '@trading-app/core';
import { usePathname } from 'next/navigation';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { useStocks } from '@/lib/stocks';
import { useVisibleSymbols } from '@/lib/useVisibleSymbols';
import { useWatchlistSymbols } from '@/lib/watchlist';
import styles from './StockList.module.css';
import { StockRowsSkeleton } from './skeletons';
import { StockRow } from './StockRow';
import { SearchIcon, StarIcon } from './ui/icons';
import { StateView } from './ui/StateView';

type Filter = 'all' | 'watchlist';

export function StockList() {
  const { data, error, isPending, refetch } = useStocks();
  const watchlist = useWatchlistSymbols();
  const pathname = usePathname();
  const activeSymbol = pathname.startsWith('/stocks/')
    ? decodeURIComponent(pathname.split('/')[2] ?? '')
    : null;

  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());

  const stocks = useMemo(() => {
    let list = data ?? [];
    if (filter === 'watchlist') {
      const bySymbol = new Map(list.map((s) => [s.symbol, s]));
      list = watchlist.flatMap((symbol) => bySymbol.get(symbol) ?? []);
    }
    if (query) {
      list = list.filter(
        (s) => s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query),
      );
    }
    return list;
  }, [data, filter, watchlist, query]);

  const scroller = useRef<HTMLDivElement>(null);
  const visible = useVisibleSymbols(scroller, [stocks]);
  useLiveSubscription(visible);

  return (
    <div className={styles.container}>
      <div className={styles.controls}>
        <label className={styles.search}>
          <SearchIcon />
          <span className="visually-hidden">Search stocks</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or company"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className={styles.tabs} role="tablist" aria-label="Filter stocks">
          <button role="tab" aria-selected={filter === 'all'} onClick={() => setFilter('all')}>
            All stocks
          </button>
          <button role="tab" aria-selected={filter === 'watchlist'} onClick={() => setFilter('watchlist')}>
            <StarIcon size={14} filled={filter === 'watchlist'} /> Watchlist
            {watchlist.length > 0 && <span className={styles.count}>{watchlist.length}</span>}
          </button>
        </div>
      </div>

      <div ref={scroller} className={styles.scroller}>
        {isPending ? (
          <StockRowsSkeleton />
        ) : error ? (
          <StateView kind="error" message={error.message} onRetry={() => void refetch()} />
        ) : stocks.length === 0 ? (
          filter === 'watchlist' && !query ? (
            <StateView
              kind="empty"
              icon={<StarIcon size={34} />}
              title="Your watchlist is empty"
              message="Star any stock to follow its price here."
            />
          ) : (
            <StateView kind="empty" icon="⌕" title="No matches" message={`Nothing matches “${search}”.`} />
          )
        ) : (
          <ul className={styles.list}>
            {stocks.map((stock) => (
              <StockRow key={stock.symbol} stock={stock} active={stock.symbol === activeSymbol} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
