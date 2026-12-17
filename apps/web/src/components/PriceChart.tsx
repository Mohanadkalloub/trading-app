'use client';

import { buildChartGeometry, formatPointTime, formatPrice } from '@trading-app/core';
import type { HistoryPoint, Range } from '@trading-app/shared';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import styles from './PriceChart.module.css';

interface Props {
  points: readonly HistoryPoint[];
  range: Range;
  /** Any CSS colour, including var(--color-up): applied via style so CSS variables work in SVG. */
  color: string;
  height?: number;
  /** Dashed reference line, e.g. previous close on the 1D chart. */
  baseline?: number;
  /** Called with the inspected point index, or null when inspection ends. */
  onScrub?: (index: number | null) => void;
}

/**
 * Area chart with inspection by mouse, touch and keyboard (←/→, Shift for
 * bigger steps, Home/End, Esc). Geometry comes from @trading-app/core, the same
 * maths the mobile chart uses.
 */
export function PriceChart({ points, range, color, height = 320, baseline, onScrub }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const gradientId = useId();

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const geometry = useMemo(
    () => buildChartGeometry(points, width, height, { baseline, paddingRight: 12, paddingY: 24 }),
    [points, width, height, baseline],
  );

  const select = (index: number | null) => {
    setActive(index);
    onScrub?.(index);
  };

  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (!geometry) return;
    const rect = e.currentTarget.getBoundingClientRect();
    select(geometry.indexAt(e.clientX - rect.left));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = points.length - 1;
    const current = active ?? last;
    const step = e.shiftKey ? 10 : 1;
    const next: Record<string, number | null> = {
      ArrowLeft: Math.max(0, current - step),
      ArrowRight: Math.min(last, current + step),
      Home: 0,
      End: last,
      Escape: null,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    select(next[e.key]!);
  };

  const point = active !== null ? points[active] : undefined;
  const lastIndex = points.length - 1;
  const last = points[lastIndex];

  return (
    <div
      ref={container}
      className={styles.chart}
      style={{ height }}
      onPointerMove={onPointer}
      onPointerDown={onPointer}
      onPointerLeave={() => select(null)}
      onKeyDown={onKeyDown}
      onBlur={() => select(null)}
      tabIndex={0}
      role="slider"
      aria-label="Price history. Use the arrow keys to inspect prices."
      aria-valuemin={0}
      aria-valuemax={lastIndex}
      aria-valuenow={active ?? lastIndex}
      aria-valuetext={
        point
          ? `${formatPrice(point.p)} on ${formatPointTime(point.t, range)}`
          : last
            ? formatPrice(last.p)
            : ''
      }
    >
      {geometry && (
        <svg width={width} height={height} className={styles.svg} aria-hidden>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: color, stopOpacity: 0.25 }} />
              <stop offset="1" style={{ stopColor: color, stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          {baseline !== undefined && (
            <line
              x1={0}
              x2={width}
              y1={geometry.y(baseline)}
              y2={geometry.y(baseline)}
              className={styles.baseline}
            />
          )}
          <path d={geometry.area} fill={`url(#${gradientId})`} />
          <path
            d={geometry.line}
            style={{ stroke: color }}
            strokeWidth={2}
            fill="none"
            strokeLinejoin="round"
          />
          {point ? (
            <>
              <line
                x1={geometry.x(active!)}
                x2={geometry.x(active!)}
                y1={0}
                y2={height}
                className={styles.cursor}
              />
              <circle cx={geometry.x(active!)} cy={geometry.y(point.p)} r={5} style={{ fill: color }} />
            </>
          ) : (
            last && (
              <>
                <circle
                  cx={geometry.x(lastIndex)}
                  cy={geometry.y(last.p)}
                  r={9}
                  style={{ fill: color }}
                  opacity={0.2}
                />
                <circle cx={geometry.x(lastIndex)} cy={geometry.y(last.p)} r={4} style={{ fill: color }} />
              </>
            )
          )}
        </svg>
      )}
      {geometry && point && (
        <div
          className={styles.tooltip}
          style={{
            left: Math.min(Math.max(geometry.x(active!), 60), width - 60),
          }}
        >
          {formatPointTime(point.t, range)}
        </div>
      )}
    </div>
  );
}
