/**
 * Every keyboard shortcut of the app. Keys are matched by position (`e.code`), so that they work with the Russian
 * layout too; `keys` is what the tooltips show.
 */
import { useEffect, useRef } from 'react';

const MOD = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘' : 'Ctrl';

interface Binding {
  codes: string[];
  keys: string[];
  /** With Ctrl/⌘; such a shortcut also works while typing. */
  mod?: boolean;
  /** The latin letter is already handled elsewhere (ThemeProvider): only react in other layouts. */
  handledKey?: string;
}

export const KEYBINDINGS = {
  search: { codes: ['KeyK'], keys: [MOD, 'K'], mod: true },
  first: { codes: ['Home'], keys: ['Home'] },
  previous: { codes: ['ArrowLeft'], keys: ['←'] },
  next: { codes: ['ArrowRight'], keys: ['→'] },
  last: { codes: ['End'], keys: ['End'] },
  zoomIn: { codes: ['Equal', 'NumpadAdd'], keys: ['+'] },
  zoomOut: { codes: ['Minus', 'NumpadSubtract'], keys: ['−'] },
  zoomFit: { codes: ['Digit0', 'Numpad0'], keys: ['0'] },
  lanes: { codes: ['KeyL'], keys: ['L'] },
  theme: { codes: ['KeyD'], keys: ['D'], handledKey: 'd' },
} satisfies Record<string, Binding>;

export type Action = keyof typeof KEYBINDINGS;

/** The action a key press stands for. Plain keys are left to text fields and menus while those have the focus. */
export function matchBinding(e: KeyboardEvent, typing: boolean): Action | undefined {
  if (e.altKey) return;
  const mod = e.ctrlKey || e.metaKey;
  return (Object.entries(KEYBINDINGS) as [Action, Binding][]).find(
    ([, binding]) =>
      binding.codes.includes(e.code) &&
      mod === Boolean(binding.mod) &&
      (mod || !typing) &&
      e.key.toLowerCase() !== binding.handledKey,
  )?.[0];
}

export function useKeybindings(handlers: Record<Action, () => void>) {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof Element && e.target.closest('input, textarea, [role="menu"]') !== null;
      const action = matchBinding(e, typing);
      if (!action) return;
      e.preventDefault();
      latest.current[action]();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
