'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ConnectionBadge } from './ConnectionBadge';
import { DemoBadge } from './DemoBadge';
import styles from './AppShell.module.css';
import { StockList } from './StockList';
import { ThemeToggle } from './ThemeToggle';
import { LogoIcon } from './ui/icons';

/**
 * Master–detail layout. Desktop shows the list and the selected stock side by
 * side; on narrow screens only one pane is visible at a time, chosen by route.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const view = pathname.startsWith('/stocks/') ? 'detail' : 'home';

  return (
    <div className={styles.shell} data-view={view}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand} aria-label="Trading App home">
          <LogoIcon />
          <span>Trading App</span>
        </Link>
        <div className={styles.actions}>
          <DemoBadge />
          <ConnectionBadge />
          <ThemeToggle />
        </div>
      </header>
      <aside className={styles.sidebar} aria-label="Stocks">
        <StockList />
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
