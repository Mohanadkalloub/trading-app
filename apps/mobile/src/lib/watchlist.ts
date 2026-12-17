import AsyncStorage from '@react-native-async-storage/async-storage';
import { createWatchlistStore } from '@ticker/core';

export const { useWatchlistStore, useIsWatched, useWatchlistSymbols } = createWatchlistStore(
  () => AsyncStorage,
);
