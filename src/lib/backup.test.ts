import { describe, expect, it } from 'vitest';
import {
  MAX_BACKUP_BYTES,
  MAX_BACKUP_POSTS,
  buildBackup,
  exportRefusal,
  mergeEntries,
  parseBackup
} from './backup';
import type { Entry } from './types';

function entry(overrides: Partial<Entry> = {}): Entry {
  return {
    id: 'post-1',
    title: 'A title',
    date: '2026-01-15',
    body: 'A body',
    createdAt: 1768444800000,
    ...overrides
  };
}

function fileOf(posts: unknown, format: unknown = 'thefacebook-backup'): string {
  return JSON.stringify({ format, version: 1, exportedAt: '2026-01-15T10:00:00.000Z', posts });
}

describe('parseBackup', () => {
  it('accepts a backup it produced itself', () => {
    const result = parseBackup(JSON.stringify(buildBackup([entry()])));
    expect(result).toEqual({ ok: true, posts: [entry()] });
  });

  it('rejects broken JSON and unknown shapes', () => {
    expect(parseBackup('{')).toEqual({ ok: false, error: 'This file is not valid JSON.' });
    expect(parseBackup('"text"')).toEqual({
      ok: false,
      error: 'This is not a valid thefacebook backup.'
    });
    expect(parseBackup(JSON.stringify({ format: 'other', posts: [] }))).toEqual({
      ok: false,
      error: 'This is not a valid thefacebook backup.'
    });
    expect(parseBackup(JSON.stringify({ format: 'thefacebook-backup', posts: 'nope' }))).toEqual({
      ok: false,
      error: 'This is not a valid thefacebook backup.'
    });
  });

  it('drops entries that are malformed or out of bounds', () => {
    const posts: unknown[] = [
      entry(),
      entry({ id: 'bad-date', date: '2026-02-31' }),
      entry({ id: 'long-title', title: 'x'.repeat(161) }),
      entry({ id: 'long-body', body: 'x'.repeat(20001) }),
      entry({ id: '' }),
      { ...entry(), date: 12345 },
      { id: 'missing-fields' },
      null
    ];
    const result = parseBackup(fileOf(posts));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.posts.map((post) => post.id)).toEqual(['post-1']);
  });

  it('reports a backup without any usable entry', () => {
    expect(parseBackup(fileOf([]))).toEqual({
      ok: false,
      error: 'No valid entries were found in this backup.'
    });
    expect(parseBackup(fileOf([entry({ date: '2026-02-31' })]))).toEqual({
      ok: false,
      error: 'No valid entries were found in this backup.'
    });
  });

  it('keeps the first entry of each duplicated id', () => {
    const result = parseBackup(fileOf([entry(), entry({ title: 'Second' })]));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.posts).toHaveLength(1);
    if (result.ok) expect(result.posts[0]?.title).toBe('A title');
  });

  it('refuses a backup above the entry limit', () => {
    const posts = Array.from({ length: MAX_BACKUP_POSTS + 1 }, (_, i) => entry({ id: `id-${i}` }));
    const result = parseBackup(fileOf(posts));
    expect(result).toEqual({
      ok: false,
      error: `This backup holds more than ${MAX_BACKUP_POSTS} entries.`
    });
  });

  it('normalises a missing or unusable createdAt', () => {
    const before = Date.now();
    const result = parseBackup(fileOf([{ ...entry(), createdAt: 'nope' }]));
    expect(result.ok).toBe(true);
    if (result.ok) {
      const createdAt = result.posts[0]?.createdAt ?? 0;
      expect(createdAt).toBeGreaterThanOrEqual(before);
      expect(createdAt).toBeLessThanOrEqual(Date.now());
    }
  });
});

describe('mergeEntries', () => {
  it('lets incoming entries win and keeps insertion order', () => {
    const first = entry({ id: 'a' });
    const second = entry({ id: 'b', title: 'Old' });
    const override = entry({ id: 'b', title: 'New' });
    const third = entry({ id: 'c' });

    const merged = mergeEntries([first, second], [override, third]);
    expect(merged.map((post) => post.id)).toEqual(['a', 'b', 'c']);
    expect(merged[1]?.title).toBe('New');
  });
});

describe('exportRefusal', () => {
  it('accepts a backup that round-trips through the importer', () => {
    const posts = [entry(), entry({ id: 'post-2', title: 'Second' })];
    const json = JSON.stringify(buildBackup(posts));
    expect(exportRefusal(posts, json)).toBeNull();
    const result = parseBackup(json);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.posts).toEqual(posts);
  });

  it('refuses an empty backup, which the importer would reject', () => {
    const posts: Entry[] = [];
    const json = JSON.stringify(buildBackup(posts));
    expect(exportRefusal(posts, json)).toBe('There is nothing to back up yet.');
    expect(parseBackup(json).ok).toBe(false);
  });

  it('refuses a backup above the entry limit, which the importer would reject', () => {
    const posts = Array.from({ length: MAX_BACKUP_POSTS + 1 }, (_, i) => entry({ id: `id-${i}` }));
    const json = JSON.stringify(buildBackup(posts));
    expect(exportRefusal(posts, json)).toBe(
      `A backup cannot hold more than ${MAX_BACKUP_POSTS} entries.`
    );
    expect(parseBackup(json).ok).toBe(false);
  });

  it('refuses a backup above the size limit that the importer checks on the file', () => {
    const filler = 'x'.repeat(20000);
    const posts = Array.from({ length: 600 }, (_, i) => entry({ id: `id-${i}`, body: filler }));
    const json = JSON.stringify(buildBackup(posts));
    expect(new Blob([json]).size).toBeGreaterThan(MAX_BACKUP_BYTES);
    expect(exportRefusal(posts, json)).toBe(
      `A backup cannot be larger than ${MAX_BACKUP_BYTES / (1024 * 1024)} MB.`
    );
  });
});
