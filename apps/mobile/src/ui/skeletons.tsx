import { StyleSheet, View } from 'react-native';
import { ROW_HEIGHT } from '@/features/stocks/StockRow';
import { Skeleton } from './Skeleton';
import { createStyles, radius, spacing } from './theme';

/**
 * Loading placeholders sized like the real screens (same row height, same
 * chart height), so the layout doesn't shift when content arrives.
 */

export function StockRowsSkeleton({
  count = 9,
  withSearch = false,
}: {
  count?: number;
  withSearch?: boolean;
}) {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel="Loading stocks" accessibilityState={{ busy: true }}>
      {withSearch && <Skeleton height={46} radius={radius.md} style={styles.search} />}
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={styles.row}>
          <Skeleton width={40} height={40} radius={radius.md} />
          <View style={styles.names}>
            <Skeleton width={56} height={15} />
            <Skeleton width={`${45 + ((i * 17) % 35)}%`} height={12} />
          </View>
          <View style={styles.prices}>
            <Skeleton width={72} height={15} />
            <Skeleton width={76} height={22} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ChartSkeleton({ height = 240 }: { height?: number }) {
  return (
    <View
      accessible
      accessibilityLabel="Loading chart"
      accessibilityState={{ busy: true }}
      style={{ paddingHorizontal: spacing.lg }}
    >
      <Skeleton height={height} radius={radius.md} />
    </View>
  );
}

export function StockDetailSkeleton() {
  const styles = useStyles();
  return (
    <View accessible accessibilityLabel="Loading stock" accessibilityState={{ busy: true }}>
      <View style={styles.titleRow}>
        <Skeleton width={44} height={44} radius={radius.md} />
        <View style={styles.names}>
          <Skeleton width={160} height={17} />
          <Skeleton width={120} height={13} />
        </View>
      </View>
      <View style={styles.priceBlock}>
        <Skeleton width={190} height={40} radius={8} />
        <Skeleton width={150} height={16} />
      </View>
      <View style={styles.chart}>
        <ChartSkeleton />
      </View>
      <View style={styles.stats}>
        {Array.from({ length: 4 }, (_, i) => (
          <View key={i} style={styles.stat}>
            <Skeleton width="60%" height={12} />
            <Skeleton width="45%" height={17} />
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing.lg,
      gap: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    search: { marginHorizontal: spacing.lg, marginVertical: spacing.md, width: 'auto' },
    names: { flex: 1, gap: 6 },
    prices: { alignItems: 'flex-end', gap: 6, marginRight: 36 },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
    },
    priceBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, gap: spacing.sm },
    chart: { marginVertical: spacing.xl },
    stats: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      margin: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: colors.surface,
      padding: spacing.sm,
    },
    stat: { width: '50%', padding: spacing.md, gap: 8 },
  }),
);
