import AsyncStorage from '@react-native-async-storage/async-storage';
import { createWatchlistStore } from '@trading-app/core';

export const { useWatchlistStore, useIsWatched, useWatchlistSymbols, useWatchlistHydrated } =
  createWatchlistStore(() => AsyncStorage);
