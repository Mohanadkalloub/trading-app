import { darkColors, lightColors } from '@ticker/core/tokens';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { Providers } from '@/components/Providers';
import { themeCss, themeInitScript } from '@/lib/theme';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Ticker — live markets', template: '%s · Ticker' },
  description: 'Live stock prices, historical charts and a personal watchlist.',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: darkColors.background },
    { media: '(prefers-color-scheme: light)', color: lightColors.background },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The init script sets data-theme before hydration, so React must not complain about it.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Theme tokens for both palettes, generated from @ticker/core. */}
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
