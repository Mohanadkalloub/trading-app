import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Range } from '@trading-app/shared';
import {
  formatChange,
  formatPercent,
  formatPointTime,
  formatPrice,
  percentChange,
  RANGE_LABEL,
  trendColorOf,
  useLiveSubscription,
  useQuote,
  withLivePrice,
} from '@trading-app/core';
import { PriceChart } from '@/features/chart/PriceChart';
import { RangeSelector } from '@/features/chart/RangeSelector';
import { StarButton } from '@/features/watchlist/StarButton';
import { useHistory, useStock } from '@/lib/stocks';
import { FlashingPrice } from '@/ui/FlashingPrice';
import { StateView } from '@/ui/StateView';
import { ChartSkeleton, StockDetailSkeleton } from '@/ui/skeletons';
import { SymbolAvatar } from '@/ui/SymbolAvatar';
import { createStyles, radius, spacing, typography, useColors } from '@/ui/theme';

export default function StockDetailScreen() {
  const colors = useColors();
  const styles = useStyles();
  const trendColor = (value: number) => trendColorOf(colors, value);
  const params = useLocalSearchParams<{ symbol: string }>();
  const symbol = (params.symbol ?? '').toUpperCase();

  const [range, setRange] = useState<Range>('1D');
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  useLiveSubscription(useMemo(() => [symbol], [symbol]));
  const stock = useStock(symbol);
  const history = useHistory(symbol, range);
  const quote = useQuote(symbol);

  const points = useMemo(
    () => withLivePrice(history.data?.points ?? [], quote?.price),
    [history.data, quote?.price],
  );

  const header = (
    <Stack.Screen options={{ title: symbol, headerRight: () => <StarButton symbol={symbol} /> }} />
  );

  if (stock.isPending)
    return (
      <>
        {header}
        <StockDetailSkeleton />
      </>
    );
  if (stock.error || !quote) {
    return (
      <>
        {header}
        <StateView
          kind="error"
          message={stock.error?.message ?? 'No price available'}
          onRetry={stock.refetch}
        />
      </>
    );
  }

  const first = points[0]?.p ?? quote.previousClose;
  const scrubbed = scrubIndex !== null ? points[scrubIndex] : undefined;
  const shownPrice = scrubbed?.p ?? quote.price;

  // For "today", change is vs. previous close (what every broker shows); otherwise vs. the range start.
  const base = range === '1D' ? quote.previousClose : first;
  const change = shownPrice - base;
  const changePct = percentChange(base, shownPrice);
  const color = trendColor(range === '1D' ? quote.price - quote.previousClose : quote.price - first);

  let high = -Infinity;
  let low = Infinity;
  for (const { p } of points) {
    if (p > high) high = p;
    if (p < low) low = p;
  }

  return (
    <>
      {header}
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={scrubIndex === null}>
        <View style={styles.titleRow}>
          <SymbolAvatar symbol={symbol} size={44} />
          <View style={styles.titleText}>
            <Text style={styles.name} numberOfLines={1}>
              {stock.data.name}
            </Text>
            <Text style={styles.meta}>
              {symbol} · {stock.data.sector}
            </Text>
          </View>
        </View>

        <View style={styles.priceBlock}>
          {scrubbed ? (
            <Text style={[styles.price, typography.numeric]}>{formatPrice(scrubbed.p)}</Text>
          ) : (
            <FlashingPrice value={quote.price} style={styles.price} />
          )}
          <Text style={[styles.change, typography.numeric, { color: trendColor(change) }]}>
            {formatChange(change)} ({formatPercent(changePct)})
            <Text style={styles.changeLabel}>
              {'  '}
              {scrubbed ? formatPointTime(scrubbed.t, range) : RANGE_LABEL[range]}
            </Text>
          </Text>
        </View>

        <View style={styles.chart}>
          {history.error ? (
            <StateView kind="error" message={history.error.message} onRetry={history.refetch} />
          ) : history.isPending ? (
            <ChartSkeleton />
          ) : (
            <PriceChart
              points={points}
              color={color}
              baseline={range === '1D' ? quote.previousClose : undefined}
              onScrub={setScrubIndex}
            />
          )}
        </View>

        <RangeSelector value={range} onChange={setRange} />

        <View style={styles.stats}>
          <Stat label="Previous close" value={formatPrice(quote.previousClose)} />
          <Stat label="Today's change" value={formatChange(quote.change)} color={trendColor(quote.change)} />
          <Stat label={`${range} high`} value={Number.isFinite(high) ? formatPrice(high) : '—'} />
          <Stat label={`${range} low`} value={Number.isFinite(low) ? formatPrice(low) : '—'} />
        </View>

        <Text style={styles.disclaimer}>Simulated data for demonstration. Not investment advice.</Text>
      </ScrollView>
    </>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, typography.numeric, { color: color ?? colors.text }]}>{value}</Text>
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    content: { paddingBottom: spacing.xxl },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
    },
    titleText: { flex: 1 },
    name: { ...typography.heading, color: colors.text },
    meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
    priceBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.xs },
    price: { ...typography.hero, color: colors.text },
    change: { ...typography.body, fontWeight: '600' },
    changeLabel: { color: colors.textMuted, fontWeight: '500' },
    chart: { height: 240, marginVertical: spacing.xl },
    stats: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      margin: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      padding: spacing.sm,
    },
    stat: { width: '50%', padding: spacing.md, gap: 4 },
    statLabel: { ...typography.caption, color: colors.textMuted },
    statValue: { ...typography.heading },
    disclaimer: {
      ...typography.caption,
      color: colors.textFaint,
      textAlign: 'center',
      paddingHorizontal: spacing.xl,
    },
  }),
);
