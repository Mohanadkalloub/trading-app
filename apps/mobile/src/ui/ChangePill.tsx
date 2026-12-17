import { StyleSheet, Text, View } from 'react-native';
import { formatPercent } from '@trading-app/core';
import { createStyles, radius, typography, useColors } from './theme';

export function ChangePill({ percent }: { percent: number }) {
  const colors = useColors();
  const styles = useStyles();
  const up = percent > 0;
  const down = percent < 0;
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: up ? colors.upSoft : down ? colors.downSoft : colors.surfaceRaised },
      ]}
    >
      <Text
        style={[
          styles.text,
          typography.numeric,
          { color: up ? colors.up : down ? colors.down : colors.textMuted },
        ]}
      >
        {formatPercent(percent)}
      </Text>
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    pill: {
      minWidth: 76,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: radius.sm,
      alignItems: 'flex-end',
    },
    text: { ...typography.caption, fontWeight: '600' },
  }),
);
