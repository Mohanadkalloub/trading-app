import { describe, expect, it } from 'vitest';
import { darkColors, lightColors, symbolColor } from './tokens';

describe('design tokens', () => {
  it('light and dark palettes define exactly the same tokens', () => {
    expect(Object.keys(lightColors).sort()).toEqual(Object.keys(darkColors).sort());
  });

  it('gives each symbol a stable avatar colour', () => {
    expect(symbolColor('AAPL')).toBe(symbolColor('AAPL'));
  });
});
