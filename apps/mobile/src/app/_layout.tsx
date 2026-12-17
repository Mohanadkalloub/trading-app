import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { AppLiveFeed } from '@/lib/LiveFeed';
import { useColors, useThemeName } from '@/ui/theme';

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } } }),
  );
  const themeName = useThemeName();
  const colors = useColors();

  // Navigation chrome (headers, tab bar, transitions) follows the same tokens as the screens.
  const navigationTheme = useMemo(() => {
    const base = themeName === 'light' ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.background,
        border: colors.border,
        text: colors.text,
        primary: colors.primary,
      },
    };
  }, [themeName, colors]);

  return (
    <QueryClientProvider client={queryClient}>
      <AppLiveFeed>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style={themeName === 'light' ? 'dark' : 'light'} />
          <Stack
            screenOptions={{
              headerShadowVisible: false,
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="stock/[symbol]" options={{ title: '', headerBackTitle: 'Back' }} />
          </Stack>
        </ThemeProvider>
      </AppLiveFeed>
    </QueryClientProvider>
  );
}
