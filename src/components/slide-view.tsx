import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EventCard } from '@/components/event-card';
import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { groups } from '@/lib/data';
import type { Slide } from '@/lib/schema';

interface Props {
  slide: Slide;
  previous?: Slide;
  next?: Slide;
  onSelect: (id: string) => void;
}

// Centred without `translate`: the press effect of the button sets it and would move the arrow from under the pointer.
const arrow = 'absolute inset-y-0 my-auto bg-background';

/** The card of the open slide with the arrows to its neighbours. */
export function SlideView({ slide, previous, next, onSelect }: Props) {
  const { t } = useTranslation();

  return (
    <>
      {/* The key resets the scroll position for every event. */}
      <ScrollArea key={slide.id} className="card-scroll size-full">
        <main className="flex min-h-full flex-col px-14 pt-16 md:h-full md:px-16 md:pt-0">
          <EventCard slide={slide} groups={groups} />
        </main>
      </ScrollArea>
      <Hint label={previous?.title} action="previous">
        <Button
          variant="outline"
          size="icon-lg"
          className={`${arrow} left-3`}
          disabled={!previous}
          aria-label={t('nav.previous')}
          onClick={() => previous && onSelect(previous.id)}
        >
          <ChevronLeft className="size-6" />
        </Button>
      </Hint>
      <Hint label={next?.title} action="next">
        <Button
          variant="outline"
          size="icon-lg"
          className={`${arrow} right-3`}
          disabled={!next}
          aria-label={t('nav.next')}
          onClick={() => next && onSelect(next.id)}
        >
          <ChevronRight className="size-6" />
        </Button>
      </Hint>
    </>
  );
}
