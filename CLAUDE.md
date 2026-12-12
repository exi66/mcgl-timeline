# mcgl-timeline — notes for the agent

History of Minecraft Galaxy as a horizontal timeline. Made from the `github.com/exi66/starter` template: Vite +
React 19 + TS + Tailwind 4 + shadcn, theme from `@exi/theme`. Static site on GitHub Pages. UI text and event texts are
Russian only (`src/messages/en.json` stays `{}`).

## Commands

```
pnpm dev | build | preview | test | typecheck | lint | format | format:check
```

Check every change with `pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` (what CI runs).

## Data

- `src/data/timeline.json` is the only source of the events (the old Google sheet is no longer read). Its format is the
  strict zod schema in `src/lib/schema.ts`; `test/timeline.test.ts` checks ids, order, ranges and images.
- `id` is part of the public link (`#<group>-<id>`, `lib/links.ts`; old `#event-<id>` links still open): never change
  existing ones.
- `periods` are drawn as bands behind the lanes; `group` of an event is a key of `groups` (the lane: title and colour, content and not UI text). Group ids are part of the
  links too.

## View

- Own timeline, no library, in `src/components/timeline/`: `timeline-view.tsx` only assembles the parts; zoom,
  gestures and lane layout are the `use-*.ts` hooks; `sidebar`, `periods`, `flags`, `axis` draw. The timeline has a
  fixed height and never scrolls vertically: `shareRows` divides the rows between lanes, `packLane` (`lib/layout.ts`)
  cuts flags short when rows run out, so they rearrange on zoom.
- Above it: `slide-view.tsx` (card and arrows; only the open slide is in the DOM) and `controls.tsx` (search, home,
  theme; one menu on phones). `App.tsx` holds what they share; the data comes from `lib/data.ts`.
- shadcn components in `src/components/ui/` are generated: never edit them. Theme parts of `src/index.css` come from
  `@exi/theme`; project CSS goes below them.
- Hover hints go through `<Hint label>` (`components/hint.tsx`, one shared shadcn tooltip), not the `title` attribute.
- Keyboard shortcuts are declared once in `src/lib/keybindings.ts` and handled by `useKeybindings` in `App.tsx`;
  tooltips take the key names from there (`<Hint action>`). Do not add `keydown` listeners in components.
