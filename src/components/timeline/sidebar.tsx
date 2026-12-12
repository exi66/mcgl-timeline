import { useTranslation } from 'react-i18next';
import { Eye, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Hint } from '@/components/hint';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Lane } from '@/lib/data';
import { cn } from '@/lib/utils';
import type { PackedLane } from './use-layout';

interface Props {
  packed: PackedLane[];
  /** Every lane, hidden ones included. */
  allLanes: Lane[];
  hidden: string[];
  onHiddenChange: (hidden: string[]) => void;
  lanesOpen: boolean;
  onLanesOpenChange: (open: boolean) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomFit: () => void;
  /** No horizontal scrollbar, so no room is left for it under the names. */
  fitted: boolean;
}

const button = 'min-w-0 flex-1';

/** Lane names, zoom buttons and the lane menu: they stay put while the axis scrolls. */
export function Sidebar(props: Props) {
  const { packed, allLanes, hidden, onHiddenChange, lanesOpen, onLanesOpenChange, fitted } = props;
  const { t } = useTranslation();

  return (
    <div className="flex w-28 shrink-0 flex-col border-r md:w-32">
      <div className="flex h-8 shrink-0 items-center justify-center border-b">
        <Hint label={t('zoom.out')} action="zoomOut">
          <Button
            variant="ghost"
            size="icon-xs"
            className={button}
            aria-label={t('zoom.out')}
            onClick={props.onZoomOut}
          >
            <ZoomOut />
          </Button>
        </Hint>
        <Hint label={t('zoom.in')} action="zoomIn">
          <Button variant="ghost" size="icon-xs" className={button} aria-label={t('zoom.in')} onClick={props.onZoomIn}>
            <ZoomIn />
          </Button>
        </Hint>
        <Hint label={t('zoom.fit')} action="zoomFit">
          <Button
            variant="ghost"
            size="icon-xs"
            className={button}
            aria-label={t('zoom.fit')}
            onClick={props.onZoomFit}
          >
            <Maximize2 />
          </Button>
        </Hint>
        <DropdownMenu open={lanesOpen} onOpenChange={onLanesOpenChange}>
          <Hint label={t('lanes')} action="lanes">
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon-xs" className={button} aria-label={t('lanes')} />}
            >
              <Eye />
            </DropdownMenuTrigger>
          </Hint>
          <DropdownMenuContent side="top">
            {allLanes.map(({ id, title }) => (
              <DropdownMenuCheckboxItem
                key={id}
                checked={!hidden.includes(id)}
                onCheckedChange={(shown) => onHiddenChange(shown ? hidden.filter((g) => g !== id) : [...hidden, id])}
              >
                {title}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden">
        {packed.map((lane) => (
          <div
            key={lane.id}
            className="flex items-center overflow-hidden border-b border-border/60 px-2 text-[0.6rem] text-muted-foreground uppercase md:text-[0.65rem] md:tracking-widest"
            style={{ height: lane.height }}
          >
            <span className="truncate">{lane.title}</span>
          </div>
        ))}
      </div>
      <div className={cn('shrink-0', fitted ? 'h-6' : 'h-8.5')} />
    </div>
  );
}
