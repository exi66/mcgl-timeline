import { describe, expect, it } from 'vitest';

// The module picks ⌘ or Ctrl from the browser; node has a navigator of its own, which is enough.
const { matchBinding, KEYBINDINGS } = await import('../src/lib/keybindings');

const press = (code: string, init: Partial<KeyboardEvent> = {}) =>
  ({ code, key: '', altKey: false, ctrlKey: false, metaKey: false, ...init }) as KeyboardEvent;

describe('keybindings', () => {
  it('finds the action by key position', () => {
    expect(matchBinding(press('ArrowRight'), false)).toBe('next');
    expect(matchBinding(press('KeyL', { key: 'д' }), false)).toBe('lanes');
  });

  it('keeps plain keys for text fields, but not Ctrl+K', () => {
    expect(matchBinding(press('Home'), true)).toBeUndefined();
    expect(matchBinding(press('KeyK', { ctrlKey: true }), true)).toBe('search');
  });

  it('leaves browser shortcuts alone', () => {
    expect(matchBinding(press('Equal', { ctrlKey: true }), false)).toBeUndefined();
    expect(matchBinding(press('ArrowLeft', { altKey: true }), false)).toBeUndefined();
  });

  it('does not toggle the theme twice on the latin d', () => {
    expect(matchBinding(press('KeyD', { key: 'd' }), false)).toBeUndefined();
    expect(matchBinding(press('KeyD', { key: 'в' }), false)).toBe('theme');
  });

  it('has no key used twice', () => {
    const codes = Object.values(KEYBINDINGS).flatMap((binding) => binding.codes);
    expect(new Set(codes).size).toBe(codes.length);
  });
});
