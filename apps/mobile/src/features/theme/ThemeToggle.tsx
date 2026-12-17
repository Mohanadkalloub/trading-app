import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';
import { useColors, useSetThemePreference, useThemeName } from '@/ui/theme';

/** Switches between light and dark. The first tap turns "follow the phone" into an explicit choice. */
export function ThemeToggle() {
  const theme = useThemeName();
  const colors = useColors();
  const setPreference = useSetThemePreference();
  const next = theme === 'light' ? 'dark' : 'light';

  return (
    <Pressable
      onPress={() => setPreference(next)}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${next} theme`}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons
        name={theme === 'light' ? 'moon-outline' : 'sunny-outline'}
        size={20}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { padding: 4 },
  pressed: { opacity: 0.6 },
});
