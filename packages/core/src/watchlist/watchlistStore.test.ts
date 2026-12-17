import { beforeEach, describe, expect, it } from 'vitest';
import { createWatchlistStore, memoryStorage } from './watchlistStore';

const storage = memoryStorage();
const { useWatchlistStore } = createWatchlistStore(() => storage);

beforeEach(() => useWatchlistStore.setState({ symbols: [] }));

describe('watchlistStore', () => {
  it('toggles symbols on and off, newest first', () => {
    const { toggle } = useWatchlistStore.getState();
    toggle('AAPL');
    toggle('TSLA');
    expect(useWatchlistStore.getState().symbols).toEqual(['TSLA', 'AAPL']);
    toggle('AAPL');
    expect(useWatchlistStore.getState().symbols).toEqual(['TSLA']);
  });

  it('persists to the injected storage', () => {
    useWatchlistStore.getState().toggle('NVDA');
    expect(JSON.parse(storage.getItem('trading-app.watchlist') as string).state.symbols).toEqual(['NVDA']);
  });
});
