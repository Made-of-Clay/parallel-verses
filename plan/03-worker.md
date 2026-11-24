# 03 - Worker & Data Index

**Status**: todo  
**Depends on**: [01-scaffold](01-scaffold.md), [02-data-parser](02-data-parser.md)  
**Read first**: [`PLAN.md`](../PLAN.md), shared Data model + Worker contract

## Objective

Load and index `public/asv.json` in a Web Worker and answer search requests without blocking the main thread.

## Scope

- `src/worker.js`
- Small message protocol/types (JSDoc) used by `src/app.js`.
- Any worker-safe helpers imported from parser/books modules.

## Tasks

1. On startup, fetch `public/asv.json`, parse, and build index: `bookNum -> chapterNum -> verseNum -> text`.
2. Derive or load canonical book/chapter verse-max metadata needed for clamping and empty-card rendering.
3. Post `{ type: "ready" }` when indexed; post `{ type: "error", message }` on fetch/parse/index failures.
4. Handle `{ type: "search", query }`: parse/validate via shared logic, clamp out-of-range end to chapter max as partial match, return normalized payload for all 66 books in canonical order (or filtered book mode as defined).
5. Include enough result metadata for UI: requested ref display, normalized range, per-book match/no-verse state, partial/clamped flag, global match count, hidden/empty counts.
6. Keep payloads minimal; avoid sending large unnecessary structures.

## Acceptance checks

- Worker loads 5.3 MB ASV without blocking UI interaction during parse/index.
- Main thread receives ready/error states.
- Search results cover all 66 books in canonical order unless book filter is present.
- Out-of-range end is clamped and marked partial.
- Stale-query handling strategy is documented/implemented in app-worker protocol.
