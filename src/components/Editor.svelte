<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import { save } from '../lib/entries.svelte';
  import { parseISODate, todayISO, wordCount } from '../lib/stats';
  import { readJSON, removeKey, writeJSON } from '../lib/storage';
  import type { Entry } from '../lib/types';

  interface Props {
    entry?: Entry | null;
    ondone: () => void;
  }

  let { entry = null, ondone }: Props = $props();

  const DRAFT = 'thefacebook-draft';
  const DRAFT_DELAY = 250;

  interface Draft {
    title: string;
    body: string;
    date?: string;
  }

  function isDraft(value: unknown): value is Draft {
    if (typeof value !== 'object' || value === null) return false;
    const candidate = value as Record<string, unknown>;
    return (
      typeof candidate.title === 'string' &&
      typeof candidate.body === 'string' &&
      (candidate.date === undefined || typeof candidate.date === 'string')
    );
  }

  const initial = untrack(() => {
    const source = entry;
    const stored = source ? null : readJSON<Draft>(DRAFT, isDraft);
    const draftDate = stored?.date && parseISODate(stored.date) ? stored.date : todayISO();
    return { source, stored, draftDate };
  });
  const draft = initial.stored;

  let title = $state(initial.source?.title ?? draft?.title ?? '');
  let date = $state(initial.source?.date ?? initial.draftDate);
  let body = $state(initial.source?.body ?? draft?.body ?? '');
  let restored = $state(draft !== null);
  let saving = $state(false);
  let error = $state('');
  let form: HTMLFormElement;
  let titleInput: HTMLInputElement;
  let draftTimer: ReturnType<typeof setTimeout> | undefined;
  let draftEnabled = initial.source === null;

  const words = $derived(wordCount(body));

  function flushDraft(): void {
    if (!draftEnabled) return;
    if (title || body) writeJSON(DRAFT, { title, body, date });
    else removeKey(DRAFT);
  }

  $effect(() => {
    if (!draftEnabled) return;
    const snapshot = { title, body, date };
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      if (snapshot.title || snapshot.body) writeJSON(DRAFT, snapshot);
      else removeKey(DRAFT);
    }, DRAFT_DELAY);
  });

  function handleHide(): void {
    flushDraft();
  }

  function handleVisibilityChange(): void {
    if (document.visibilityState === 'hidden') flushDraft();
  }

  onDestroy(() => {
    window.removeEventListener('pagehide', handleHide);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    clearTimeout(draftTimer);
    flushDraft();
  });

  onMount(() => {
    titleInput.focus();
    window.addEventListener('pagehide', handleHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  });

  function discard(): void {
    title = '';
    body = '';
    restored = false;
    removeKey(DRAFT);
  }

  function shortcut(event: KeyboardEvent): void {
    if (saving) return;
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') form.requestSubmit();
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (saving) return;
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      error = 'Please enter a title and an entry.';
      return;
    }
    saving = true;
    error = '';
    try {
      await save({
        id: entry?.id ?? `post-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        title: cleanTitle,
        date,
        body: cleanBody,
        createdAt: entry?.createdAt ?? Date.now()
      });
      draftEnabled = false;
      clearTimeout(draftTimer);
      removeKey(DRAFT);
      ondone();
    } catch (err) {
      error = `Could not save the entry: ${err instanceof Error ? err.message : 'unknown error.'}`;
      saving = false;
    }
  }
</script>

<form class="panel" bind:this={form} onsubmit={submit}>
  <h2>{entry ? 'Edit entry' : 'Publish an entry'}</h2>

  {#if restored}
    <p class="note">
      Draft restored.
      <button class="link" type="button" onclick={discard}>Discard</button>
    </p>
  {/if}

  <div class="field">
    <label for="title">Title</label>
    <input id="title" bind:this={titleInput} bind:value={title} maxlength="160" required autocomplete="off" />
  </div>

  <div class="field">
    <label for="date">Date</label>
    <input id="date" type="date" bind:value={date} required />
  </div>

  <div class="field">
    <label for="body">Entry</label>
    <textarea id="body" bind:value={body} maxlength="20000" required onkeydown={shortcut}></textarea>
    <p class="hint">
      <span>{words} {words === 1 ? 'word' : 'words'}</span>
      <span>Ctrl/⌘ + Enter to publish</span>
    </p>
  </div>

  <div class="actions">
    <button class="btn primary" type="submit" disabled={saving}>
      {entry ? 'Save changes' : 'Publish'}
    </button>
    {#if entry}
      <button class="btn" type="button" onclick={ondone}>Cancel</button>
    {/if}
  </div>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {/if}
</form>

<style>
  .note {
    margin: -8px 0 18px;
    color: var(--muted);
    font-size: 13px;
  }

  .hint {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin: 6px 2px 0;
    color: var(--muted);
    font-size: 12px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .error {
    margin: 14px 0 0;
    color: var(--danger);
    font-size: 13px;
  }

  @media (max-width: 600px) {
    .actions .btn {
      flex: 1;
    }

    .hint span:last-child {
      display: none;
    }
  }
</style>
