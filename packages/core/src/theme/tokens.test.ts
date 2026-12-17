import { describe, expect, it } from 'vitest';
import { darkColors, lightColors, resolveTheme, symbolColor, trendColorOf } from './tokens';

describe('design tokens', () => {
  it('light and dark palettes define exactly the same tokens', () => {
    expect(Object.keys(lightColors).sort()).toEqual(Object.keys(darkColors).sort());
  });

  it('gives each symbol a stable avatar colour', () => {
    expect(symbolColor('AAPL')).toBe(symbolColor('AAPL'));
  });

  it('resolves the theme: explicit choice, then OS, then dark', () => {
    expect(resolveTheme('light', 'dark')).toBe('light');
    expect(resolveTheme(null, 'light')).toBe('light');
    expect(resolveTheme(undefined, null)).toBe('dark');
  });

  it('picks trend colours from the given palette', () => {
    expect(trendColorOf(lightColors, 1)).toBe(lightColors.up);
    expect(trendColorOf(lightColors, -1)).toBe(lightColors.down);
    expect(trendColorOf(lightColors, 0)).toBe(lightColors.textMuted);
  });
});
