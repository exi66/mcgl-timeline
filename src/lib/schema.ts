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
