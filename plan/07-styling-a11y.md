# 07 - Styling Polish & Accessibility

**Status**: done  
**Depends on**: [04-components](04-components.md), [05-ui-render](05-ui-render.md), [06-state-persistence.md](06-state-persistence.md)  
**Read first**: [`PLAN.md`](../PLAN.md), Styling/build + Accessibility checklist

## Objective

Polish visual layout and complete accessibility behavior across app and components.

## Scope

- `src/styles.css`
- Component shadow styles/parts/CSS vars
- `index.html` semantics/labels where needed

## Tasks

1. Integrate Pico classless from `Made-of-Clay/pico@main` (confirm exact classless CSS path before wiring). Keep custom CSS minimal.
2. Implement full-width responsive grid, 1-column collapse, sticky search bar, no sticky page header.
3. Style component host layout and exposed parts: alert next to search, single fixed toast, card focus/empty dashed area.
4. Verify visible focus styles for input, buttons, checkbox, theme toggle, cards, details/summary.
5. Add/verify accessible names for icon-only Share button and theme toggle; semantic landmarks/headings.
6. Confirm `app-alert`/`app-toast` roles behave as intended; add polite status region for result summary if needed without duplicating alert/toast announcements.
7. Ensure color is not sole indicator for error/success/empty/hidden states.

## Acceptance checks

- Layout matches plan: full width, responsive grid, sticky search, no sticky header.
- Keyboard-only navigation reaches all interactive elements and cards.
- Focus is always visible.
- Components remain theme-compatible in light/dark modes.
- A11y smoke check passes for labels, landmarks, and live feedback.
