# 02 - Book Metadata & Parser

**Status**: done  
**Depends on**: [01-scaffold](01-scaffold.md)  
**Read first**: [`PLAN.md`](../PLAN.md), shared Search/validation contract

## Objective

Implement canonical book metadata and reference parsing/normalization as pure JS modules.

## Scope

- `src/books.js` - canonical 66 Protestant books, chapter metadata as needed, explicit abbreviation/alias table, lookup/normalization helpers.
- `src/search.js` - parse/normalize/validate input into a structured query or error.

## Tasks

1. Define canonical book order/names (66 books) and an explicit alias/abbreviation map. Include common forms like `Jn`, `1 Cor`, `I Corinthians`, `Psalm/Psalms`, `Song of Solomon`.
2. Implement parser for `[BookName ]{chapter}:{start}[-{end}]`; allow spaces around `:` and `-`; hyphen only.
3. Normalize: trim/collapse whitespace, detect book prefix, parse integers strictly.
4. Validation/errors: return structured error for unknown/ambiguous book, empty/malformed/non-numeric/`0`/out-of-shape cases, chapter-only, cross-chapter, multi-ref. Do not execute search.
5. Edge behavior: reverse range swap (`17-16` -> `16-17`); mark clamp-needed out-of-range end for caller/worker handling; single-ref only.
6. Export small, self-documenting functions with terse JSDoc where useful.

## Acceptance checks

- Book-only filter resolves to one book; unknown book produces error suitable for `app-alert`.
- Valid refs parse with/without book prefix and spaces around separators.
- Invalid forms listed in `PLAN.md` are rejected with clear error text.
- Reversed ranges are normalized before search.
- No UI/DOM dependencies; modules are reusable by worker/app.
