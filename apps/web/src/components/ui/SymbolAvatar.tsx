import { symbolColor } from '@trading-app/core';
import styles from './ui.module.css';

/** Logo placeholder: we have no licensed logos, so a stable coloured monogram. */
export function SymbolAvatar({ symbol, size = 40 }: { symbol: string; size?: number }) {
  const color = symbolColor(symbol);
  return (
    <span
      aria-hidden
      className={styles.avatar}
      style={{ width: size, height: size, fontSize: size * 0.3, color, background: `${color}26` }}
    >
      {symbol.slice(0, 4)}
    </span>
  );
}
