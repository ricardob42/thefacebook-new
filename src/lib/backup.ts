import { parseISODate } from './stats';
import type { BackupFile, Entry } from './types';

export const BACKUP_FORMAT = 'thefacebook-backup';
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
export const MAX_BACKUP_POSTS = 10000;

const MAX_ID = 200;
const MAX_TITLE = 160;
const MAX_BODY = 20000;

export type ParseResult = { ok: true; posts: Entry[] } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function buildBackup(posts: readonly Entry[]): BackupFile {
  return {
    format: 'thefacebook-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    posts: posts.map((entry) => ({ ...entry }))
  };
}

export function mergeEntries(current: readonly Entry[], incoming: readonly Entry[]): Entry[] {
  const map = new Map<string, Entry>();
  for (const entry of current) map.set(entry.id, entry);
  for (const entry of incoming) map.set(entry.id, entry);
  return [...map.values()];
}

/** Devuelve el motivo por el que un export no podría restaurarse, o null si es válido. */
export function exportRefusal(posts: readonly Entry[], serialized: string): string | null {
  if (!posts.length) return 'There is nothing to back up yet.';
  if (posts.length > MAX_BACKUP_POSTS) {
    return `A backup cannot hold more than ${MAX_BACKUP_POSTS} entries.`;
  }
  if (new Blob([serialized]).size > MAX_BACKUP_BYTES) {
    return `A backup cannot be larger than ${MAX_BACKUP_BYTES / (1024 * 1024)} MB.`;
  }
  return null;
}

export function parseBackup(text: string): ParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'This file is not valid JSON.' };
  }

  if (!isRecord(data) || data.format !== BACKUP_FORMAT || !Array.isArray(data.posts)) {
    return { ok: false, error: 'This is not a valid thefacebook backup.' };
  }

  const posts = data.posts;
  if (posts.length > MAX_BACKUP_POSTS) {
    return { ok: false, error: `This backup holds more than ${MAX_BACKUP_POSTS} entries.` };
  }

  const seen = new Set<string>();
  const parsed: Entry[] = [];
  for (const raw of posts) {
    if (!isRecord(raw)) continue;
    const { id, title, body, date, createdAt } = raw;
    if (typeof id !== 'string' || typeof title !== 'string' || typeof body !== 'string' || typeof date !== 'string') {
      continue;
    }
    if (!id || id.length > MAX_ID || title.length > MAX_TITLE || body.length > MAX_BODY) continue;
    if (seen.has(id) || !parseISODate(date)) continue;
    seen.add(id);
    parsed.push({
      id,
      title,
      date,
      body,
      createdAt: typeof createdAt === 'number' && Number.isFinite(createdAt) ? createdAt : Date.now()
    });
  }

  if (!parsed.length) return { ok: false, error: 'No valid entries were found in this backup.' };
  return { ok: true, posts: parsed };
}
