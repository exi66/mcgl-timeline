import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface Props {
  /** First month of the axis and its length, see useExtent. */
  origin: number;
  months: number;
  scale: number;
}

/** Years, and months where there is room for them. */
export function Axis({ origin, months, scale }: Props) {
  const { i18n } = useTranslation();

  const ticks = useMemo(() => {
    const step = scale >= 44 ? 1 : scale >= 16 ? 3 : 12;
    const format = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: 'short' });
    const list = [];
    for (let m = Math.ceil(origin / step) * step; m < origin + months; m += step) {
      const january = m % 12 === 0;
      list.push({
        key: m,
        left: (m - origin) * scale,
        label: january ? String(m / 12) : format.format(new Date(2000, m % 12, 1)),
        january,
      });
    }
    return list;
  }, [origin, months, scale, i18n.resolvedLanguage]);

  return (
    <div className="relative h-6 shrink-0 border-t bg-card/70 text-xs text-muted-foreground">
      {ticks.map((tick) => (
        <span
          key={tick.key}
          className={cn('absolute inset-y-0 border-l pl-1 leading-6', tick.january && 'font-bold text-foreground')}
          style={{ left: tick.left }}
        >
          {tick.label}
        </span>
      ))}
    </div>
  );
}
