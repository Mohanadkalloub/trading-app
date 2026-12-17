import Ionicons from '@expo/vector-icons/Ionicons';
import { useDeferredValue, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { StockList } from '@/features/stocks/StockList';
import { useStocks } from '@/lib/stocks';
import { StateView } from '@/ui/StateView';
import { StockRowsSkeleton } from '@/ui/skeletons';
import { createStyles, radius, spacing, typography, useColors } from '@/ui/theme';

export default function MarketsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { data, error, isPending, refetch, isRefetching } = useStocks();
  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());

  const stocks = useMemo(
    () =>
      (data ?? []).filter(
        (s) => !query || s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query),
      ),
    [data, query],
  );

  if (isPending) return <StockRowsSkeleton withSearch />;
  if (error) return <StateView kind="error" message={error.message} onRetry={refetch} />;

  return (
    <StockList
      stocks={stocks}
      refreshing={isRefetching}
      onRefresh={refetch}
      header={
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.textFaint} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search symbol or company"
            placeholderTextColor={colors.textFaint}
            style={styles.search}
            autoCapitalize="characters"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
            accessibilityLabel="Search stocks"
          />
        </View>
      }
      empty={
        <StateView
          kind="empty"
          icon="search-outline"
          title="No matches"
          message={`Nothing matches “${search}”.`}
        />
      }
    />
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginHorizontal: spacing.lg,
      marginVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
    },
    search: { flex: 1, paddingVertical: spacing.md, color: colors.text, ...typography.body },
  }),
);
