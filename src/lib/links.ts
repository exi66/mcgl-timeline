/** Public links of the slides: `#<group>-<id>`, `#period-<id>`; the title slide has no hash. */
import type { Slide } from '@/lib/timeline';

export function hashOf(slide: Slide) {
  if ('group' in slide) return `#${slide.group}-${slide.id}`;
  return 'date' in slide ? `#period-${slide.id}` : '';
}

/** `#event-<id>` is the form of the old TimelineJS site: such links are still out there. */
export const findByHash = (slides: Slide[], hash: string) =>
  slides.find((slide) => hashOf(slide) === hash || `#event-${slide.id}` === hash);
