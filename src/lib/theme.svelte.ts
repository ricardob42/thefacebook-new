import { readString, writeString } from './storage';

type Mode = 'dark' | 'light';

const KEY = 'thefacebook-theme';
const COLORS: Record<Mode, string> = { dark: '#0a1020', light: '#f4efe5' };

function isMode(value: unknown): value is Mode {
  return value === 'dark' || value === 'light';
}

function initialMode(): Mode {
  const stored = readString(KEY);
  if (isMode(stored)) return stored;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export const theme = $state<{ mode: Mode }>({ mode: initialMode() });

function apply(): void {
  document.documentElement.dataset.theme = theme.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme.mode]);
}

apply();

export function toggleTheme(): void {
  theme.mode = theme.mode === 'dark' ? 'light' : 'dark';
  writeString(KEY, theme.mode);
  apply();
}
