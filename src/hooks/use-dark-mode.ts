import { useTheme } from '@/components/theme-provider';

/** The theme as it looks now ("system" resolved) and a switch to the other one. */
export function useDarkMode() {
  const { theme, setTheme } = useTheme();
  const dark = theme === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches : theme === 'dark';
  return { dark, toggle: () => setTheme(dark ? 'light' : 'dark') };
}
