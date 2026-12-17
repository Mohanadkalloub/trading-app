import { describe, expect, it } from 'vitest';
import { formatChange, formatPercent, formatPrice, percentChange } from './format';

describe('format', () => {
  it('formats prices as USD', () => {
    expect(formatPrice(1234.5)).toBe('$1,234.50');
  });

  it('signs changes with a real minus sign', () => {
    expect(formatChange(1.234)).toBe('+1.23');
    expect(formatChange(-1.2)).toBe('−1.20');
    expect(formatChange(0)).toBe('0.00');
    expect(formatPercent(-0.5)).toBe('−0.50%');
  });

  it('guards percent change against a zero base', () => {
    expect(percentChange(0, 10)).toBe(0);
    expect(percentChange(100, 110)).toBeCloseTo(10);
  });
});
