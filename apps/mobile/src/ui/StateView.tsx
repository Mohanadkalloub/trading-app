import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { createStyles, radius, spacing, typography, useColors } from './theme';

type Props =
  | { kind: 'loading' }
  | { kind: 'error'; message: string; onRetry?: () => void }
  | { kind: 'empty'; icon: ComponentProps<typeof Ionicons>['name']; title: string; message: string };

/** One component for loading / error / empty so every screen handles them the same way. */
export function StateView(props: Props) {
  const colors = useColors();
  const styles = useStyles();
  if (props.kind === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.textMuted} />
      </View>
    );
  }

  const icon = props.kind === 'error' ? 'cloud-offline-outline' : props.icon;
  const title = props.kind === 'error' ? 'Something went wrong' : props.title;

  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={40} color={colors.textFaint} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{props.message}</Text>
      {props.kind === 'error' && props.onRetry && (
        <Pressable onPress={props.onRetry} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = createStyles((colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xxl,
      gap: spacing.sm,
    },
    title: { ...typography.heading, color: colors.text, marginTop: spacing.sm },
    message: { ...typography.body, color: colors.textMuted, textAlign: 'center', maxWidth: 300 },
    button: {
      marginTop: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceRaised,
    },
    buttonText: { ...typography.body, color: colors.text },
  }),
);
