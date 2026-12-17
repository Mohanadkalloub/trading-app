import { useMemo } from 'react';
import { StockList } from '@/features/stocks/StockList';
import { useStocks } from '@/lib/stocks';
import { useWatchlistHydrated, useWatchlistSymbols } from '@/lib/watchlist';
import { StateView } from '@/ui/StateView';
import { StockRowsSkeleton } from '@/ui/skeletons';

export default function WatchlistScreen() {
  const { data, error, isPending, refetch } = useStocks();
  const symbols = useWatchlistSymbols();
  const hydrated = useWatchlistHydrated();

  const stocks = useMemo(() => {
    const bySymbol = new Map((data ?? []).map((s) => [s.symbol, s]));
    return symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  }, [data, symbols]);

  // Wait for the saved watchlist before deciding it's empty.
  if (isPending || !hydrated) return <StockRowsSkeleton count={Math.max(symbols.length, 3)} />;
  if (error) return <StateView kind="error" message={error.message} onRetry={refetch} />;

  return (
    <StockList
      stocks={stocks}
      empty={
        <StateView
          kind="empty"
          icon="star-outline"
          title="Your watchlist is empty"
          message="Tap the star next to any stock to follow its price here."
        />
      }
    />
  );
}
