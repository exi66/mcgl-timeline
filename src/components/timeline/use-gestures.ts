import { useEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react';

/**
 * Wheel scrolls along the axis, Ctrl+wheel and pinch zoom, a mouse drag pans (touch devices scroll natively).
 * Returns the pointer handlers for the drag.
 */
export function useGestures(scrollerRef: RefObject<HTMLElement | null>, zoom: (factor: number, x?: number) => void) {
  const drag = useRef({ x: 0, left: 0, active: false, moved: false });

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const offsetX = (clientX: number) => clientX - node.getBoundingClientRect().left;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoom(Math.exp(-e.deltaY / 300), offsetX(e.clientX));
      } else if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        node.scrollLeft += e.deltaY;
      }
    };

    let pinch = 0;
    const distance = ([a, b]: TouchList) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const onTouchStart = (e: TouchEvent) => {
      pinch = e.touches.length === 2 ? distance(e.touches) : 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch) return;
      e.preventDefault();
      const next = distance(e.touches);
      zoom(next / pinch, offsetX((e.touches[0].clientX + e.touches[1].clientX) / 2));
      pinch = next;
    };

    node.addEventListener('wheel', onWheel, { passive: false });
    node.addEventListener('touchstart', onTouchStart, { passive: true });
    node.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('touchstart', onTouchStart);
      node.removeEventListener('touchmove', onTouchMove);
    };
  }, [scrollerRef, zoom]);

  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if ((e.target as Element).closest('[data-slot="scroll-area-scrollbar"]')) return;
      drag.current = { x: e.clientX, left: scrollerRef.current!.scrollLeft, active: true, moved: false };
    },
    onPointerMove: (e: PointerEvent) => {
      const state = drag.current;
      if (!state.active) return;
      if (e.buttons === 0) state.active = false;
      else if (state.moved || Math.abs(e.clientX - state.x) > 4) {
        state.moved = true;
        scrollerRef.current!.scrollLeft = state.left - (e.clientX - state.x);
      }
    },
    onPointerUp: () => {
      drag.current.active = false;
    },
    // A drag must not end as a click on the flag under the pointer.
    onClickCapture: (e: MouseEvent) => {
      if (drag.current.moved) e.stopPropagation();
      drag.current.moved = false;
    },
  };
}
