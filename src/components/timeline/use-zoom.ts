import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

const DEFAULT_SCALE = 40; // px per month
const MAX_SCALE = 420;

/**
 * The zoom of the axis. The chosen level is in px per month; 0 is "the whole history", which follows the width of
 * the window. `zoom(factor, x)` keeps the date under the screen position `x` where it is.
 */
export function useZoom(scrollerRef: RefObject<HTMLElement | null>, months: number) {
  const [level, setLevel] = useState(DEFAULT_SCALE);
  const [viewport, setViewport] = useState(1000);
  // The date under this screen x stays there while the scale changes.
  const anchor = useRef<{ months: number; x: number } | null>(null);
  const scaleRef = useRef(DEFAULT_SCALE);

  const fit = viewport / months;
  const fitted = level <= fit;
  const scale = fitted ? fit : level;

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setViewport(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, [scrollerRef]);

  const zoom = useCallback(
    (factor: number, x?: number) => {
      const node = scrollerRef.current;
      if (!node) return;
      const at = x ?? node.clientWidth / 2;
      const current = scaleRef.current;
      // Zooming out "all the way" (factor 0) stops at the scale that shows everything.
      const whole = node.clientWidth / months;
      const next = Math.min(MAX_SCALE, Math.max(whole, current * factor));
      if (next === current) return;
      // Several zoom steps may arrive before a render: keep the anchor of the first one.
      anchor.current ??= { months: (node.scrollLeft + at) / current, x: at };
      scaleRef.current = next;
      setLevel(next <= whole ? 0 : next);
    },
    [scrollerRef, months],
  );

  useLayoutEffect(() => {
    scaleRef.current = scale;
    const node = scrollerRef.current;
    if (node && anchor.current) node.scrollLeft = anchor.current.months * scale - anchor.current.x;
    anchor.current = null;
  }, [scrollerRef, scale]);

  return { scale, scaleRef, fitted, zoom };
}
