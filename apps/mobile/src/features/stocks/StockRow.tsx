import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Stock } from '@trading-app/shared';
import { useQuote } from '@trading-app/core';
import { StarButton } from '@/features/watchlist/StarButton';
import { ChangePill } from '@/ui/ChangePill';
import { FlashingPrice } from '@/ui/FlashingPrice';
import { SymbolAvatar } from '@/ui/SymbolAvatar';
import { createStyles, spacing, typography } from '@/ui/theme';

export const ROW_HEIGHT = 72;

/**
 * Memoised on the static stock; live data comes from a per-symbol store
 * selector, so a tick re-renders exactly one row.
 *
 * The star is a *sibling* of the row's pressable, not a child: nesting one
 * button in another is invalid on web (<button> in <button>) and confuses
 * screen readers on every platform.
 */
export const StockRow = memo(function StockRow({ stock }: { stock: Stock }) {
  const styles = useStyles();
  const quote = useQuote(stock.symbol);

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: stock.symbol } })}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`${stock.name}, ${stock.symbol}`}
      >
        <SymbolAvatar symbol={stock.symbol} />
        <View style={styles.names}>
          <Text style={styles.symbol}>{stock.symbol}</Text>
          <Text style={styles.name} numberOfLines={1}>
            {stock.name}
          </Text>
        </View>
        <View style={styles.prices}>
          {quote ? (
            <>
              <FlashingPrice value={quote.price} style={styles.price} />
              <ChangePill percent={quote.changePercent} />
            </>
          ) : (
            <Text style={styles.placeholder}>—</Text>
          )}
        </View>
      </Pressable>
      <View style={styles.star}>
        <StarButton symbol={stock.symbol} size={20} />
      </View>
    </View>
  );
});

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'stretch',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    main: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: spacing.lg,
      gap: spacing.md,
    },
    star: { justifyContent: 'center', paddingHorizontal: spacing.md },
    pressed: { backgroundColor: colors.surface },
    names: { flex: 1, gap: 2 },
    symbol: { ...typography.heading, color: colors.text },
    name: { ...typography.caption, color: colors.textMuted },
    prices: { alignItems: 'flex-end', gap: 4 },
    price: { ...typography.body, fontWeight: '600' },
    placeholder: { ...typography.body, color: colors.textFaint },
  }),
);
