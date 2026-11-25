import { getBook, MAX_CHAPTER, resolveBook } from './books.js';

/**
 * @typedef {object} ReferenceQuery
 * @property {number|null} bookNumber - Canonical book number, or null for all books.
 * @property {string} bookName - Canonical book name, or empty when unfiltered.
 * @property {number} chapter
 * @property {number} start
 * @property {number} end
 * @property {boolean} clampEnd - Whether the worker should clamp end to the chapter max.
 * @property {string} display - Normalized text shown once above the results.
 */

const REFERENCE_PATTERN = /(?:^|\s)(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?\s*$/;
const INVALID_CHARACTERS = /[^A-Za-z0-9\s:.-]/;
const REFERENCE_GROUP = /\d+\s*:\s*\d+/g;

/** Build the canonical display text for a parsed query. */
export function formatReference(query) {
    const prefix = query.bookName ? `${query.bookName} ` : '';
    const range = query.end === query.start ? '' : `-${query.end}`;
    return `${prefix}${query.chapter}:${query.start}${range}`;
}

/**
 * Parse a single verse reference into a structured query or a user-facing error.
 * @param {string} input
 * @returns {{ ok: true, query: ReferenceQuery } | { ok: false, error: string }}
 */
export function parseReference(input) {
    const value = typeof input === 'string' ? input.trim().replace(/\s+/g, ' ') : '';
    if (!value) {
        return { ok: false, error: 'Enter a verse reference, for example John 3:16.' };
    }

    if ((value.match(REFERENCE_GROUP) ?? []).length > 1) {
        return { ok: false, error: 'Only one verse reference is supported.' };
    }

    if (INVALID_CHARACTERS.test(value)) {
        return { ok: false, error: 'Use a single reference like John 3:16 or 3:16-18.' };
    }

    const match = REFERENCE_PATTERN.exec(value);
    if (!match) {
        return {
            ok: false,
            error: `Include a chapter and verse, for example 3:16.`,
        };
    }

    const chapter = Number(match[1]);
    let start = Number(match[2]);
    let end = match[3] === undefined ? start : Number(match[3]);

    if (chapter < 1 || chapter > MAX_CHAPTER) {
        return {
            ok: false,
            error: `Chapter must be between 1 and ${MAX_CHAPTER}.`,
        };
    }

    if (start < 1 || end < 1) {
        return { ok: false, error: 'Verse numbers must be 1 or greater.' };
    }

    if (end < start) {
        [start, end] = [end, start];
    }

    const prefix = value.slice(0, match.index).trim();
    let bookNumber = null;
    let bookName = '';

    if (prefix) {
        const resolved = resolveBook(prefix);
        if (!resolved) {
            return {
                ok: false,
                error: `Unknown book "${prefix}". Try a full name or common abbreviation.`,
            };
        }

        if ('ambiguous' in resolved) {
            const names = resolved.ambiguous
                .map((number) => getBook(number)?.name)
                .filter(Boolean)
                .join(' or ');
            return { ok: false, error: `Ambiguous book "${prefix}". Use ${names}.` };
        }

        bookNumber = resolved.number;
        bookName = getBook(bookNumber)?.name ?? '';
    }

    const query = {
        bookNumber,
        bookName,
        chapter,
        start,
        end,
        clampEnd: end !== start,
        display: '',
    };
    query.display = formatReference(query);

    return { ok: true, query };
}
