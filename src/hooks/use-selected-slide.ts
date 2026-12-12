import { useCallback, useEffect, useState } from 'react';
import { byId, slides, title } from '@/lib/data';
import { findByHash, hashOf } from '@/lib/links';
import type { Slide } from '@/lib/schema';

const idFromHash = () => (findByHash(slides, location.hash) ?? title).id;

/** The open slide, kept in step with the address. `onSelect` runs when a slide is opened from the page itself. */
export function useSelectedSlide(onSelect: (slide: Slide) => void) {
  const [selected, setSelected] = useState(idFromHash);

  const select = useCallback(
    (id: string) => {
      const slide = byId.get(id)!;
      setSelected(id);
      history.replaceState(null, '', hashOf(slide) || location.pathname + location.search);
      onSelect(slide);
    },
    [onSelect],
  );

  useEffect(() => {
    const onHash = () => setSelected(idFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const index = slides.findIndex((slide) => slide.id === selected);
  return { selected, slide: slides[index], previous: slides[index - 1], next: slides[index + 1], select };
}
