import { StyleSheet, Text, View } from 'react-native';
import { createStyles, radius, spacing, typography, useColors } from '@/ui/theme';
import { useConnectionStatus } from '@trading-app/core';

const LABEL = {
  idle: 'Offline',
  connecting: 'Connecting',
  open: 'Live',
  reconnecting: 'Reconnecting',
} as const;

/** Small header pill so users always know whether prices are live. */
export function ConnectionBadge() {
  const colors = useColors();
  const styles = useStyles();
  const status = useConnectionStatus();
  const color = status === 'open' ? colors.up : status === 'idle' ? colors.textFaint : colors.accent;
  return (
    <View
      style={styles.badge}
      accessibilityRole="text"
      accessibilityLabel={`Price feed ${LABEL[status].toLowerCase()}`}
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{LABEL[status]}</Text>
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs + 2,
      paddingHorizontal: spacing.sm + 2,
      paddingVertical: spacing.xs,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceRaised,
    },
    dot: { width: 7, height: 7, borderRadius: 4 },
    label: { ...typography.caption, fontSize: 12 },
  }),
);
