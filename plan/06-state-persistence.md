# 06 - State, URL, Persistence, Theme

**Status**: todo  
**Depends on**: [04-components](04-components.md), [05-ui-render](05-ui-render.md)  
**Read first**: [`PLAN.md`](../PLAN.md), UI/state contracts

## Objective

Implement URL/share behavior, localStorage persistence, and theme initialization/toggle.

## Scope

- `src/app.js`
- Theme toggle markup/styles hooks
- Share/clipboard/toast/alert integration

## Tasks

1. On load: read `?ref=` and last successful search from `localStorage`. If `?ref=` present, it wins; prefill and auto-run. Else restore last search and auto-run.
2. Store last successful search in `localStorage` after successful search.
3. Share button click only: update URL `?ref=`. Use `navigator.share` when available; otherwise copy link to clipboard. Success confirmation via `app-toast`; failures via static `app-alert`.
4. Theme: detect initial mode from `prefers-color-scheme`, apply manual toggle, persist user choice in `localStorage`, restore on load.
5. Ensure URL is not updated during normal search; only Share updates it.
6. Handle stale async results so old worker responses do not overwrite newer UI state.

## Acceptance checks

- Loading with `?ref=` auto-runs that query.
- With no `?ref=`, last successful search auto-runs.
- `?ref=` takes precedence over last search.
- Share updates URL only on click and gives success toast / error alert appropriately.
- Theme follows system initially, then respects persisted user toggle.
