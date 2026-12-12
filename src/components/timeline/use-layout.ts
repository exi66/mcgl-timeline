import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { Lane } from '@/lib/data';
import { packLane, shareRows, toMonths, type Placed } from '@/lib/layout';
import type { Period, TimelineEvent } from '@/lib/schema';

const MAX_ROW = 30; // px
const MIN_ROW = 17;

export interface PackedLane {
  id: string;
  title: string;
  color: string;
  items: Placed[];
  rows: number;
  top: number;
  height: number;
}

/** The first month of the axis and its length in months. */
export function useExtent(periods: Period[], events: TimelineEvent[]) {
  return useMemo(() => {
    const dated = [...periods, ...events];
    const first = Math.min(...dated.map((e) => toMonths(e.date)));
    const last = Math.max(...dated.map((e) => toMonths(e.end ?? e.date)));
    return { origin: Math.floor(first) - 2, months: Math.ceil(last - first) + 9 };
  }, [periods, events]);
}

/** The height never changes: rows are shared between the lanes, and flags rearrange inside them on zoom. */
export function useLaneLayout(areaRef: RefObject<HTMLElement | null>, lanes: Lane[], origin: number, scale: number) {
  const [areaHeight, setAreaHeight] = useState(240);

  useEffect(() => {
    const node = areaRef.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setAreaHeight(node.clientHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, [areaRef]);

  return useMemo(() => {
    const needs = lanes.map((lane) => packLane(lane.events, origin, scale).rows);
    const shares = shareRows(needs, Math.floor(areaHeight / MIN_ROW));
    const total = shares.reduce((sum, n) => sum + n, 0);
    const row = Math.min(MAX_ROW, areaHeight / Math.max(total, 1));
    // Height left over by the row size limit goes to the lanes evenly, so that they always fill the area.
    const extra = Math.max(0, areaHeight - total * row) / Math.max(lanes.length, 1);
    let top = 0;
    const packed: PackedLane[] = lanes.map((lane, i) => {
      const result = packLane(lane.events, origin, scale, shares[i]);
      const height = result.rows * row + extra;
      top += height;
      return { id: lane.id, title: lane.title, color: lane.color, ...result, top: top - height, height };
    });
    return { row, packed };
  }, [lanes, origin, scale, areaHeight]);
}
