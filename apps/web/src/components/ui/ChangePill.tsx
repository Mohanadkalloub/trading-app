import { formatPercent } from '@trading-app/core';
import styles from './ui.module.css';

export function ChangePill({ percent }: { percent: number }) {
  const tone = percent > 0 ? styles.pillUp : percent < 0 ? styles.pillDown : '';
  return <span className={`num ${styles.pill} ${tone}`}>{formatPercent(percent)}</span>;
}
