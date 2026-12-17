'use client';

import type { ThemeName } from '@trading-app/core/tokens';
import { useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY } from '@/lib/theme';
import { MoonIcon, SunIcon } from './ui/icons';
import styles from './ui/ui.module.css';

// The theme lives on <html data-theme> (set before paint by the init script),
// so the DOM is the source of truth and this component just observes it.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
};
const getTheme = () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark') as ThemeName;
const getServerTheme = () => null;

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const next: ThemeName = theme === 'light' ? 'dark' : 'light';

  const toggle = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private mode etc.: the theme still switches for this session.
    }
  };

  return (
    <button
      type="button"
      className={styles.iconButton}
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      // Unknown until hydrated (server has no access to the user's theme); keep the space, hide the icon.
      style={theme ? undefined : { visibility: 'hidden' }}
    >
      {theme === 'light' ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
