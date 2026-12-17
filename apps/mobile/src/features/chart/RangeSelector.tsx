import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RANGES, type Range } from '@trading-app/shared';
import { createStyles, radius, spacing, typography } from '@/ui/theme';

export function RangeSelector({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {RANGES.map((range) => {
        const selected = range === value;
        return (
          <Pressable
            key={range}
            onPress={() => onChange(range)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.item, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{range}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
    item: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.pill },
    selected: { backgroundColor: colors.surfaceRaised },
    label: { ...typography.caption, fontWeight: '600', color: colors.textMuted },
    labelSelected: { color: colors.text },
  }),
);
