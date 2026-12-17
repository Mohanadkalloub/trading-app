'use client';

import { formatPrice } from '@trading-app/core';
import { useState } from 'react';
import styles from './ui.module.css';

/**
 * Price that briefly tints green/red on each tick. Re-keying the span restarts
 * the CSS animation, so there's no JS animation loop at all.
 */
export function FlashingPrice({ value, className }: { value: number; className?: string }) {
  const [previous, setPrevious] = useState(value);
  const [direction, setDirection] = useState<'up' | 'down' | null>(null);
  const [tick, setTick] = useState(0);

  // Derive the direction during render (React's pattern for "previous value").
  if (value !== previous) {
    setPrevious(value);
    setDirection(value > previous ? 'up' : 'down');
    setTick((t) => t + 1);
  }

  const flash = direction === 'up' ? styles.flashUp : direction === 'down' ? styles.flashDown : '';
  return (
    <span key={tick} className={`num ${flash} ${className ?? ''}`}>
      {formatPrice(value)}
    </span>
  );
}
