/**
 * Domain models shared by the server and the app.
 * This package is the single source of truth for the API contract:
 * change a shape here and both sides fail to compile until they agree.
 */

export type Symbol = string;

export interface Stock {
  symbol: Symbol;
  name: string;
  sector: string;
  currency: 'USD';
}

/** A live price point. `change`/`changePercent` are relative to the previous close. */
export interface Quote {
  symbol: Symbol;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  /** Unix epoch, milliseconds. */
  timestamp: number;
}

export interface StockWithQuote extends Stock {
  quote: Quote;
}

export interface HistoryPoint {
  /** Unix epoch, milliseconds. */
  t: number;
  /** Price at `t`. */
  p: number;
}

export interface History {
  symbol: Symbol;
  range: Range;
  points: HistoryPoint[];
}

export const RANGES = ['1D', '1W', '1M', '3M', '1Y', '5Y'] as const;
export type Range = (typeof RANGES)[number];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How far back each range goes and how dense its points are. */
export const RANGE_CONFIG: Record<Range, { span: number; step: number }> = {
  '1D': { span: DAY, step: 5 * MINUTE },
  '1W': { span: 7 * DAY, step: HOUR },
  '1M': { span: 30 * DAY, step: 4 * HOUR },
  '3M': { span: 90 * DAY, step: DAY },
  '1Y': { span: 365 * DAY, step: DAY },
  '5Y': { span: 5 * 365 * DAY, step: 7 * DAY },
};

export function isRange(value: unknown): value is Range {
  return typeof value === 'string' && (RANGES as readonly string[]).includes(value);
}
