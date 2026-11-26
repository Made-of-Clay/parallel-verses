# Parallel Verses — Implementation Plan

Canonical index for implementation. Read this file first, then the active chunk in `plan/`.

## How to use this split plan

- **Canonical source**: `PLAN.md` owns shared decisions/contracts. If a contract changes, update `PLAN.md` first, then update affected chunks.
- **Execution**: work one chunk at a time in a fresh session; read `PLAN.md` + the chunk file. Read prior chunks only when dependencies require it.
- **Status**: update the checklist below as chunks move todo/in progress/done.

## Status

| Chunk | Status | File | Depends on |
|---|---|---|---|
| 1. Cleanup & scaffold | done | [plan/01-scaffold.md](plan/01-scaffold.md) | - |
| 2. Book metadata & parser | done | [plan/02-data-parser.md](plan/02-data-parser.md) | 1 |
| 3. Worker & data index | done | [plan/03-worker.md](plan/03-worker.md) | 1, 2 |
| 4. Web components | done | [plan/04-components.md](plan/04-components.md) | 1 |
| 5. UI render | done | [plan/05-ui-render.md](plan/05-ui-render.md) | 2, 3, 4 |
| 6. State/persistence | done | [plan/06-state-persistence.md](plan/06-state-persistence.md) | 4, 5 |
| 7. Styling polish & a11y | done | [plan/07-styling-a11y.md](plan/07-styling-a11y.md) | 4, 5, 6 |
| 8. CI/README/Firebase | done | [plan/08-ci-docs.md](plan/08-ci-docs.md) | 1, 5 |

## Summary

Static, no-TypeScript web app that compares a selected chapter/verse reference across all 66 Protestant Bible books (ASV). Built with plain HTML/CSS/ES modules, bundled by Vite for deployment to `dist`, styled with classless Pico from `Made-of-Clay/pico`. UI feedback/cards use small browser-standard Web Components (shadow DOM, no component libraries).

## Confirmed decisions

| Area | Decision |
|---|---|
| Translation/data | ASV, `public/asv.json` (already present, 5.3 MB, 31,103 verses, 66 books) |
| Data delivery | Single JSON file loaded/indexed in a **Web Worker** (not Service Worker) to protect main thread |
| Canon | Protestant 66-book canon; always render all books, even when a book has no matching chapter/verse |
| Search grammar | `[BookName ]{chapter}:{start}[-{end}]`; hyphens only; spaces around hyphens allowed; single ref only; no chapter-only; no cross-chapter |
| Search trigger | Enter or Search button only; no live/debounced search |
| Stack | No TypeScript; keep Vite for minimal bundle/build to `dist`; keep oxlint/oxfmt; keep GitHub Action/Firebase scaffolding |
| Components | Browser-standard custom elements + shadow DOM; no Lit/libs/build step for components; Vite still used for app build/dev |
| Styling | Pico classless, pinned to `Made-of-Clay/pico@main`; default accent colors; manual light/dark toggle honoring `prefers-color-scheme` |
| Feedback | Errors/validation use static `app-alert` next to search; `app-toast` is success/confirmation only; no transient error toasts |
| Tests | No automated test suite. Playwright is a dev-only aid for agent UI inspection, not a test framework; never author test files, test runners, or assertions. |

## Target layout

```text
index.html
src/
  app.js                  # UI bootstrap, state, events, rendering
  worker.js               # fetch/parse/index/search off main thread
  books.js                # canonical book metadata + name/abbrev normalization
  search.js               # parse/normalize/validate reference input
  styles.css              # small app-specific layer over Pico
  components/
    app-alert.js          # static alert component
    app-toast.js          # transient success toast component
    app-card.js           # result card / empty-state component
public/
  asv.json
  favicon.svg
vite.config.js            # minimal JS build config, output dist
package.json              # vite + oxlint + oxfmt + playwright (dev-only UI inspection)
```

> Exact file split is implementation detail; keep modules small and self-documenting. Prefer function declarations except callbacks / single-line immediate-return expressions.

## Shared contracts

### Data model
- `public/asv.json` format: `{ "resultset": [{ "field": [1001001, 1, 1, 1, "In the beginning..."] }, ...] }`
- Field tuple: `[id, bookNum, chapter, verse, text]`, where `id = bookNum*1000000 + chapter*1000 + verse`. 66 books, 31,103 verses.

### Worker contract
- Worker fetches/parses/indexes `public/asv.json` off main thread.
- Index for lookup: `bookNum -> chapterNum -> verseNum -> text`; keep canonical book metadata available for validation/rendering.
- Messages: main thread sends `{ type: "search", query }`; worker posts `{ type: "ready" }` after index built, `{ type: "error", ... }` on load/parse failure, and search result payloads for valid requests.
- Main thread renders loading/ready state, ignores stale responses when newer query issued, and owns DOM/URL/localStorage/theme state.

### Search/validation contract
- Pattern: optional book name/abbrev + whitespace + `chapter:verse` or `chapter:start-end`. Hyphen only; spaces around `:` and `-` allowed; single ref only.
- Book filter: recognized book name/abbrev filters to that book only. Accept common abbreviations/aliases (`Jn`, `1 Cor`, `I Corinthians`, `Psalm`/`Psalms`, `Song of Solomon`, etc.) via explicit table in `books.js`.
- Unknown/ambiguous book name: static `app-alert` next to search with error text; no search executed.
- Invalid input: static `app-alert` next to search; no search executed. Invalid cases: empty, missing chapter/verse, non-numeric, `0:0`, `200:1`, `3:0`, malformed separators, chapter-only, cross-chapter, multi-ref.
- Reversed range `17-16` swaps silently to `16-17`.
- End verse beyond chapter max clamps to chapter max and is treated as partial match.
- Book missing requested chapter/verse: per-book empty/no-verse card when any global matches exist; globally zero matches => `No matches found`, no cards.

### Web component contracts

All components are browser-standard custom elements using shadow DOM. No Lit, no component build tooling. Default slot only. Classless Pico does not penetrate shadow DOM; components include small self-contained styles, use inherited Pico CSS vars where practical, and expose `:host` CSS vars + `::part(...)`.

- **`app-alert`**: persistent inline alert next to search; only error/important static feedback. `show()`/`hide()` toggle visibility only; outer code owns slot content. Outer sets `--app-alert-color`; component uses it for border/accent and derives subtle bg/border via `color-mix(in srgb, var(--app-alert-color) 25%, transparent)` with fallback. Parts: `container`, `message`. A11y: `role="alert"`.
- **`app-toast`**: single fixed transient success/confirmation toast; never errors. `timeout-seconds` default `5`. `show()` reveals, clears pending timer, restarts countdown; `hide()` cancels timer and hides; timeout auto-hides. New show replaces visible content/state. Optional `--app-toast-color` with same `color-mix` pattern. Parts: `container`, `message`. A11y: `role="status"` (polite).
- **`app-card`**: result card shell. Default slot receives outer content, typically `<b>Book Name</b>` + verse markup with `<sup>` numbers. When slot empty, component renders dashed empty-state area with `<em>No verse</em>`. Styles slotted content via `::slotted(b)`, `::slotted(sup)`, `::slotted(em)`. Parts: `card`, `body`, `empty`. Focusable with visible focus style.

### UI/state contracts
- Layout: semantic markup, full width, no max-width container, responsive grid collapsing to 1 column, sticky search bar, no sticky page header, grid only.
- Controls: input spans width + `Search` button + Share icon button (`title="Share"`). Input autofocus on load. `app-alert` appears next to search.
- Share: updates `?ref=` only on click. Use `navigator.share` when available; else copy to clipboard. Success => `app-toast`; clipboard/share failure => static `app-alert`.
- Summary above grid: queried verse/range shown once + match summary. No cards/controls for global zero-match case except `No matches found`.
- Cards: all 66 books in canonical order; `app-card` instances; book name in `<b>`; verse numbers always in `<sup>`; empty books show `<em>No verse</em>` in dashed area.
- Hide empty: checkbox `Hide empty cards`; checked hides empty/no-verse cards; under checkbox `<details><summary>N empty results hidden</summary>` comma-separated hidden book names `</details>`.
- State: `?ref=` prefill+auto-run on load; `?ref=` wins over last search. Last successful search in `localStorage`, restored+auto-run when no `?ref=`. Theme manual toggle, initial `prefers-color-scheme`, persisted in `localStorage`.

## Styling / build / CI

- Pico classless from `Made-of-Clay/pico`, pinned to `main`. Preferred include: jsDelivr GitHub CDN branch-pinned classless CSS (confirm exact path before implementation).
- Keep custom CSS minimal; components expose `:host` vars/`::part` hooks.
- Vite kept for minimal build to `dist`; no TS. Scripts target: `dev`, `build`, `preview`, `lint`, `fmt`/`fmt:check`, `inspect` (agent UI inspection).
- GitHub Action: install pnpm/node, install deps, lint/format check as desired, `pnpm run build`, deploy `dist` via Firebase action. `firebase.json` public remains `dist`; Firebase `site`/deploy target remain `tjsj-REPLACE-ME`.

## Accessibility checklist

- Keyboard reachable search, share, hide-empty checkbox, theme toggle, and cards.
- Visible focus styles, including `app-card`.
- Form labels/accessible names for icon-only controls.
- `app-alert` uses `role="alert"`; `app-toast` uses `role="status"`; summary/feedback announced appropriately.
- Semantic landmarks/headings; card content readable in order.
- Color not sole indicator of empty/hidden/error/success state.

## Open implementation notes

- Confirm exact `pico.classless.min.css` path in `Made-of-Clay/pico@main` before wiring CDN.
- Book abbreviation table should be explicit and smoke-checked manually or via agent-driven UI inspection (no test framework).
- `asv.json` is 5.3 MB; worker should emit ready state and avoid blocking UI; transfer minimal result payloads.
- Clipboard/share failures show static `app-alert` with error text; success uses `app-toast`.
- Web components must be styled for shadow DOM; do not rely on classless Pico selectors penetrating internals.
- Playwright exists solely so the agent can inspect the rendered page (DOM, computed styles, console, screenshot) via `pnpm inspect`. It is not a test suite; do not add test files or assertions.
