import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { flagWidth, packLane, shareRows, toMonths, type Period, type TimelineEvent } from '@/lib/timeline';
import { cn } from '@/lib/utils';
import { Hint } from '@/components/hint';

const DEFAULT_SCALE = 40; // px per month
const MAX_SCALE = 420;
const ZOOM_STEP = 1.5;
const MAX_ROW = 30; // px
const MIN_ROW = 17;

export interface TimelineHandle {
  reveal: (event: Period | TimelineEvent) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomFit: () => void;
  toggleLanes: () => void;
}

export interface Lane {
  id: string;
  title: string;
  color: string;
  events: TimelineEvent[];
}

interface Props {
  periods: Period[];
  lanes: Lane[];
  /** Every lane, hidden ones included. */
  groups: Lane[];
  hidden: string[];
  onHiddenChange: (hidden: string[]) => void;
  events: TimelineEvent[];
  selected: string | null;
  onSelect: (id: string) => void;
  ref: Ref<TimelineHandle>;
}

const periodColor = (period: Period, index: number) => period.color ?? `var(--chart-${(index % 5) + 1})`;

export function TimelineView({
  periods,
  lanes,
  groups,
  hidden,
  onHiddenChange,
  events,
  selected,
  onSelect,
  ref,
}: Props) {
  const { t, i18n } = useTranslation();
  const [lanesOpen, setLanesOpen] = useState(false);
  // The element that actually scrolls is inside the generated ScrollArea.
  const scroller = useRef<HTMLElement | null>(null);
  const setRoot = useCallback((root: HTMLDivElement | null) => {
    scroller.current = root?.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]') ?? null;
  }, []);
  const area = useRef<HTMLDivElement>(null);
  const [areaHeight, setAreaHeight] = useState(240);
  // The chosen zoom in px per month; 0 is "the whole history", which follows the width of the window.
  const [level, setLevel] = useState(DEFAULT_SCALE);
  const [viewport, setViewport] = useState(1000);
  // The date under this screen x stays there while the scale changes.
  const anchor = useRef<{ months: number; x: number } | null>(null);
  const scaleRef = useRef(DEFAULT_SCALE);

  const [origin, months] = useMemo(() => {
    const dated = [...periods, ...events];
    const first = Math.min(...dated.map((e) => toMonths(e.date)));
    const last = Math.max(...dated.map((e) => toMonths(e.end ?? e.date)));
    return [Math.floor(first) - 2, Math.ceil(last - first) + 9];
  }, [periods, events]);

  const fit = viewport / months;
  const fitted = level <= fit;
  const scale = fitted ? fit : level;
  const width = months * scale;

  const zoom = useCallback(
    (factor: number, x?: number) => {
      const node = scroller.current;
      if (!node) return;
      const at = x ?? node.clientWidth / 2;
      const current = scaleRef.current;
      const whole = node.clientWidth / months;
      const next = Math.min(MAX_SCALE, Math.max(whole, current * factor));
      if (next === current) return;
      // Several zoom steps may arrive before a render: keep the anchor of the first one.
      anchor.current ??= { months: (node.scrollLeft + at) / current, x: at };
      scaleRef.current = next;
      setLevel(next <= whole ? 0 : next);
    },
    [months],
  );

  useLayoutEffect(() => {
    scaleRef.current = scale;
    const node = scroller.current;
    if (node && anchor.current) node.scrollLeft = anchor.current.months * scale - anchor.current.x;
    anchor.current = null;
  }, [scale]);

  const reveal = useCallback(
    (event: Period | TimelineEvent) => {
      const node = scroller.current;
      if (!node) return;
      const x = (toMonths(event.date) - origin) * scaleRef.current;
      if (x < node.scrollLeft + 24 || x > node.scrollLeft + node.clientWidth - 220) {
        node.scrollTo({ left: x - node.clientWidth / 3, behavior: 'smooth' });
      }
    },
    [origin],
  );
  // zoom() stops at the scale that shows everything, so zooming out "all the way" fits the whole history.
  const zoomIn = useCallback(() => zoom(ZOOM_STEP), [zoom]);
  const zoomOut = useCallback(() => zoom(1 / ZOOM_STEP), [zoom]);
  const zoomFit = useCallback(() => zoom(0), [zoom]);
  useImperativeHandle(
    ref,
    () => ({ reveal, zoomIn, zoomOut, zoomFit, toggleLanes: () => setLanesOpen((open) => !open) }),
    [reveal, zoomIn, zoomOut, zoomFit],
  );

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      setViewport(node.clientWidth);
      setAreaHeight(area.current!.clientHeight);
    });
    observer.observe(node);
    observer.observe(area.current!);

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
      observer.disconnect();
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('touchstart', onTouchStart);
      node.removeEventListener('touchmove', onTouchMove);
    };
  }, [zoom]);

  // Mouse drag pans; touch devices scroll natively.
  const drag = useRef({ x: 0, left: 0, active: false, moved: false });

  const ticks = useMemo(() => {
    const step = scale >= 44 ? 1 : scale >= 16 ? 3 : 12;
    const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: 'short' });
    const list = [];
    for (let m = Math.ceil(origin / step) * step; m < origin + months; m += step) {
      const january = m % 12 === 0;
      list.push({
        key: m,
        left: (m - origin) * scale,
        label: january ? String(m / 12) : format.format(new Date(2000, m % 12, 1)),
        january,
      });
    }
    return list;
  }, [origin, months, scale, i18n.resolvedLanguage]);

  // The height never changes: rows are shared between the lanes, and flags rearrange inside them on zoom.
  const { packed, row } = useMemo(() => {
    const needs = lanes.map((lane) => packLane(lane.events, origin, scale).rows);
    const shares = shareRows(needs, Math.floor(areaHeight / MIN_ROW));
    const total = shares.reduce((sum, n) => sum + n, 0);
    const row = Math.min(MAX_ROW, areaHeight / Math.max(total, 1));
    // Height left over by the row size limit goes to the lanes evenly, so that they always fill the area.
    const extra = Math.max(0, areaHeight - total * row) / Math.max(lanes.length, 1);
    let top = 0;
    return {
      row,
      packed: lanes.map((lane, i) => {
        const result = packLane(lane.events, origin, scale, shares[i]);
        const height = result.rows * row + extra;
        top += height;
        return { id: lane.id, title: lane.title, color: lane.color, ...result, top: top - height, height };
      }),
    };
  }, [lanes, origin, scale, areaHeight]);

  const position = (period: Period) => {
    const left = (toMonths(period.date) - origin) * scale;
    return { left, width: (toMonths(period.end ?? period.date) - origin) * scale - left };
  };

  return (
    <section className="flex min-h-0 flex-1 border-t bg-card">
      {/* Lane names and zoom stay put; only the axis scrolls. */}
      <div className="flex w-28 shrink-0 flex-col border-r md:w-32">
        <div className="flex h-8 shrink-0 items-center justify-center border-b">
          <Hint label={t('zoom.out')} action="zoomOut">
            <Button
              variant="ghost"
              size="icon-xs"
              className="min-w-0 flex-1"
              aria-label={t('zoom.out')}
              onClick={zoomOut}
            >
              <ZoomOut />
            </Button>
          </Hint>
          <Hint label={t('zoom.in')} action="zoomIn">
            <Button
              variant="ghost"
              size="icon-xs"
              className="min-w-0 flex-1"
              aria-label={t('zoom.in')}
              onClick={zoomIn}
            >
              <ZoomIn />
            </Button>
          </Hint>
          <Hint label={t('zoom.fit')} action="zoomFit">
            <Button
              variant="ghost"
              size="icon-xs"
              className="min-w-0 flex-1"
              aria-label={t('zoom.fit')}
              onClick={zoomFit}
            >
              <Maximize2 />
            </Button>
          </Hint>
          <DropdownMenu open={lanesOpen} onOpenChange={setLanesOpen}>
            <Hint label={t('lanes')} action="lanes">
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon-xs" className="min-w-0 flex-1" aria-label={t('lanes')} />}
              >
                <Eye />
              </DropdownMenuTrigger>
            </Hint>
            <DropdownMenuContent side="top">
              {groups.map(({ id, title }) => (
                <DropdownMenuCheckboxItem
                  key={id}
                  checked={!hidden.includes(id)}
                  onCheckedChange={(shown) => onHiddenChange(shown ? hidden.filter((g) => g !== id) : [...hidden, id])}
                >
                  {title}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          {packed.map((lane) => (
            <div
              key={lane.title}
              className="flex items-center overflow-hidden border-b border-border/60 px-2 text-[0.6rem] text-muted-foreground uppercase md:text-[0.65rem] md:tracking-widest"
              style={{ height: lane.height }}
            >
              <span className="truncate">{lane.title}</span>
            </div>
          ))}
        </div>
        <div className={cn('shrink-0', fitted ? 'h-6' : 'h-8.5')} />
      </div>

      <ScrollArea
        ref={setRoot}
        className="min-w-0 flex-1 cursor-grab select-none [&>[data-slot=scroll-area-viewport]]:overscroll-contain"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse' || e.button !== 0) return;
          if ((e.target as Element).closest('[data-slot="scroll-area-scrollbar"]')) return;
          drag.current = { x: e.clientX, left: scroller.current!.scrollLeft, active: true, moved: false };
        }}
        onPointerMove={(e) => {
          const state = drag.current;
          if (!state.active) return;
          if (e.buttons === 0) state.active = false;
          else if (state.moved || Math.abs(e.clientX - state.x) > 4) {
            state.moved = true;
            scroller.current!.scrollLeft = state.left - (e.clientX - state.x);
          }
        }}
        onPointerUp={() => (drag.current.active = false)}
        onClickCapture={(e) => {
          if (drag.current.moved) e.stopPropagation();
          drag.current.moved = false;
        }}
      >
        <div
          className={cn('relative flex h-full touch-pan-x flex-col overflow-hidden', !fitted && 'pb-2.5')}
          style={{ width: fitted ? '100%' : width }}
        >
          {periods.map((period, i) => (
            <div
              key={period.id}
              className="pointer-events-none absolute inset-y-0 border-l border-border"
              style={{
                ...position(period),
                background: `linear-gradient(to bottom, transparent 55%, color-mix(in srgb, ${periodColor(period, i)} 50%, transparent))`,
              }}
            />
          ))}

          <div className="relative h-8 shrink-0 border-b">
            {periods.map((period, i) => (
              <Hint key={period.id} label={period.title} whenTruncated>
                <button
                  type="button"
                  data-id={period.id}
                  aria-pressed={selected === period.id}
                  className={cn(
                    'absolute inset-y-0 overflow-clip border-t-4 px-2 text-left text-xs font-medium whitespace-nowrap',
                    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                    selected === period.id ? 'bg-foreground text-background' : 'hover:bg-muted',
                  )}
                  style={{ ...position(period), borderTopColor: periodColor(period, i) }}
                  onClick={() => onSelect(period.id)}
                >
                  {/* Stays in view while the period is on screen. */}
                  <span data-truncate className="sticky left-2 inline-block max-w-full truncate align-middle">
                    {period.title}
                  </span>
                </button>
              </Hint>
            ))}
          </div>

          <div ref={area} className="relative min-h-0 flex-1">
            {/* A dashed line from every flag to its date on the axis, under all the flags. */}
            {packed.map((lane) =>
              lane.items.map((item) => (
                <span
                  key={item.event.id}
                  className={cn(
                    'pointer-events-none absolute bottom-0 border-l border-dashed',
                    selected === item.event.id ? 'border-foreground' : 'border-foreground/25',
                  )}
                  style={{ left: item.left, top: lane.top + item.row * row + row / 2 }}
                />
              )),
            )}
            {packed.map((lane) => (
              <div key={lane.title} className="relative border-b border-border/60" style={{ height: lane.height }}>
                {lane.items.map((item) => {
                  const active = selected === item.event.id;
                  return (
                    <Hint key={item.event.id} label={item.event.title} whenTruncated>
                      <button
                        type="button"
                        data-id={item.event.id}
                        aria-label={item.event.title}
                        aria-pressed={active}
                        className={cn(
                          'absolute overflow-hidden rounded-r-sm border border-l-[3px] text-left whitespace-nowrap',
                          'transition-[top,height] duration-150 focus-visible:ring-2 focus-visible:ring-ring',
                          row < 21 ? 'text-[0.65rem]' : 'text-xs',
                          active
                            ? 'z-10 border-foreground bg-foreground text-background'
                            : 'bg-background hover:z-10 hover:border-foreground',
                        )}
                        style={{
                          left: item.left,
                          // The pole has the colour of the lane, unless the event has its own.
                          borderLeftColor: item.event.color ?? lane.color,
                          // The open event is always readable, on top of its neighbours.
                          width: Math.min(active ? flagWidth(item.event, scale) : item.width, width - item.left - 1),
                          top: item.row * row + 1,
                          height: row - 3,
                          lineHeight: `${row - 5}px`,
                        }}
                        onClick={() => onSelect(item.event.id)}
                      >
                        {item.width > 24 || active ? (
                          <span data-truncate className="block truncate px-1.5">
                            {item.event.title}
                          </span>
                        ) : null}
                      </button>
                    </Hint>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="relative h-6 shrink-0 border-t bg-card/70 text-xs text-muted-foreground">
            {ticks.map((tick) => (
              <span
                key={tick.key}
                className={cn(
                  'absolute inset-y-0 border-l pl-1 leading-6',
                  tick.january && 'font-bold text-foreground',
                )}
                style={{ left: tick.left }}
              >
                {tick.label}
              </span>
            ))}
          </div>
        </div>
        <ScrollBar orientation="horizontal" />
      </ScrollArea>
    </section>
  );
}
