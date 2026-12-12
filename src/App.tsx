import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, House, Menu, Moon, Search, Sun } from 'lucide-react';
import { EventCard } from '@/components/event-card';
import { EventSearch, type SearchHandle } from '@/components/event-search';
import { useTheme } from '@/components/theme-provider';
import { TimelineView, type TimelineHandle } from '@/components/timeline-view';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useStored } from '@/hooks/use-stored';
import { useKeybindings } from '@/lib/keybindings';
import { findByHash, hashOf } from '@/lib/links';
import { dataSchema, type Slide } from '@/lib/timeline';
import raw from '@/data/timeline.json';
import * as z from 'zod';
import { Hint, HintLayer } from '@/components/hint';

const { title, groups, periods, events } = dataSchema.parse(raw);
const dated = [...periods, ...events].sort((a, b) => a.date.localeCompare(b.date));
const allLanes = Object.entries(groups).map(([id, group]) => ({
  id,
  ...group,
  events: events.filter((e) => e.group === id),
}));
const slides: Slide[] = [title, ...dated];
const byId = new Map(slides.map((s) => [s.id, s]));

const idFromHash = () => (findByHash(slides, location.hash) ?? title).id;

export default function App() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const dark = theme === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
  const themeLabel = dark ? t('theme.light') : t('theme.dark');

  const [selected, setSelected] = useState(idFromHash);
  const [hidden, setHidden] = useStored<string[]>('hidden-groups', [], { schema: z.array(z.string()) });
  const timeline = useRef<TimelineHandle>(null);
  const search = useRef<SearchHandle>(null);

  const lanes = useMemo(() => allLanes.filter((lane) => !hidden.includes(lane.id)), [hidden]);

  const select = useCallback(
    (id: string) => {
      setSelected(id);
      const slide = byId.get(id)!;
      history.replaceState(null, '', hashOf(slide) || location.pathname + location.search);
      // A hidden lane is shown again when one of its events is opened.
      if ('group' in slide && hidden.includes(slide.group)) setHidden(hidden.filter((g) => g !== slide.group));
    },
    [hidden, setHidden],
  );

  const index = slides.findIndex((s) => s.id === selected);
  const previous = slides[index - 1];
  const next = slides[index + 1];

  useEffect(() => {
    document.title = t('app.title');
  }, [t]);

  useEffect(() => {
    const slide = byId.get(selected);
    if (slide) timeline.current?.reveal('date' in slide ? slide : periods[0]);
  }, [selected]);

  useEffect(() => {
    const onHash = () => setSelected(idFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const toggleTheme = () => setTheme(dark ? 'light' : 'dark');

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
        {/* Phones: the three buttons would cover the text, so they are one menu. */}
        <div className="absolute top-3 left-3 z-40 md:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="icon-lg" className="bg-background" aria-label={t('menu')} />}
            >
              <Menu />
            </DropdownMenuTrigger>
            {/* finalFocus: closing the menu must not take the focus away from the search field it opened. */}
            <DropdownMenuContent finalFocus={false}>
              <DropdownMenuItem onClick={() => search.current?.open()}>
                <Search />
                {t('search.open')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => select(title.id)}>
                <House />
                {t('nav.home')}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleTheme}>
                {dark ? <Sun /> : <Moon />}
                {themeLabel}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="absolute top-3 right-3 z-40 flex items-start gap-2">
          <EventSearch ref={search} events={dated} onSelect={select} />
          <Hint label={t('nav.home')} action="first">
            <Button
              variant="outline"
              size="icon-lg"
              className="bg-background max-md:hidden"
              aria-label={t('nav.home')}
              onClick={() => select(title.id)}
            >
              <House />
            </Button>
          </Hint>
          <Hint label={themeLabel} action="theme">
            <Button
              variant="outline"
              size="icon-lg"
              className="bg-background max-md:hidden"
              aria-label={themeLabel}
              onClick={toggleTheme}
            >
              {dark ? <Sun /> : <Moon />}
            </Button>
          </Hint>
        </div>
        {/* The key resets the scroll position for every event. */}
        <ScrollArea key={selected} className="card-scroll size-full">
          <main className="flex min-h-full flex-col px-14 pt-16 md:h-full md:px-16 md:pt-0">
            <EventCard slide={byId.get(selected)!} groups={groups} />
          </main>
        </ScrollArea>
        <Hint label={previous?.title} action="previous">
          <Button
            variant="outline"
            size="icon-lg"
            className="absolute top-1/2 left-3 -translate-y-1/2 bg-background"
            disabled={!previous}
            aria-label={t('nav.previous')}
            onClick={() => previous && select(previous.id)}
          >
            <ChevronLeft className="size-6" />
          </Button>
        </Hint>
        <Hint label={next?.title} action="next">
          <Button
            variant="outline"
            size="icon-lg"
            className="absolute top-1/2 right-3 -translate-y-1/2 bg-background"
            disabled={!next}
            aria-label={t('nav.next')}
            onClick={() => next && select(next.id)}
          >
            <ChevronRight className="size-6" />
          </Button>
        </Hint>
      </div>
      <div className="flex h-[45svh] min-h-72 flex-col">
        <TimelineView
          ref={timeline}
          periods={periods}
          lanes={lanes}
          groups={allLanes}
          hidden={hidden}
          onHiddenChange={setHidden}
          events={events}
          selected={selected}
          onSelect={select}
        />
      </div>
      <HintLayer />
    </div>
  );
}
