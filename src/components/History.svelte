<script lang="ts">
  import { entries, load, remove } from '../lib/entries.svelte';
  import { wordCount, streak, streakTier, wroteToday, monthLabel } from '../lib/stats';
  import type { Entry as EntryData } from '../lib/types';
  import Entry from './Entry.svelte';
  import Flame from './Flame.svelte';

  interface Props {
    onedit: (entry: EntryData) => void;
    onpublish: () => void;
  }

  let { onedit, onpublish }: Props = $props();

  let query = $state('');
  let leaving = $state<string[]>([]);
  let removeError = $state('');

  const totalWords = $derived(entries.list.reduce((sum, entry) => sum + wordCount(entry.body), 0));
  const days = $derived(streak(entries.list));
  const lit = $derived(days > 0 && wroteToday(entries.list));
  const tier = $derived(lit ? streakTier(days) : 0);

  const haystack = $derived.by(() => {
    const map = new Map<string, string>();
    for (const entry of entries.list) {
      map.set(entry.id, `${entry.title}\n${entry.body}`.toLowerCase());
    }
    return map;
  });

  const visible = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.list;
    return entries.list.filter((entry) => haystack.get(entry.id)?.includes(q) ?? false);
  });

  const months = $derived.by((): [string, EntryData[]][] => {
    const groups = new Map<string, EntryData[]>();
    for (const entry of visible) {
      const key = entry.date.slice(0, 7);
      const bucket = groups.get(key);
      if (bucket) bucket.push(entry);
      else groups.set(key, [entry]);
    }
    return [...groups];
  });

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function reducedMotion(): boolean {
    return matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  async function erase(id: string): Promise<void> {
    if (leaving.includes(id)) return;
    leaving = [...leaving, id];
    try {
      if (!reducedMotion()) await wait(260);
      await remove(id);
      removeError = '';
    } catch (error) {
      removeError = error instanceof Error ? error.message : 'Could not remove the entry.';
    } finally {
      leaving = leaving.filter((current) => current !== id);
    }
  }
</script>

{#if entries.loaded}
  {#if entries.error}
    <div class="panel empty">
      <h2>Could not load your entries.</h2>
      <p>{entries.error}</p>
      <button class="btn primary" type="button" onclick={() => void load()}>Try again</button>
    </div>
  {:else if !entries.list.length}
    <div class="panel empty">
      <div class="emblem"><span></span></div>
      <h2>No entries yet.</h2>
      <p>There is nothing here yet. Write the first entry.</p>
      <button class="btn primary" type="button" onclick={onpublish}>Publish an entry</button>
    </div>
  {:else}
    <dl class="stats">
      <div><dt>{entries.list.length === 1 ? 'Entry' : 'Entries'}</dt><dd>{entries.list.length}</dd></div>
      <div><dt>Words</dt><dd>{totalWords.toLocaleString()}</dd></div>
      <div class="streak" data-tier={tier}>
        <dt>Day streak</dt>
        <dd><Flame {lit} /><span>{days}</span></dd>
      </div>
    </dl>

    <label class="sr-only" for="search">Search your history</label>
    <input
      id="search"
      class="search"
      type="search"
      placeholder="Search your history"
      bind:value={query}
    />

    {#each months as [key, items] (key)}
      <h2 class="month">{monthLabel(key)}</h2>
      {#each items as entry, i (entry.id)}
        <Entry
          {entry}
          index={Math.min(i, 8)}
          leaving={leaving.includes(entry.id)}
          {onedit}
          onremove={erase}
        />
      {/each}
    {:else}
      <p class="none">Nothing matches “{query.trim()}”.</p>
    {/each}

    {#if removeError}
      <p class="remove-error" role="alert">{removeError}</p>
    {/if}
  {/if}
{/if}

<style>
  .empty {
    padding: 56px 24px;
    text-align: center;
  }

  .empty h2 {
    margin-bottom: 8px;
  }

  .empty p {
    margin: 0 0 24px;
    color: var(--muted);
  }

  .emblem {
    position: relative;
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    margin: 0 auto 24px;
  }

  .emblem span {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--accent);
  }

  .emblem::before,
  .emblem::after {
    content: '';
    position: absolute;
    border: 1.5px solid var(--accent);
    border-radius: 50%;
    opacity: 0.3;
  }

  .emblem::before {
    inset: 0;
  }

  .emblem::after {
    inset: -14px;
    opacity: 0.14;
  }

  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 10px;
    margin: 0 0 18px;
  }

  .stats div {
    display: flex;
    flex-direction: column-reverse;
    min-width: 0;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
  }

  .stats dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(18px, 5vw, 30px);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1.1;
    letter-spacing: -0.03em;
    overflow-wrap: anywhere;
  }

  .streak dd {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .streak dd span {
    color: var(--flame-num);
    transition: color 0.4s;
  }

  .stats dt {
    color: var(--muted);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .search {
    width: 100%;
    margin-bottom: 8px;
    padding: 12px 18px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: var(--surface);
    transition: border-color 0.2s, box-shadow 0.2s;
  }

  .search:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 4px var(--glow);
  }

  .month {
    display: flex;
    align-items: center;
    gap: 14px;
    margin: 28px 0 14px;
    color: var(--muted);
    font-size: 18px;
    font-weight: 500;
  }

  .month::after {
    content: '';
    flex: 1;
    height: 1px;
    background: var(--line);
  }

  .none {
    margin: 40px 0;
    color: var(--muted);
    text-align: center;
  }

  .remove-error {
    margin: 14px 0 0;
    color: var(--danger);
    font-size: 13px;
  }
</style>
