import { Hint } from '@/components/hint';
import type { Period } from '@/lib/schema';
import { cn } from '@/lib/utils';

interface Props {
  periods: Period[];
  /** Where a period starts and how wide it is, in px. */
  position: (period: Period) => { left: number; width: number };
}

const periodColor = (period: Period, index: number) => period.color ?? `var(--chart-${(index % 5) + 1})`;

/** The coloured bands behind the lanes. */
export function PeriodBands({ periods, position }: Props) {
  return periods.map((period, i) => (
    <div
      key={period.id}
      className="pointer-events-none absolute inset-y-0 border-l border-border"
      style={{
        ...position(period),
        background: `linear-gradient(to bottom, transparent 55%, color-mix(in srgb, ${periodColor(period, i)} 50%, transparent))`,
      }}
    />
  ));
}

/** The row of period names above the lanes. */
export function PeriodNames(props: Props & { selected: string; onSelect: (id: string) => void }) {
  const { periods, position, selected, onSelect } = props;

  return (
    <div className="relative h-8 shrink-0 border-b">
      {periods.map((period, i) => (
        <Hint key={period.id} label={period.title} whenTruncated>
          <button
            type="button"
            data-id={period.id}
            aria-pressed={selected === period.id}
            className={cn(
              'absolute inset-y-0 overflow-clip border-t-4 px-2 text-left text-xs font-medium whitespace-nowrap',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
              selected === period.id ? 'bg-foreground text-background' : 'hover:bg-muted',
            )}
            style={{ ...position(period), borderTopColor: periodColor(period, i) }}
            onClick={() => onSelect(period.id)}
          >
            {/* Stays in view while the period is on screen. */}
            <span data-truncate className="sticky left-2 inline-block max-w-full truncate align-middle">
              {period.title}
            </span>
          </button>
        </Hint>
      ))}
    </div>
  );
}
