# 05 - UI Render

**Status**: todo  
**Depends on**: [02-data-parser](02-data-parser.md), [03-worker](03-worker.md), [04-components](04-components.md)  
**Read first**: [`PLAN.md`](../PLAN.md), UI/state + component contracts

## Objective

Render the search UI, results summary, 66-card grid, and empty/hide-empty behavior.

## Scope

- `src/app.js`
- `index.html` structure hooks as needed
- `src/styles.css` layout hooks (detailed polish in chunk 7)

## Tasks

1. Build semantic layout: main/header/search form, results summary, controls, grid region.
2. Search controls order: input (full width) + Search button + Share icon button (`title="Share"`). Autofocus input.
3. Wire form submit/Enter to search; show static `app-alert` next to search for validation/unknown-book errors.
4. Render loading/worker-ready/error states. Disable or guard search until worker ready as appropriate.
5. On results: show queried ref once + match summary above grid. Global zero matches => `No matches found`, no cards, no hide-empty control.
6. Render 66 canonical `app-card`s. Matched books show `<b>Book</b>` and verse text with `<sup>` verse numbers (even single verse). Empty/no-verse books render default empty state.
7. Add `Hide empty cards` checkbox; when checked hide empty cards and show `<details><summary>N empty results hidden</summary>` comma-separated hidden book names.
8. Keep cards keyboard/screen-reader focusable.

## Acceptance checks

- All 66 books appear in canonical order when there is at least one global match.
- Global zero matches shows only the no-matches message.
- Empty cards can be hidden/revealed; details summary/count/names are correct.
- Verse/range appears once above grid, not repeated in card headers.
- Error feedback uses `app-alert`, not toast.
