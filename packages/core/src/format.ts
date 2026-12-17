import type { Range } from '@trading-app/shared';

const price = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatPrice = (value: number) => price.format(value);

export const formatChange = (value: number) =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}`;

export const formatPercent = (value: number) =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}%`;

export function percentChange(from: number, to: number) {
  return from === 0 ? 0 : ((to - from) / from) * 100;
}

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dayTime = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const dayYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** Label for a chart point; granularity follows the selected range. */
export function formatPointTime(timestamp: number, range: Range) {
  const date = new Date(timestamp);
  switch (range) {
    case '1D':
      return time.format(date);
    case '1W':
      return dayTime.format(date);
    case '1M':
    case '3M':
      return day.format(date);
    default:
      return dayYear.format(date);
  }
}

export const RANGE_LABEL: Record<Range, string> = {
  '1D': 'Today',
  '1W': 'Past week',
  '1M': 'Past month',
  '3M': 'Past 3 months',
  '1Y': 'Past year',
  '5Y': 'Past 5 years',
};
