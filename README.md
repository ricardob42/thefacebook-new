# thefacebook

A simple, private personal history. Write dated entries, search them, and keep everything on your own device. Installable as a PWA and fully usable offline.

## Features

- Write, edit and remove dated entries (up to 20,000 characters each)
- Entries grouped by month, with search, word counts and reading time
- Writing stats: entries, total words and current day streak
- Draft autosave: an unpublished entry survives a refresh or a closed tab
- Backup as JSON, with a choice to merge into or replace current entries on restore
- Light and dark themes (follows your system on first visit)
- Installable PWA with an offline app shell and a "New entry" home-screen shortcut
- Requests persistent storage so the browser is less likely to evict your data

## Stack

Svelte 5 (runes) · Vite 6 · TypeScript estricto · vite-plugin-pwa (Workbox generateSW) · Vitest 5 · svelte-check · IndexedDB · Fraunces and Bricolage Grotesque (self-hosted via Fontsource)

## Available scripts

| Script | Purpose |
| ------ | ------- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Build the production bundle to `dist/` |
| `npm run preview` | Serve the production bundle locally |
| `npm run check` | Run `svelte-check` against `tsconfig.json` |
| `npm run typecheck` | Run `tsc --noEmit` (strict typecheck) |
| `npm run test` | Run `vitest run` |

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New… → Project** and import the repository.
3. Keep the detected **Vite** preset (build command `npm run build`, output directory `dist`) and deploy.

## Your data

Entries live in your browser's IndexedDB (`thefacebook-local-v2`, store `posts`), the same database the previous vanilla version used. If you deploy this on the same origin as the old app, your existing entries appear automatically. On a different domain or device, use **Backup → Export** on the old app and **Restore** here.

The draft is kept in `localStorage` with a 250 ms debounce and flushed on `pagehide`/`visibilitychange`, so an unpublished entry survives a refresh or a closed tab.

## Project structure

```
index.html             entry point; anti-FOUC theme script
src/
  main.ts              application entry
  App.svelte           shell, tabs, theme toggle
  app.css              design tokens, shared styles
  components/
    Editor.svelte      entry editor and autosaved draft
    History.svelte     month-grouped entries, search
    Entry.svelte       single entry view
    Backup.svelte      JSON export/import with size limits
    Flame.svelte       decorative element
  lib/
    types.ts           shared domain types
    storage.ts         localStorage helpers (draft, theme)
    stats.ts           writing statistics
    db.ts              IndexedDB access (thefacebook-local-v2 / posts)
    entries.svelte.ts  entries store (Svelte 5 runes)
    theme.svelte.ts    light/dark theme store
    backup.ts          JSON backup import/export limits
    share.ts           share with PNG download fallback
  svelte-modules.d.ts  declares *.svelte for tsc
public/icons/          app icons
tsconfig.json          strict TypeScript
svelte.config.js       vitePreprocess
vite.config.js         Vite + vite-plugin-pwa (manifest id/lang/dir)
vitest.config.js       Vitest configuration
vercel.json            security headers and cache rules
```

## Architecture notes

- **Decoupled data layer:** `db.ts` owns IndexedDB access; components and stores call it through small, typed functions. Pure logic (`stats`, `backup` limits) is covered by Vitest tests (`src/lib/stats.test.ts`, `src/lib/backup.test.ts`).
- **Backup limits:** export and import share identical limits (10 MB, 10,000 posts, valid ISO dates).
- **PWA / offline:** `vite-plugin-pwa` generates a service worker with Workbox; fonts are precached (18 entries / ~551 KiB), `navigateFallback` and `cleanupOutdatedCaches` are handled by default, and the app works offline.
- **TypeScript strict:** `tsc --noEmit` and `svelte-check` run clean (0 errors, 0 warnings).
