# 04 - Web Components

**Status**: todo  
**Depends on**: [01-scaffold](01-scaffold.md)  
**Read first**: [`PLAN.md`](../PLAN.md), shared Web component contracts

## Objective

Implement raw browser-standard web components for alert, toast, and cards.

## Scope

- `src/components/app-alert.js`
- `src/components/app-toast.js`
- `src/components/app-card.js`
- Component registration/import wiring as needed by app.

## Tasks

1. **`app-alert`**: shadow DOM, default slot, `show()`/`hide()` visibility toggles only, outer-owned content. `--app-alert-color` drives border/accent; derive 25% bg via `color-mix` with fallback. Parts: `container`, `message`. `role="alert"`.
2. **`app-toast`**: shadow DOM, default slot, `timeout-seconds` default `5`. `show()` reveals + clears/restarts timer; `hide()` cancels timer + hides; auto-hide on timeout. Single fixed instance behavior supported by styling/API usage. Optional `--app-toast-color`, same alpha pattern. Parts: `container`, `message`. `role="status"`.
3. **`app-card`**: shadow DOM, default slot. When slot empty, render dashed empty-state container with `<em>No verse</em>`. Style slotted `b/sup/em` via `::slotted(...)`. Parts: `card`, `body`, `empty`. Focusable with visible focus style.
4. Ensure components do not depend on Pico light-DOM selectors penetrating shadow DOM; use inherited CSS vars and exposed `:host` vars/parts.
5. Keep JS small and self-documenting; add terse JSDoc for public methods/attributes.

## Acceptance checks

- Components work in plain browser ESM with Vite dev/build.
- `app-alert` persists until hidden by app logic.
- `app-toast` shows success confirmations only and auto-hides after timeout.
- `app-card` renders default dashed `<em>No verse</em>` when empty.
- External styling possible through documented `:host` vars and `::part(...)`.
