import { useMemo } from 'react';
import { StockList } from '@/features/stocks/StockList';
import { useStocks } from '@/features/stocks/queries';
import { useWatchlistSymbols } from '@/features/watchlist/watchlistStore';
import { StateView } from '@/ui/StateView';

export default function WatchlistScreen() {
  const { data, error, isPending, refetch } = useStocks();
  const symbols = useWatchlistSymbols();

  const stocks = useMemo(() => {
    const bySymbol = new Map((data ?? []).map((s) => [s.symbol, s]));
    return symbols.flatMap((symbol) => bySymbol.get(symbol) ?? []);
  }, [data, symbols]);

  if (isPending) return <StateView kind="loading" />;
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
