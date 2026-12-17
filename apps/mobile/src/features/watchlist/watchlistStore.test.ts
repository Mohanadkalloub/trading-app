import { useWatchlistStore } from './watchlistStore';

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
});
