import { describe, expect, it } from 'vitest';
import {
  longDate,
  monthLabel,
  parseISODate,
  readMinutes,
  streak,
  streakTier,
  todayISO,
  wordCount,
  wroteToday
} from './stats';

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const dated = (date: string) => ({ date });

describe('parseISODate', () => {
  it('accepts a real calendar date', () => {
    expect(parseISODate('2026-01-15')).toEqual({ year: 2026, month: 1, day: 15 });
  });

  it('rejects dates that do not exist', () => {
    expect(parseISODate('2026-02-31')).toBeNull();
    expect(parseISODate('2026-02-29')).toBeNull();
    expect(parseISODate('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it('rejects out of range and malformed values', () => {
    expect(parseISODate('2026-13-01')).toBeNull();
    expect(parseISODate('2026-00-10')).toBeNull();
    expect(parseISODate('2026-1-5')).toBeNull();
    expect(parseISODate('15-01-2026')).toBeNull();
    expect(parseISODate('not-a-date')).toBeNull();
    expect(parseISODate('')).toBeNull();
  });
});

describe('wordCount and readMinutes', () => {
  it('counts whitespace separated words', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount('   \n  ')).toBe(0);
    expect(wordCount('one two')).toBe(2);
    expect(wordCount('  alpha\n\n beta  ')).toBe(2);
  });

  it('never reports less than one minute', () => {
    expect(readMinutes(0)).toBe(1);
    expect(readMinutes(200)).toBe(1);
    expect(readMinutes(300)).toBe(2);
  });
});

describe('streak', () => {
  it('returns zero without entries', () => {
    expect(streak([])).toBe(0);
  });

  it('counts a run ending today', () => {
    expect(streak([dated(isoDaysAgo(0))])).toBe(1);
    expect(streak([dated(isoDaysAgo(0)), dated(isoDaysAgo(1)), dated(isoDaysAgo(2))])).toBe(3);
  });

  it('stays alive when the last entry was yesterday', () => {
    expect(streak([dated(isoDaysAgo(1)), dated(isoDaysAgo(2))])).toBe(2);
  });

  it('breaks on a gap', () => {
    expect(streak([dated(isoDaysAgo(0)), dated(isoDaysAgo(2))])).toBe(1);
    expect(streak([dated(isoDaysAgo(3))])).toBe(0);
  });

  it('ignores future dates', () => {
    expect(streak([dated(isoDaysAgo(-3))])).toBe(0);
    expect(streak([dated(isoDaysAgo(-3)), dated(isoDaysAgo(0))])).toBe(1);
  });

  it('collapses repeated days and drops invalid dates', () => {
    expect(streak([dated(isoDaysAgo(0)), dated(isoDaysAgo(0))])).toBe(1);
    expect(streak([dated('2026-02-31')])).toBe(0);
    expect(streak([dated('2026-02-31'), dated(isoDaysAgo(0))])).toBe(1);
  });
});

describe('wroteToday', () => {
  it('matches only the current local day', () => {
    expect(wroteToday([dated(todayISO())])).toBe(true);
    expect(wroteToday([dated(isoDaysAgo(1))])).toBe(false);
    expect(wroteToday([])).toBe(false);
  });
});

describe('streakTier', () => {
  it('maps day counts to tiers', () => {
    expect(streakTier(0)).toBe(0);
    expect(streakTier(1)).toBe(1);
    expect(streakTier(9)).toBe(1);
    expect(streakTier(10)).toBe(2);
    expect(streakTier(30)).toBe(3);
    expect(streakTier(100)).toBe(4);
    expect(streakTier(200)).toBe(5);
  });
});

describe('labels', () => {
  it('falls back to the raw value for unusable dates', () => {
    expect(longDate('2026-02-31')).toBe('2026-02-31');
    expect(longDate('garbage')).toBe('garbage');
    expect(monthLabel('garbage')).toBe('garbage');
  });

  it('formats usable dates', () => {
    expect(longDate('2026-01-15')).toContain('2026');
    expect(monthLabel('2026-03')).toContain('2026');
  });
});
