import type { Metadata } from 'next';
import { StockDetail } from '@/components/StockDetail';

type Props = { params: Promise<{ symbol: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { symbol } = await params;
  return { title: symbol.toUpperCase() };
}

export default async function StockPage({ params }: Props) {
  const { symbol } = await params;
  // Keyed so switching stocks resets local UI state (range, scrubbing).
  const upper = symbol.toUpperCase();
  return <StockDetail key={upper} symbol={upper} />;
}
