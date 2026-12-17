import { useCallback, useState, type ReactElement } from 'react';
import { FlatList, RefreshControl, StyleSheet, type ListViewToken } from 'react-native';
import type { Stock } from '@trading-app/shared';
import { useLiveSubscription } from '@trading-app/core';
import { createStyles, spacing, useColors } from '@/ui/theme';
import { ROW_HEIGHT, StockRow } from './StockRow';

interface Props {
  stocks: Stock[];
  header?: ReactElement;
  empty?: ReactElement;
  refreshing?: boolean;
  onRefresh?: () => void;
}

const VIEWABILITY = { itemVisiblePercentThreshold: 1, minimumViewTime: 100 };

/**
 * Streams prices only for rows on screen. With 20 mock symbols this is
 * overkill; with 5,000 real ones it's the difference between a usable app
 * and a melted phone.
 */
export function StockList({ stocks, header, empty, refreshing = false, onRefresh }: Props) {
  const colors = useColors();
  const styles = useStyles();
  const [visible, setVisible] = useState<string[]>([]);
  useLiveSubscription(visible);

  // FlatList requires this callback to be stable for the list's lifetime.
  const [onViewableItemsChanged] = useState(
    () =>
      ({ viewableItems }: { viewableItems: ListViewToken[] }) =>
        setVisible(viewableItems.map((v) => (v.item as Stock).symbol)),
  );

  const renderItem = useCallback(({ item }: { item: Stock }) => <StockRow stock={item} />, []);

  return (
    <FlatList
      data={stocks}
      keyExtractor={(s) => s.symbol}
      renderItem={renderItem}
      getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={VIEWABILITY}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={stocks.length ? styles.content : styles.emptyContent}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />
        ) : undefined
      }
    />
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    content: { paddingBottom: spacing.xxl },
    emptyContent: { flexGrow: 1 },
  }),
);
