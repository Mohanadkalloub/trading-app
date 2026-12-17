import { themes, type ThemeName } from '@trading-app/core/tokens';

/** Server-safe theme helpers (no React, no browser APIs at import time). */

export const THEME_STORAGE_KEY = 'trading-app.theme';

const toVar = (name: string) => `--color-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

const block = (selector: string, theme: ThemeName) =>
  `${selector}{color-scheme:${theme};${Object.entries(themes[theme])
    .map(([name, value]) => `${toVar(name)}:${value}`)
    .join(';')}}`;

/** CSS custom properties for both palettes, generated from the shared tokens. */
export const themeCss = [block(':root', 'dark'), block(':root[data-theme="light"]', 'light')].join('\n');

/**
 * Runs before first paint: applies the saved theme, or the OS preference, so
 * the page never flashes the wrong palette. Kept tiny and dependency-free.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){}})()`;

/** Trend colour as a CSS variable, so it follows the active theme. */
export const trendVar = (value: number) =>
  value > 0 ? 'var(--color-up)' : value < 0 ? 'var(--color-down)' : 'var(--color-text-muted)';
