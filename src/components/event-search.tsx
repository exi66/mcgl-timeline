import { useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Period, TimelineEvent } from '@/lib/schema';
import { cn } from '@/lib/utils';
import { Hint } from '@/components/hint';

export interface SearchHandle {
  open: () => void;
}

interface Props {
  events: (Period | TimelineEvent)[];
  onSelect: (id: string) => void;
  ref: Ref<SearchHandle>;
}

/** A floating button that turns into a search field. */
export function EventSearch({ events, onSelect, ref }: Props) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    open: () => {
      setOpen(true);
      input.current?.select();
    },
  }));

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const inHeadline = events.filter((e) => e.title.toLowerCase().includes(needle));
    const inText = events.filter(
      (e) =>
        !inHeadline.includes(e) &&
        (e.text ?? '')
          // Link targets and escapes are not part of what one reads.
          .replace(/\]\([^)]*\)|[\\[]/g, '')
          .toLowerCase()
          .includes(needle),
    );
    return [...inHeadline, ...inText].slice(0, 30);
  }, [events, query]);

  const pick = (event: Period | TimelineEvent | undefined) => {
    if (!event) return;
    onSelect(event.id);
    setOpen(false);
  };

  if (!open) {
    const label = t('search.open');
    return (
      <Hint label={label} action="search">
        <Button
          variant="default"
          size="icon-lg"
          className="max-md:hidden"
          aria-label={label}
          onClick={() => setOpen(true)}
        >
          <Search />
        </Button>
      </Hint>
    );
  }

  return (
    <div
      className="relative w-80 max-w-[calc(100vw-5rem)] md:max-w-[calc(100vw-8.5rem)]"
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <Input
        ref={input}
        autoFocus
        className="h-11 border bg-popover px-3 shadow-md"
        type="search"
        value={query}
        placeholder={t('search.placeholder')}
        aria-label={t('search.placeholder')}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') pick(results[active]);
          else if (e.key === 'ArrowDown') setActive((i) => Math.min(i + 1, results.length - 1));
          else if (e.key === 'ArrowUp') setActive((i) => Math.max(i - 1, 0));
          else if (e.key === 'Escape') setOpen(false);
          else return;
          e.preventDefault();
        }}
      />
      {query.trim() && (
        <div className="absolute top-full right-0 z-40 mt-1 w-80 max-w-[90vw] border bg-popover text-sm shadow-md">
          <ScrollArea className="[&>[data-slot=scroll-area-viewport]]:max-h-[60svh]">
            <ul>
              {results.length === 0 && <li className="p-2 text-muted-foreground">{t('search.empty')}</li>}
              {results.map((event, i) => (
                <li
                  key={event.id}
                  ref={i === active ? (node) => node?.scrollIntoView({ block: 'nearest' }) : undefined}
                >
                  <button
                    type="button"
                    className={cn('flex w-full justify-between gap-3 p-2 text-left', i === active && 'bg-muted')}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(event)}
                  >
                    <span>{event.title}</span>
                    <span className="text-muted-foreground">{event.date.slice(0, 4)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
