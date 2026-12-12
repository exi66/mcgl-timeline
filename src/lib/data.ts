/** The content of src/data/timeline.json, parsed once, and the views of it that the app needs. */
import { dataSchema, type Slide, type TimelineData, type TimelineEvent } from '@/lib/schema';
import raw from '@/data/timeline.json';

export interface Lane {
  id: string;
  title: string;
  color: string;
  events: TimelineEvent[];
}

const data: TimelineData = dataSchema.parse(raw);
export const { title, groups, periods, events } = data;

/** Periods and events together, by date. */
export const dated = [...periods, ...events].sort((a, b) => a.date.localeCompare(b.date));

/** Everything that can be opened, in the order of "next" and "previous". */
export const slides: Slide[] = [title, ...dated];
export const byId = new Map(slides.map((slide) => [slide.id, slide]));

export const allLanes: Lane[] = Object.entries(groups).map(([id, group]) => ({
  id,
  ...group,
  events: events.filter((event) => event.group === id),
}));
