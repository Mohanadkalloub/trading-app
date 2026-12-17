import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

/**
 * Placeholder shaped like the content it replaces, so the layout doesn't jump
 * when data arrives. Purely decorative: the container announces loading.
 */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = 6,
  style,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  style?: CSSProperties;
}) {
  return (
    <span aria-hidden className={styles.skeleton} style={{ width, height, borderRadius: radius, ...style }} />
  );
}
