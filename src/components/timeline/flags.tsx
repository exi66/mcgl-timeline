import { Hint } from '@/components/hint';
import { flagWidth } from '@/lib/layout';
import { cn } from '@/lib/utils';
import type { PackedLane } from './use-layout';

interface Props {
  packed: PackedLane[];
  /** Height of one row, px. */
  row: number;
  selected: string;
}

/** A dashed line from every flag to its date on the axis, under all the flags. */
export function Stems({ packed, row, selected }: Props) {
  return packed.map((lane) =>
    lane.items.map((item) => (
      <span
        key={item.event.id}
        className={cn(
          'pointer-events-none absolute bottom-0 border-l border-dashed',
          selected === item.event.id ? 'border-foreground' : 'border-foreground/25',
        )}
        style={{ left: item.left, top: lane.top + item.row * row + row / 2 }}
      />
    )),
  );
}

/** The flags of every lane. `scale` and `width` are those of the axis. */
export function Flags(props: Props & { scale: number; width: number; onSelect: (id: string) => void }) {
  const { packed, row, selected, scale, width, onSelect } = props;

  return packed.map((lane) => (
    <div key={lane.id} className="relative border-b border-border/60" style={{ height: lane.height }}>
      {lane.items.map((item) => {
        const active = selected === item.event.id;
        return (
          <Hint key={item.event.id} label={item.event.title} whenTruncated>
            <button
              type="button"
              data-id={item.event.id}
              aria-label={item.event.title}
              aria-pressed={active}
              className={cn(
                'absolute overflow-hidden rounded-r-sm border border-l-[3px] text-left whitespace-nowrap',
                'transition-[top,height] duration-150 focus-visible:ring-2 focus-visible:ring-ring',
                row < 21 ? 'text-[0.65rem]' : 'text-xs',
                active
                  ? 'z-10 border-foreground bg-foreground text-background'
                  : 'bg-background hover:z-10 hover:border-foreground',
              )}
              style={{
                left: item.left,
                // The pole has the colour of the lane, unless the event has its own.
                borderLeftColor: item.event.color ?? lane.color,
                // The open event is always readable, on top of its neighbours.
                width: Math.min(active ? flagWidth(item.event, scale) : item.width, width - item.left - 1),
                top: item.row * row + 1,
                height: row - 3,
                lineHeight: `${row - 5}px`,
              }}
              onClick={() => onSelect(item.event.id)}
            >
              {item.width > 24 || active ? (
                <span data-truncate className="block truncate px-1.5">
                  {item.event.title}
                </span>
              ) : null}
            </button>
          </Hint>
        );
      })}
    </div>
  ));
}
