import { ScrollArea as ScrollAreaPrimitive } from '@base-ui/react/scroll-area';
import { useCallback, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import type { Lane } from '@/lib/data';
import { toMonths } from '@/lib/layout';
import type { Period, TimelineEvent } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Axis } from './axis';
import { Flags, Stems } from './flags';
import { PeriodBands, PeriodNames } from './periods';
import { Sidebar } from './sidebar';
import { useGestures } from './use-gestures';
import { useExtent, useLaneLayout } from './use-layout';
import { useZoom } from './use-zoom';

const ZOOM_STEP = 1.5;

export interface TimelineHandle {
  reveal: (event: Period | TimelineEvent) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomFit: () => void;
  toggleLanes: () => void;
}

interface Props {
  periods: Period[];
  events: TimelineEvent[];
  /** The lanes on screen. */
  lanes: Lane[];
  /** Every lane, hidden ones included. */
  allLanes: Lane[];
  hidden: string[];
  onHiddenChange: (hidden: string[]) => void;
  selected: string;
  onSelect: (id: string) => void;
  ref: Ref<TimelineHandle>;
}

export function TimelineView({ periods, events, lanes, selected, onSelect, ref, ...menu }: Props) {
  const [lanesOpen, setLanesOpen] = useState(false);
  // The element that actually scrolls is inside the generated ScrollArea.
  const scrollerRef = useRef<HTMLElement | null>(null);
  const setRoot = useCallback((root: HTMLDivElement | null) => {
    scrollerRef.current = root?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;
  }, []);
  const areaRef = useRef<HTMLDivElement>(null);

  const { origin, months } = useExtent(periods, events);
  const { scale, scaleRef, fitted, zoom } = useZoom(scrollerRef, months);
  const { packed, row } = useLaneLayout(areaRef, lanes, origin, scale);
  const drag = useGestures(scrollerRef, zoom);
  const width = months * scale;

  const zoomIn = useCallback(() => zoom(ZOOM_STEP), [zoom]);
  const zoomOut = useCallback(() => zoom(1 / ZOOM_STEP), [zoom]);
  const zoomFit = useCallback(() => zoom(0), [zoom]);
  const reveal = useCallback(
    (event: Period | TimelineEvent) => {
      const node = scrollerRef.current;
      if (!node) return;
      const x = (toMonths(event.date) - origin) * scaleRef.current;
      if (x < node.scrollLeft + 24 || x > node.scrollLeft + node.clientWidth - 220) {
        node.scrollTo({ left: x - node.clientWidth / 3, behavior: 'smooth' });
      }
    },
    [origin, scaleRef],
  );
  useImperativeHandle(
    ref,
    () => ({ reveal, zoomIn, zoomOut, zoomFit, toggleLanes: () => setLanesOpen((open) => !open) }),
    [reveal, zoomIn, zoomOut, zoomFit],
  );

  const position = (period: Period) => {
    const left = (toMonths(period.date) - origin) * scale;
    return { left, width: (toMonths(period.end ?? period.date) - origin) * scale - left };
  };

  return (
    <section className="flex min-h-0 flex-1 border-t bg-card">
      <Sidebar
        {...menu}
        packed={packed}
        lanesOpen={lanesOpen}
        onLanesOpenChange={setLanesOpen}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onZoomFit={zoomFit}
        fitted={fitted}
      />
      <ScrollArea
        ref={setRoot}
        className="min-w-0 flex-1 cursor-grab select-none [&>[data-slot=scroll-area-viewport]]:overscroll-contain"
        {...drag}
      >
        {/* Content tells the scrollbar that the width changed: without it the bar stays after zooming to fit. */}
        <ScrollAreaPrimitive.Content
          className={cn('relative flex h-full touch-pan-x flex-col overflow-hidden', !fitted && 'pb-2.5')}
          style={{ width: fitted ? '100%' : width, minWidth: 0 }}
        >
          <PeriodBands periods={periods} position={position} />
          <PeriodNames periods={periods} position={position} selected={selected} onSelect={onSelect} />
          <div ref={areaRef} className="relative min-h-0 flex-1">
            <Stems packed={packed} row={row} selected={selected} />
            <Flags packed={packed} row={row} selected={selected} scale={scale} width={width} onSelect={onSelect} />
          </div>
          <Axis origin={origin} months={months} scale={scale} />
        </ScrollAreaPrimitive.Content>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </section>
  );
}
