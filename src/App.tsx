import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import * as z from 'zod';
import { Controls } from '@/components/controls';
import type { SearchHandle } from '@/components/event-search';
import { HintLayer } from '@/components/hint';
import { SlideView } from '@/components/slide-view';
import { TimelineView, type TimelineHandle } from '@/components/timeline/timeline-view';
import { useDarkMode } from '@/hooks/use-dark-mode';
import { useSelectedSlide } from '@/hooks/use-selected-slide';
import { useStored } from '@/hooks/use-stored';
import { allLanes, dated, events, periods, slides, title } from '@/lib/data';
import { useKeybindings } from '@/lib/keybindings';
import type { Slide } from '@/lib/schema';

export default function App() {
  const { t } = useTranslation();
  const { dark, toggle: toggleTheme } = useDarkMode();
  const [hidden, setHidden] = useStored<string[]>('hidden-groups', [], { schema: z.array(z.string()) });
  const timeline = useRef<TimelineHandle>(null);
  const search = useRef<SearchHandle>(null);

  const lanes = useMemo(() => allLanes.filter((lane) => !hidden.includes(lane.id)), [hidden]);

  // A hidden lane is shown again when one of its events is opened.
  const showLaneOf = useCallback(
    (slide: Slide) => {
      if ('group' in slide && hidden.includes(slide.group)) setHidden(hidden.filter((id) => id !== slide.group));
    },
    [hidden, setHidden],
  );
  const { selected, slide, previous, next, select } = useSelectedSlide(showLaneOf);

  useEffect(() => {
    document.title = slide.id === title.id ? t('app.title') : `${t('app.title')} - ${slide.title}`;
  }, [t, slide]);

  // The title slide has no date: the timeline goes back to its beginning with it.
  useEffect(() => {
    timeline.current?.reveal('date' in slide ? slide : periods[0]);
  }, [slide]);

  useKeybindings({
    search: () => search.current?.open(),
    first: () => select(title.id),
    previous: () => previous && select(previous.id),
    next: () => next && select(next.id),
    last: () => select(slides[slides.length - 1].id),
    zoomIn: () => timeline.current?.zoomIn(),
    zoomOut: () => timeline.current?.zoomOut(),
    zoomFit: () => timeline.current?.zoomFit(),
    lanes: () => timeline.current?.toggleLanes(),
    theme: toggleTheme,
  });

  return (
    <div className="flex h-svh flex-col">
      <div className="relative min-h-0 flex-1">
        <h1 className="sr-only">{t('app.title')}</h1>
        <Controls
          events={dated}
          onSelect={select}
          onHome={() => select(title.id)}
          dark={dark}
          onToggleTheme={toggleTheme}
          search={search}
        />
        <SlideView slide={slide} previous={previous} next={next} onSelect={select} />
      </div>
      <div className="flex h-[45svh] min-h-72 flex-col">
        <TimelineView
          ref={timeline}
          periods={periods}
          events={events}
          lanes={lanes}
          allLanes={allLanes}
          hidden={hidden}
          onHiddenChange={setHidden}
          selected={selected}
          onSelect={select}
        />
      </div>
      <HintLayer />
    </div>
  );
}
