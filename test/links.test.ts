import { describe, expect, it } from 'vitest';
import { findByHash, hashOf } from '../src/lib/links';
import { dataSchema, type Slide } from '../src/lib/schema';
import { content } from '../src/lib/content';

describe('links', () => {
  const { title, periods, events } = dataSchema.parse(content);
  const slides: Slide[] = [title, ...periods, ...events];
  const bySlug = (id: string) => slides.find((s) => s.id === id)!;

  it('name the lane', () => {
    expect(hashOf(bySlug('novye-bloki'))).toBe('#update-novye-bloki');
    expect(hashOf(bySlug('galaxy'))).toBe('#period-galaxy');
    expect(hashOf(title)).toBe('');
  });

  it('open the same slide, the old form included', () => {
    for (const slide of slides.slice(1)) {
      expect(findByHash(slides, hashOf(slide))).toBe(slide);
      expect(findByHash(slides, `#event-${slide.id}`)).toBe(slide);
    }
    expect(findByHash(slides, '#event-istoriya-galaktiki')).toBe(title);
    expect(findByHash(slides, '#nonsense')).toBeUndefined();
  });
});
