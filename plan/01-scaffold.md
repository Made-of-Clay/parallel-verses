# 01 - Cleanup & Scaffold

**Status**: todo  
**Depends on**: -  
**Read first**: [`PLAN.md`](../PLAN.md)

## Objective

Replace the Three.js/Vite-TS starter with a minimal no-TypeScript Vite app scaffold that can build to `dist`, while preserving required project files.

## Scope

- Remove: `src/main.ts`, `src/style.css`, `src/vite-env.d.ts`, Three.js remnants (`public/models/`, `public/threejs-icon.svg`), `docs/preview.png`, `tsconfig.json`, starter-specific Vite TS assumptions.
- Keep/adapt: `public/asv.json`, `public/favicon.svg`, `firebase.json`, `.github/workflows/deploy.yml` (adapt later in chunk 8 if needed), `.oxlintrc.json`, `.oxfmtrc.json`, `README.md` (full rewrite in chunk 8).
- Add/update: `index.html`, `src/app.js`, `src/styles.css`, minimal `vite.config.js`, `package.json` scripts/deps, regenerate `pnpm-lock.yaml` after dependency changes.
- Create placeholders/directories for planned modules if helpful: `src/worker.js`, `src/books.js`, `src/search.js`, `src/components/`.

## Tasks

1. Inventory and remove Three.js/TS starter files; preserve uncommitted user changes not related to starter cleanup.
2. Replace `package.json` with minimal deps: `vite`, `oxlint`, `oxfmt`. Scripts: `dev`, `build`, `preview`, `lint`, `fmt`/`fmt:check`.
3. Add `vite.config.js` (minimal ESM, output `dist`, no Three.js chunking leftovers).
4. Create semantic `index.html` shell wired to `src/app.js` and `src/styles.css`; include Pico classless CSS link placeholder/path per `PLAN.md` note.
5. Add minimal `src/app.js` bootstrap and `src/styles.css` base so app loads.

## Acceptance checks

- `pnpm install` succeeds after dependency changes.
- `pnpm build` produces `dist/`.
- `pnpm dev` serves the app shell.
- No TypeScript/Three.js starter artifacts remain.
- `public/asv.json`, Firebase files, lint/format configs remain.
