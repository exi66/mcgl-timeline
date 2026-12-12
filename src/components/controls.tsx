import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { House, Menu, Moon, Search, Sun } from 'lucide-react';
import { EventSearch, type SearchHandle } from '@/components/event-search';
import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Period, TimelineEvent } from '@/lib/schema';

interface Props {
  events: (Period | TimelineEvent)[];
  onSelect: (id: string) => void;
  onHome: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  search: RefObject<SearchHandle | null>;
}

/** The floating buttons over the card: search, home, theme. */
export function Controls({ events, onSelect, onHome, dark, onToggleTheme, search }: Props) {
  const { t } = useTranslation();
  const themeLabel = dark ? t('theme.light') : t('theme.dark');

  return (
    <>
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
            <DropdownMenuItem onClick={onHome}>
              <House />
              {t('nav.home')}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onToggleTheme}>
              {dark ? <Sun /> : <Moon />}
              {themeLabel}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="absolute top-3 right-3 z-40 flex items-start gap-2">
        <EventSearch ref={search} events={events} onSelect={onSelect} />
        <Hint label={t('nav.home')} action="first">
          <Button
            variant="outline"
            size="icon-lg"
            className="bg-background max-md:hidden"
            aria-label={t('nav.home')}
            onClick={onHome}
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
            onClick={onToggleTheme}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
        </Hint>
      </div>
    </>
  );
}
