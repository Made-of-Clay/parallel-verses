/**
 * Loads and indexes asv.json off the main thread.
 *
 * Protocol:
 *   main -> worker: { type: 'search', query, requestId }
 *   worker -> main: { type: 'ready' }
 *   worker -> main: { type: 'error', requestId?, message }
 *   worker -> main: { type: 'result', requestId, query, display, partial,
 *                     matchCount, emptyCount, emptyBooks, books }
 *
 * The main thread echoes requestId on each request and ignores responses whose
 * requestId no longer matches the latest request, which handles stale results.
 */

import { BOOKS } from './books.js';
import { formatReference, parseReference } from './search.js';

/** @type {Map<number, Map<number, Map<number, string>>>} */
const index = new Map();

/** @type {Map<number, Map<number, number>>} */
const verseMax = new Map();

let ready = false;

/** Fetch, validate, and index the verse dataset. */
async function loadIndex() {
    try {
        const response = await fetch('/asv.json');
        if (!response.ok) {
            throw new Error(`Could not load Bible data (HTTP ${response.status}).`);
        }

        const data = await response.json();
        buildIndex(data);
        ready = true;
        self.postMessage({ type: 'ready' });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        self.postMessage({ type: 'error', message });
    }
}

/** Build book -> chapter -> verse -> text lookup tables from the dataset. */
function buildIndex(data) {
    if (!data || !Array.isArray(data.resultset)) {
        throw new Error('Unexpected Bible data format.');
    }

    for (const entry of data.resultset) {
        const field = entry?.field;
        if (!Array.isArray(field) || field.length < 5) {
            throw new Error('Unexpected verse record in Bible data.');
        }

        const [, bookNumber, chapter, verse, text] = field;
        if (
            !Number.isInteger(bookNumber) ||
            !Number.isInteger(chapter) ||
            !Number.isInteger(verse) ||
            typeof text !== 'string'
        ) {
            throw new Error('Unexpected verse record in Bible data.');
        }

        if (!index.has(bookNumber)) {
            index.set(bookNumber, new Map());
        }
        if (!verseMax.has(bookNumber)) {
            verseMax.set(bookNumber, new Map());
        }

        const chapters = index.get(bookNumber);
        const limits = verseMax.get(bookNumber);
        if (!chapters.has(chapter)) {
            chapters.set(chapter, new Map());
        }

        chapters.get(chapter).set(verse, text);
        limits.set(chapter, Math.max(limits.get(chapter) ?? 0, verse));
    }
}

/** Accept either a parsed query object or a raw reference string. */
function normalizeQuery(value) {
    if (typeof value === 'string') {
        const parsed = parseReference(value);
        return parsed.ok ? parsed.query : null;
    }

    if (
        !value ||
        typeof value !== 'object' ||
        !Number.isInteger(value.chapter) ||
        !Number.isInteger(value.start) ||
        !Number.isInteger(value.end) ||
        value.chapter < 1 ||
        value.start < 1 ||
        value.end < 1
    ) {
        return null;
    }

    const start = Math.min(value.start, value.end);
    const end = Math.max(value.start, value.end);
    return {
        bookNumber: Number.isInteger(value.bookNumber) ? value.bookNumber : null,
        bookName: typeof value.bookName === 'string' ? value.bookName : '',
        chapter: value.chapter,
        start,
        end,
        clampEnd: Boolean(value.clampEnd),
        display: typeof value.display === 'string' ? value.display : '',
    };
}

/** Build the normalized result payload for one query. */
function runSearch(query) {
    const targets = query.bookNumber
        ? BOOKS.filter((book) => book.number === query.bookNumber)
        : BOOKS;
    const books = [];
    const emptyBooks = [];
    let matchCount = 0;
    let partial = false;

    for (const book of targets) {
        const chapters = index.get(book.number);
        const chapterVerses = chapters?.get(query.chapter);
        const chapterLimit = verseMax.get(book.number)?.get(query.chapter) ?? 0;
        const effectiveEnd = Math.min(query.end, chapterLimit);
        const verses = [];

        if (chapterVerses && effectiveEnd >= query.start) {
            for (let verse = query.start; verse <= effectiveEnd; verse++) {
                const text = chapterVerses.get(verse);
                if (text !== undefined) {
                    verses.push({ number: verse, text });
                }
            }
        }

        if (query.clampEnd && query.end > chapterLimit && verses.length > 0) {
            partial = true;
        }

        if (verses.length === 0) {
            emptyBooks.push(book.name);
        } else {
            matchCount += verses.length;
        }

        books.push({ number: book.number, name: book.name, verses });
    }

    return {
        type: 'result',
        query,
        display: query.display || formatReference(query),
        partial,
        matchCount,
        emptyCount: emptyBooks.length,
        emptyBooks,
        books: matchCount === 0 ? [] : books,
    };
}

self.onmessage = (event) => {
    const data = event.data;
    if (!data || data.type !== 'search') {
        return;
    }

    const requestId = Number.isInteger(data.requestId) ? data.requestId : 0;
    if (!ready) {
        self.postMessage({
            type: 'error',
            requestId,
            message: 'Bible data is still loading.',
        });
        return;
    }

    const query = normalizeQuery(data.query);
    if (!query) {
        self.postMessage({
            type: 'error',
            requestId,
            message: 'Invalid verse reference.',
        });
        return;
    }

    self.postMessage({ ...runSearch(query), requestId });
};

loadIndex();
