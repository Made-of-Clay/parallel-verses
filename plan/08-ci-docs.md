# 08 - CI, README, Firebase Placeholders

**Status**: todo  
**Depends on**: [01-scaffold](01-scaffold.md), [05-ui-render](05-ui-render.md)  
**Read first**: [`PLAN.md`](../PLAN.md), Styling/build/CI section

## Objective

Align deployment/docs/config with the Vite JS static app while keeping Firebase placeholders.

## Scope

- `.github/workflows/deploy.yml`
- `README.md`
- `firebase.json` / related config only if needed
- `.oxlintrc.json`, `.oxfmtrc.json` ignore patterns if needed

## Tasks

1. Update GitHub Action for Vite JS build: install pnpm/node, `pnpm install`, optional lint/format check, `pnpm run build`, deploy `dist` via Firebase action. Keep existing secrets/project wiring.
2. Keep Firebase `public` as `dist`; leave `site`/target `tjsj-REPLACE-ME` placeholders until Firebase setup.
3. Rewrite `README.md` for Parallel Verses: purpose, local dev/build/preview/lint/fmt commands, deployment notes, ASV data note.
4. Confirm lint/format configs ignore generated/build artifacts appropriately (`dist`, etc.) without ignoring source.
5. Do not add test tooling.

## Acceptance checks

- CI workflow has no TS/Three.js assumptions and builds with Vite.
- Firebase config still targets `dist` and keeps placeholders.
- README reflects actual project behavior and commands.
- `pnpm lint` and `pnpm build` succeed in clean environment.
