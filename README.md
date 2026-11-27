# Parallel Verses

Compare a chapter/verse reference across all 66 books of the Protestant Bible using the Berean Standard Bible (BSB).

## Features

- Search with a full book name, a common abbreviation, or no book at all: `John 3:16`, `Jn 3:16`, `1 Cor 13:4-8`, or `3:16`.
- Ranges are normalized; reversed ranges are swapped and out-of-range end verses are clamped to the chapter's last verse.
- All books render in canonical order. Books without the requested verse show a dashed **No verse** state.
- Hide empty cards and reveal their names in a collapsible summary.
- Share a `?ref=` link and toggle between light and dark themes.
- The 4.1 MB BSB dataset is fetched, parsed, and indexed in a Web Worker so the UI stays responsive.

## Styling

The app uses the standard, class-based Pico CSS build. Button variant classes such as `secondary`, `contrast`, and `outline` are available; for example, `<button class="secondary outline">Theme</button>`.

## Local commands

Installation:

```bash
pnpm i
```

Development server:

```bash
pnpm dev
```

Production build to `dist/`:

```bash
pnpm build
```

Preview the production build:

```bash
pnpm preview
```

Lint and format checks:

```bash
pnpm lint
pnpm fmt:check
```

Use `pnpm fmt` to apply formatting and `pnpm lint:fix` for auto-fixable lint issues. There is no test suite by design.

UI inspection (dev-only aid, not tests): with `pnpm dev` running, `pnpm inspect` prints the rendered DOM state, computed styles, and console output, and writes a screenshot to the system temp directory. Pass a URL and optional reference, e.g. `pnpm inspect http://localhost:5173/ "3:16"`. Playwright is included only to let the agent inspect the UI; do not add test files or assertions.

## Data

`public/BSB.compact.json` contains 31,102 verses across 66 books as `{ translation, books: [{ name, chapters: [{ chapter, verses: [[verse, text]] }] }] }`. The worker builds a `book -> chapter -> verse -> text` index from it at startup. It is generated from `public/BSB.min.json` with `python3 scripts/convert_bsb.py`.

## Deployment

The app is a static Vite build with no TypeScript or runtime dependencies. Firebase Hosting serves `dist/` with an SPA rewrite to `/index.html`.

Before deploying, replace the `tjsj-REPLACE-ME` site placeholder in `firebase.json` and the matching `target` in `.github/workflows/deploy.yml`. The GitHub Action installs dependencies with pnpm, runs lint/format checks, builds with Vite, and deploys via `FirebaseExtended/action-hosting-deploy`. Keep the `FIREBASE_SERVICE_ACCOUNT_PLAYGROUND_47769` secret and `projectId` in sync with your Firebase project.
