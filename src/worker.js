/**
 * Loads and indexes BSB.compact.json off the main thread.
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
        const response = await fetch('/BSB.compact.json');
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
    if (!data || typeof data.translation !== 'string' || !Array.isArray(data.books)) {
        throw new Error('Unexpected Bible data format.');
    }

    // BSB books are already in canonical order, so their position supplies the
    // book number used by BOOKS and by reference parsing.
    for (const [bookPosition, book] of data.books.entries()) {
        const bookNumber = bookPosition + 1;
        if (!book || !Array.isArray(book.chapters)) {
            throw new Error('Unexpected book record in Bible data.');
        }

        if (!index.has(bookNumber)) {
            index.set(bookNumber, new Map());
        }
        if (!verseMax.has(bookNumber)) {
            verseMax.set(bookNumber, new Map());
        }

        const chapters = index.get(bookNumber);
        const limits = verseMax.get(bookNumber);

        for (const chapter of book.chapters) {
            const chapterNumber = chapter?.chapter;
            const verses = chapter?.verses;
            if (!Number.isInteger(chapterNumber) || !Array.isArray(verses)) {
                throw new Error('Unexpected chapter record in Bible data.');
            }
            if (!chapters.has(chapterNumber)) {
                chapters.set(chapterNumber, new Map());
            }

            const chapterVerses = chapters.get(chapterNumber);
            let lastVerse = 0;
            for (const verse of verses) {
                if (
                    !Array.isArray(verse) ||
                    verse.length !== 2 ||
                    !Number.isInteger(verse[0]) ||
                    typeof verse[1] !== 'string'
                ) {
                    throw new Error('Unexpected verse record in Bible data.');
                }

                const [verseNumber, text] = verse;
                chapterVerses.set(verseNumber, text);
                lastVerse = Math.max(lastVerse, verseNumber);
            }
            limits.set(chapterNumber, lastVerse);
        }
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
