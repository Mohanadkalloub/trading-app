import { RANGE_CONFIG, type History, type Quote, type Range, type StockWithQuote } from '@trading-app/shared';
import { CATALOG, type Listing } from './catalog';
import { createRng, gaussian, hashString, type Rng } from './random';

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export interface MarketOptions {
  /** Share of symbols that move on each tick (0..1). Real markets don't move every symbol every second. */
  activity?: number;
  /** Multiplier on volatility so the demo visibly moves. 1 = realistic. */
  intensity?: number;
  rng?: Rng;
  now?: () => number;
}

type Listener = (quotes: Quote[]) => void;

interface State {
  listing: Listing;
  price: number;
  previousClose: number;
  timestamp: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * In-memory market simulator. Prices follow geometric Brownian motion,
 * the same model used to price options, so moves are proportional to
 * price and can never go negative.
 */
export class Market {
  private readonly state = new Map<string, State>();
  private readonly listeners = new Set<Listener>();
  private readonly activity: number;
  private readonly intensity: number;
  private readonly rng: Rng;
  private readonly now: () => number;

  constructor(listings: readonly Listing[] = CATALOG, options: MarketOptions = {}) {
    this.activity = options.activity ?? 0.6;
    this.intensity = options.intensity ?? 15;
    this.rng = options.rng ?? Math.random;
    this.now = options.now ?? Date.now;
    const t = this.now();
    for (const listing of listings) {
      // Start slightly off the base so "today's change" isn't zero on boot.
      const open = listing.basePrice * (1 + (this.rng() - 0.5) * 0.02);
      this.state.set(listing.symbol, {
        listing,
        price: round(listing.basePrice),
        previousClose: round(open),
        timestamp: t,
      });
    }
  }

  list(): StockWithQuote[] {
    return [...this.state.values()].map((s) => this.toStock(s));
  }

  get(symbol: string): StockWithQuote | undefined {
    const s = this.state.get(symbol.toUpperCase());
    return s && this.toStock(s);
  }

  has(symbol: string): boolean {
    return this.state.has(symbol);
  }

  quotes(symbols: Iterable<string>): Quote[] {
    const out: Quote[] = [];
    for (const symbol of symbols) {
      const s = this.state.get(symbol);
      if (s) out.push(this.toQuote(s));
    }
    return out;
  }

  /** Advances every active symbol by one step of `elapsedMs` and notifies listeners. */
  tick(elapsedMs: number): Quote[] {
    const dt = elapsedMs / YEAR_MS;
    const t = this.now();
    const changed: Quote[] = [];
    for (const s of this.state.values()) {
      if (this.rng() > this.activity) continue;
      const sigma = s.listing.volatility * this.intensity;
      const next = s.price * Math.exp(-0.5 * sigma * sigma * dt + sigma * Math.sqrt(dt) * gaussian(this.rng));
      const price = round(Math.max(0.01, next));
      if (price === s.price) continue;
      s.price = price;
      s.timestamp = t;
      changed.push(this.toQuote(s));
    }
    if (changed.length) this.listeners.forEach((l) => l(changed));
    return changed;
  }

  onQuotes(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Synthetic history that always ends at the current live price, so the chart
   * and the ticker never disagree. Points before "now" are seeded by
   * (symbol, range, time bucket) and therefore stable between requests.
   * For 1D the series starts at the previous close, matching the day's change.
   */
  history(symbol: string, range: Range): History | undefined {
    const s = this.state.get(symbol.toUpperCase());
    if (!s) return undefined;
    const { span, step } = RANGE_CONFIG[range];
    const now = this.now();
    const count = Math.floor(span / step) + 1;
    const bucket = Math.floor(now / step);
    const rng = createRng(hashString(`${s.listing.symbol}:${range}:${bucket}`));
    const sigma = s.listing.volatility * Math.sqrt(step / YEAR_MS);

    // Random walk in log space, built backwards from the live price.
    const logs = new Array<number>(count);
    logs[count - 1] = Math.log(s.price);
    for (let i = count - 2; i >= 0; i--) {
      logs[i] = logs[i + 1]! - sigma * gaussian(rng);
    }

    if (range === '1D') {
      // Brownian bridge: pin the first point to the previous close.
      const delta = Math.log(s.previousClose) - logs[0]!;
      for (let i = 0; i < count; i++) logs[i]! += delta * (1 - i / (count - 1));
    }

    const start = now - (count - 1) * step;
    return {
      symbol: s.listing.symbol,
      range,
      points: logs.map((l, i) => ({ t: start + i * step, p: round(Math.exp(l)) })),
    };
  }

  private toQuote(s: State): Quote {
    const change = round(s.price - s.previousClose);
    return {
      symbol: s.listing.symbol,
      price: s.price,
      previousClose: s.previousClose,
      change,
      changePercent: Math.round((change / s.previousClose) * 10_000) / 100,
      timestamp: s.timestamp,
    };
  }

  private toStock(s: State): StockWithQuote {
    const { basePrice: _b, volatility: _v, ...stock } = s.listing;
    return { ...stock, quote: this.toQuote(s) };
  }
}
