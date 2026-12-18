import * as db from './db';
import type { Entry } from './types';

export const entries = $state<{ list: Entry[]; loaded: boolean; error: string }>({
  list: [],
  loaded: false,
  error: ''
});

function newestFirst(a: Entry, b: Entry): number {
  if (a.date === b.date) return (b.createdAt || 0) - (a.createdAt || 0);
  return b.date.localeCompare(a.date);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export async function load(): Promise<void> {
  entries.error = '';
  try {
    entries.list = (await db.getAll()).sort(newestFirst);
  } catch (error) {
    entries.error = messageOf(error);
  } finally {
    entries.loaded = true;
  }
}

export async function save(entry: Entry): Promise<void> {
  await db.save(entry);
  const rest = entries.list.filter((current) => current.id !== entry.id);
  entries.list = [...rest, entry].sort(newestFirst);
  entries.error = '';
}

export async function remove(id: string): Promise<void> {
  await db.remove(id);
  entries.list = entries.list.filter((current) => current.id !== id);
  entries.error = '';
}

export async function replaceAll(list: readonly Entry[]): Promise<void> {
  await db.replaceAll(list);
  entries.list = [...list].sort(newestFirst);
  entries.error = '';
}
