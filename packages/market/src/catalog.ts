import type { Stock } from '@trading-app/shared';

export interface Listing extends Stock {
  /** Starting price for the simulation. */
  basePrice: number;
  /** Annualised volatility (sigma) used by the price model. */
  volatility: number;
}

/** Mock catalogue. Prices are illustrative, not real market data. */
export const CATALOG: readonly Listing[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', basePrice: 228.5, volatility: 0.28 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Technology', basePrice: 441.2, volatility: 0.25 },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Technology', basePrice: 132.7, volatility: 0.55 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Communication', basePrice: 176.3, volatility: 0.3 },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer', basePrice: 201.9, volatility: 0.32 },
  { symbol: 'META', name: 'Meta Platforms', sector: 'Communication', basePrice: 563.1, volatility: 0.38 },
  { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Consumer', basePrice: 248.4, volatility: 0.65 },
  { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Communication', basePrice: 688.0, volatility: 0.4 },
  { symbol: 'AMD', name: 'Advanced Micro Devices', sector: 'Technology', basePrice: 157.6, volatility: 0.5 },
  { symbol: 'JPM', name: 'JPMorgan Chase', sector: 'Financials', basePrice: 214.8, volatility: 0.22 },
  { symbol: 'V', name: 'Visa Inc.', sector: 'Financials', basePrice: 281.3, volatility: 0.2 },
  { symbol: 'KO', name: 'Coca-Cola Co.', sector: 'Consumer Staples', basePrice: 66.9, volatility: 0.15 },
  { symbol: 'PEP', name: 'PepsiCo Inc.', sector: 'Consumer Staples', basePrice: 168.2, volatility: 0.16 },
  { symbol: 'DIS', name: 'Walt Disney Co.', sector: 'Communication', basePrice: 96.4, volatility: 0.3 },
  { symbol: 'NKE', name: 'Nike Inc.', sector: 'Consumer', basePrice: 79.5, volatility: 0.33 },
  { symbol: 'XOM', name: 'Exxon Mobil', sector: 'Energy', basePrice: 118.7, volatility: 0.24 },
  { symbol: 'PFE', name: 'Pfizer Inc.', sector: 'Healthcare', basePrice: 28.6, volatility: 0.26 },
  { symbol: 'UBER', name: 'Uber Technologies', sector: 'Technology', basePrice: 71.2, volatility: 0.42 },
  { symbol: 'SHOP', name: 'Shopify Inc.', sector: 'Technology', basePrice: 104.5, volatility: 0.55 },
  { symbol: 'SPOT', name: 'Spotify Technology', sector: 'Communication', basePrice: 372.1, volatility: 0.45 },
].map((s) => ({ ...s, currency: 'USD' as const }));
