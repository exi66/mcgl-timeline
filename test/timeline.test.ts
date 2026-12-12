import { describe, expect, it } from 'vitest';
import { MIN_FLAG, packLane, shareRows, toMonths } from '../src/lib/layout';
import { dataSchema } from '../src/lib/schema';
import raw from '../src/data/timeline.json';

describe('timeline data', () => {
  const { title, groups, periods, events } = dataSchema.parse(raw);
  const all = [title, ...periods, ...events];

  it('has unique ids', () => {
    const ids = all.map((e) => e.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('puts every event into a known group', () => {
    expect(events.filter((e) => !groups[e.group]).map((e) => `${e.id}: ${e.group}`)).toEqual([]);
  });

  it('lists every clan once per list, by its plain name', () => {
    for (const slide of all) {
      for (const { list } of ('clans' in slide && slide.clans) || []) {
        const names = list.map((clan) => clan.name);
        expect(names.filter((name, i) => names.indexOf(name) !== i || name.includes('%'))).toEqual([]);
      }
    }
  });

  it('is sorted by date and no range ends before it starts', () => {
    for (const list of [periods, events]) {
      const dates = list.map((e) => e.date);
      expect(dates).toEqual([...dates].sort());
      expect(list.filter((e) => e.end && e.end < e.date)).toEqual([]);
    }
  });

  it('refers to existing images', () => {
    const local = all.flatMap((e) => (e.media && !e.media.src.startsWith('http') ? [e.media.src] : []));
    const files = new Set(Object.keys(import.meta.glob('../public/images/**/*')));
    expect(local.filter((src) => !files.has(`../public/${src}`))).toEqual([]);
  });

  it('keeps flags in the given rows, overlapping only when there is no room at all', () => {
    for (const scale of [6, 40, 200]) {
      for (const maxRows of [1, 3, Infinity]) {
        const { items, rows } = packLane(events, toMonths(events[0].date), scale, maxRows);
        expect(rows).toBeLessThanOrEqual(maxRows);
        // Only a later flag of the same row can lie on top of an earlier one.
        const covered = items.filter((a, i) =>
          items.slice(i + 1).some((b) => b.row === a.row && b.left < a.left + a.width),
        );
        expect(covered.filter((a) => a.width > MIN_FLAG)).toEqual([]);
      }
    }
  });

  it('shares the rows between lanes within the budget', () => {
    expect(shareRows([1, 8, 2], 6)).toEqual([1, 4, 1]);
    expect(shareRows([2, 2], 10)).toEqual([2, 2]);
    expect(shareRows([5, 5, 5], 2)).toEqual([1, 1, 1]);
  });
});
