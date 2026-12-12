/** Collects src/content into the shape of the schema: one file per slide, the file name is its id. */
import groups from '@/content/groups.json';
import title from '@/content/title.md';

type Files = Record<string, Record<string, unknown>>;

/** By date; files of the same date keep the order of their names. */
const folder = (files: Files) =>
  Object.entries(files)
    .map(([path, slide]) => ({ id: path.slice(path.lastIndexOf('/') + 1, -'.md'.length), ...slide }))
    .sort((a, b) => String((a as { date?: string }).date).localeCompare(String((b as { date?: string }).date)));

export const content = {
  // The id of the old site's title slide: `#event-istoriya-galaktiki` links still open it.
  title: { id: 'istoriya-galaktiki', ...title },
  groups,
  periods: folder(import.meta.glob('../content/periods/*.md', { eager: true, import: 'default' })),
  events: folder(import.meta.glob('../content/events/*.md', { eager: true, import: 'default' })),
};
