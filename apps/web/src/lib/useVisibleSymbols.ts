'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Tracks which rows (elements with `data-symbol`) are inside the scroll
 * container, so the list only streams prices for what the user can see.
 * Updates are batched to one per animation frame while scrolling.
 */
export function useVisibleSymbols(container: RefObject<HTMLElement | null>, deps: readonly unknown[]) {
  const [visible, setVisible] = useState<string[]>([]);

  useEffect(() => {
    const root = container.current;
    if (!root) return;

    const inView = new Set<string>();
    let frame = 0;
    const flush = () => {
      frame = 0;
      setVisible([...inView]);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const symbol = (entry.target as HTMLElement).dataset.symbol;
          if (!symbol) continue;
          if (entry.isIntersecting) inView.add(symbol);
          else inView.delete(symbol);
        }
        if (!frame) frame = requestAnimationFrame(flush);
      },
      // A small margin pre-subscribes rows just before they scroll in.
      { root, rootMargin: '120px 0px' },
    );

    root.querySelectorAll<HTMLElement>('[data-symbol]').forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-observe when the rendered rows change
  }, deps);

  return visible;
}
