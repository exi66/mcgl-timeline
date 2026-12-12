import * as z from 'zod';

// The format of src/data/timeline.json, the only source of the events. Strict, so that typos are caught by tests.
const id = z.string().regex(/^[a-z0-9_-]+$/);
const date = z.iso.date();

const content = {
  id,
  title: z.string().min(1),
  /** HTML: links and lists. A line break is a line break. */
  text: z.string().optional(),
  /** "Подробнее" link. */
  url: z.url().optional(),
  media: z
    .strictObject({
      /** Image path inside public/, or a YouTube link. */
      src: z.string().min(1),
      alt: z.string().optional(),
      caption: z.string().optional(),
      credit: z.string().optional(),
    })
    .optional(),
  /** Lists of clan icons under the text, each with its own heading. */
  clans: z
    .array(
      z.strictObject({
        title: z.string(),
        /** `id` is the clan page on the forum; `name` is also the icon file name. */
        list: z.array(z.strictObject({ name: z.string(), id: z.number().int().optional() })),
      }),
    )
    .optional(),
};

const dated = { ...content, date, end: date.optional(), color: z.string().optional() };

export const dataSchema = z.strictObject({
  title: z.strictObject(content),
  /** The lanes, in this order. The key is what `group` of an event refers to; it is also part of its link. */
  groups: z.record(id, z.strictObject({ title: z.string().min(1), color: z.string() })),
  periods: z.array(z.strictObject(dated)),
  events: z.array(z.strictObject({ ...dated, group: z.string().min(1) })),
});

export type TimelineData = z.infer<typeof dataSchema>;
export type Period = TimelineData['periods'][number];
export type TimelineEvent = TimelineData['events'][number];
export type Slide = TimelineData['title'] | Period | TimelineEvent;

/** Position on the axis: months since year 0, with the day as a fraction. */
export function toMonths(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return year * 12 + (month - 1) + (day - 1) / 31;
}

export interface Placed {
  event: TimelineEvent;
  left: number;
  width: number;
  row: number;
}

/** A flag that has no room is cut down to this width. */
export const MIN_FLAG = 10;
const GAP = 2;

export const flagWidth = (event: TimelineEvent, scale: number) => {
  const span = event.end ? (toMonths(event.end) - toMonths(event.date)) * scale : 0;
  return Math.max(span, Math.min(event.title.length * 7.3 + 20, 190));
};

/**
 * Puts the flags of one lane into at most `maxRows` rows. When all rows are taken, the flag that frees up first is cut
 * short, so flags overlap only if their dates are closer than MIN_FLAG. `events` must be sorted by start date.
 */
export function packLane(events: TimelineEvent[], origin: number, scale: number, maxRows = Infinity) {
  const lastInRow: Placed[] = [];
  const end = (item: Placed) => item.left + item.width + GAP;
  const items = events.map((event) => {
    const left = (toMonths(event.date) - origin) * scale;
    let row = lastInRow.findIndex((last) => end(last) <= left);
    if (row === -1 && lastInRow.length < maxRows) row = lastInRow.length;
    if (row === -1) {
      row = lastInRow.reduce((best, last, i) => (end(last) < end(lastInRow[best]) ? i : best), 0);
      const previous = lastInRow[row];
      previous.width = Math.max(MIN_FLAG, left - previous.left - GAP);
    }
    const item = { event, left, width: flagWidth(event, scale), row };
    lastInRow[row] = item;
    return item;
  });
  return { items, rows: Math.max(lastInRow.length, 1) };
}

/**
 * Shares `budget` rows between lanes: everyone gets one, the rest go one by one to the most cramped lane.
 * `needs` is the number of rows each lane would take without cutting anything.
 */
export function shareRows(needs: number[], budget: number) {
  const rows = needs.map(() => 1);
  for (let spare = budget - needs.length; spare > 0; spare--) {
    let worst = -1;
    needs.forEach((need, i) => {
      if (rows[i] < need && (worst === -1 || need / rows[i] > needs[worst] / rows[worst])) worst = i;
    });
    if (worst === -1) break;
    rows[worst]++;
  }
  return rows;
}
