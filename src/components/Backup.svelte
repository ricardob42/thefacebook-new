<script lang="ts">
  import { entries, replaceAll } from '../lib/entries.svelte';
  import { MAX_BACKUP_BYTES, buildBackup, exportRefusal, mergeEntries, parseBackup } from '../lib/backup';
  import { readString, writeString } from '../lib/storage';
  import type { Entry } from '../lib/types';

  const LAST = 'thefacebook-last-backup';

  let input: HTMLInputElement;
  let pending: Entry[] | null = $state.raw(null);
  let message = $state('');
  let failed = $state(false);
  let busy = $state(false);
  let lastBackup = $state(storedDate(readString(LAST)));

  function storedDate(value: string | null): string | null {
    if (!value || Number.isNaN(Date.parse(value))) return null;
    return value;
  }

  function messageOf(error: unknown): string {
    return error instanceof Error ? error.message : 'unknown error.';
  }

  function say(text: string, isError = false): void {
    message = text;
    failed = isError;
  }

  function exportBackup(): void {
    const payload = buildBackup($state.snapshot(entries.list));
    const json = JSON.stringify(payload, null, 2);
    const refusal = exportRefusal(payload.posts, json);
    if (refusal) {
      say(refusal, true);
      return;
    }
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `thefacebook-backup-${payload.exportedAt.slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    lastBackup = payload.exportedAt;
    writeString(LAST, lastBackup);
    say(`Exported ${payload.posts.length} entries.`);
  }

  async function pick(): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      pending = null;
      say('This file is too large to restore.', true);
      return;
    }
    try {
      const result = parseBackup(await file.text());
      if (!result.ok) {
        pending = null;
        say(result.error, true);
        return;
      }
      pending = result.posts;
      say('');
    } catch (err) {
      pending = null;
      say(`Could not read the backup: ${messageOf(err)}`, true);
    }
  }

  async function restore(mode: 'merge' | 'replace'): Promise<void> {
    const incoming = pending;
    if (!incoming || !incoming.length || busy) return;
    busy = true;
    const list =
      mode === 'merge' ? mergeEntries($state.snapshot(entries.list), incoming) : incoming;
    try {
      await replaceAll(list);
      pending = null;
      say(`Restored ${incoming.length} entries.`);
    } catch (err) {
      say(`Could not restore the backup: ${messageOf(err)}`, true);
    } finally {
      busy = false;
    }
  }

  const lastLabel = $derived(
    lastBackup
      ? new Date(lastBackup).toLocaleDateString(undefined, { dateStyle: 'long' })
      : null
  );
</script>

<section class="panel">
  <h2>Backup</h2>
  <p class="text">
    Save your entries as a JSON file, or restore a previous backup. Everything is kept in this browser unless you
    export it.
  </p>

  <p class="last" class:stale={!lastBackup}>
    {lastLabel ? `Last backup: ${lastLabel}.` : 'You have not exported a backup yet.'}
  </p>

  <div class="actions">
    <button class="btn primary" type="button" onclick={exportBackup}>Export backup</button>
    <button class="btn" type="button" onclick={() => input.click()}>Restore backup</button>
    <input bind:this={input} type="file" accept="application/json,.json" hidden onchange={pick} />
  </div>

  {#if pending && pending.length}
    <div class="confirm">
      <p>
        <strong>{pending.length} {pending.length === 1 ? 'entry' : 'entries'}</strong> found. You have
        {entries.list.length} on this device.
      </p>
      <div class="actions">
        <button
          class="btn primary"
          type="button"
          disabled={busy}
          onclick={() => restore('merge')}
        >
          Merge with current
        </button>
        <button class="btn" type="button" disabled={busy} onclick={() => restore('replace')}>
          Replace all
        </button>
        <button class="btn ghost" type="button" disabled={busy} onclick={() => (pending = null)}>
          Cancel
        </button>
      </div>
    </div>
  {:else}
    <p class="warning">Restoring can merge into your entries or replace everything stored on this device.</p>
  {/if}

  {#if message}
    <p class="message" class:failed role={failed ? 'alert' : 'status'}>{message}</p>
  {/if}
</section>

<style>
  .text {
    margin: 0 0 12px;
    color: var(--muted);
    line-height: 1.6;
  }

  .last {
    margin: 0 0 20px;
    font-size: 13px;
    font-weight: 600;
  }

  .last.stale {
    color: var(--accent);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .warning {
    margin: 20px 0 0;
    color: var(--muted);
    font-size: 12px;
  }

  .confirm {
    margin-top: 20px;
    padding: 16px 18px;
    border: 1px solid var(--accent);
    border-radius: 14px;
    background: var(--bg);
    animation: rise 0.35s var(--ease) both;
  }

  .confirm p {
    margin: 0 0 12px;
  }

  .message {
    margin: 16px 0 0;
    font-size: 13px;
    font-weight: 600;
    animation: rise 0.35s var(--ease) both;
  }

  .message.failed {
    color: var(--danger);
  }

  @media (max-width: 600px) {
    .actions .btn {
      flex: 1;
    }
  }
</style>
