# .opencode/MEMORY.md

## Decisiones arquitectónicas
- TypeScript estricto (elegido por el usuario): `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noUnusedLocals`, `noUnusedParameters` en `tsconfig.json`; `svelte.config.js` con `vitePreprocess`; `src/svelte-modules.d.ts` declara `*.svelte` para `tsc`.
- Vitest para lógica pura: pruebas en `src/lib/{stats,backup}.test.ts`; sin tests aún de `db.ts`, `entries.svelte.ts`, `share.ts`.
- Precache de fuentes mantenido (76 KB de 147 KB usados) mediante `vite-plugin-pwa` (Workbox generateSW).
- CSP pospuesta (no aplicada aún).
- `navigateFallback` y `cleanupOutdatedCaches` correctos por defecto en el service worker.

## Estado activo
- Fase 2 completada (migración a TypeScript estricto + estructura nueva).
- 4 gates en verde: `tsc --noEmit` → 0; `svelte-check` → 0 errores/0 warnings; `vitest run` → 27/27; `vite build` → OK, precache 18 entradas / 551,38 KiB.
- Smoke en Chrome real → 25/25 comprobaciones; `git diff --check` limpio.
- Review de `@review`: aprobado.
- Trabajo SIN COMMITEAR: `git status` muestra renombres/borrados + archivos nuevos.

## Pendientes inmediatos / déudas
1. Cobertura pendiente: `db.ts`, `entries.svelte.ts`, `share.ts` y ciclo del borrador (debounce 250 ms, volcado en `pagehide`/`visibilitychange`).
2. Reserva baja de review: tras `load()` fallido, un `save()` exitoso muestra lista parcial en memoria sin botón de reintento.
3. Test `exportRefusal` no ejercita el rechazo por tamaño del importador (vive en `Backup.svelte pick()`).
4. CSP pospuesta.
5. Commits pendientes del usuario.

## Comportamiento clave (verificado)
- Entradas en IndexedDB (`thefacebook-local-v2`, store `posts`); borrador en `localStorage`.
- Backup JSON con límites idénticos en export/import: 10 MB, 10.000 posts, fechas ISO válidas.
- Share con fallback a descarga PNG; tema claro/oscuro con script anti-FOUC en `index.html`; PWA offline.
