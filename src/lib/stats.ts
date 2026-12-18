const DAY = 86400000;

interface ISODate {
  year: number;
  month: number;
  day: number;
}

export function parseISODate(iso: string): ISODate | null {
  const parts = iso.split('-');
  if (parts.length !== 3) return null;
  const [yearText, monthText, dayText] = parts;
  if (!yearText || !monthText || !dayText) return null;
  if (!/^\d{4}$/.test(yearText) || !/^\d{2}$/.test(monthText) || !/^\d{2}$/.test(dayText)) return null;

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function readMinutes(words: number): number {
  return Math.max(1, Math.round(words / 200));
}

function dayNumber(iso: string): number | null {
  const parsed = parseISODate(iso);
  if (!parsed) return null;
  return Math.round(Date.UTC(parsed.year, parsed.month - 1, parsed.day) / DAY);
}

function todayNumber(): number {
  const now = new Date();
  return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY);
}

export function streak(list: readonly { date: string }[]): number {
  const today = todayNumber();
  const days = new Set<number>();
  for (const entry of list) {
    const day = dayNumber(entry.date);
    if (day !== null && day <= today) days.add(day);
  }

  const sorted = [...days].sort((a, b) => b - a);
  const newest = sorted[0];
  if (newest === undefined || newest < today - 1) return 0;

  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1];
    const current = sorted[i];
    if (previous === undefined || current === undefined || previous - current !== 1) break;
    run += 1;
  }
  return run;
}

export function wroteToday(list: readonly { date: string }[]): boolean {
  const today = todayISO();
  return list.some((entry) => entry.date === today);
}

export function streakTier(days: number): number {
  if (days >= 200) return 5;
  if (days >= 100) return 4;
  if (days >= 30) return 3;
  if (days >= 10) return 2;
  return days > 0 ? 1 : 0;
}

export function longDate(iso: string): string {
  const parsed = parseISODate(iso);
  if (!parsed) return iso;
  return new Date(parsed.year, parsed.month - 1, parsed.day).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export function monthLabel(key: string): string {
  const parsed = parseISODate(`${key}-01`);
  if (!parsed) return key;
  return new Date(parsed.year, parsed.month - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric'
  });
}
