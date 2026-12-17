import { colors } from '@ticker/core/tokens';
import type { Metadata, Viewport } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import { AppShell } from '@/components/AppShell';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Ticker — live markets', template: '%s · Ticker' },
  description: 'Live stock prices, historical charts and a personal watchlist.',
};

export const viewport: Viewport = { themeColor: colors.background };

/** Expose the shared design tokens as CSS custom properties (e.g. --color-text-muted). */
const tokenVars = Object.fromEntries(
  Object.entries(colors).map(([name, value]) => [
    `--color-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
    value,
  ]),
) as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" style={tokenVars}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
