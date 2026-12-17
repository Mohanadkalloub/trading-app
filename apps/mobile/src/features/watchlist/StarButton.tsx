import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { createStyles, useColors } from '@/ui/theme';
import { useIsWatched, useWatchlistStore } from '@/lib/watchlist';

export function StarButton({ symbol, size = 22 }: { symbol: string; size?: number }) {
  const colors = useColors();
  const styles = useStyles();
  const watched = useIsWatched(symbol);
  const toggle = useWatchlistStore((s) => s.toggle);

  return (
    <Pressable
      onPress={() => {
        if (Platform.OS !== 'web') void Haptics.selectionAsync();
        toggle(symbol);
      }}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityState={{ selected: watched }}
      accessibilityLabel={watched ? `Remove ${symbol} from watchlist` : `Add ${symbol} to watchlist`}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons
        name={watched ? 'star' : 'star-outline'}
        size={size}
        color={watched ? colors.accent : colors.textFaint}
      />
    </Pressable>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    button: { padding: 4 },
    pressed: { opacity: 0.6, transform: [{ scale: 0.92 }] },
  }),
);
