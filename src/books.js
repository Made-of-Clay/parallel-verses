/**
 * Canonical Protestant book order plus lookup helpers for names and abbreviations.
 */

/** @typedef {{ number: number, name: string }} Book */

const CANONICAL_NAMES = [
    'Genesis',
    'Exodus',
    'Leviticus',
    'Numbers',
    'Deuteronomy',
    'Joshua',
    'Judges',
    'Ruth',
    '1 Samuel',
    '2 Samuel',
    '1 Kings',
    '2 Kings',
    '1 Chronicles',
    '2 Chronicles',
    'Ezra',
    'Nehemiah',
    'Esther',
    'Job',
    'Psalms',
    'Proverbs',
    'Ecclesiastes',
    'Song of Solomon',
    'Isaiah',
    'Jeremiah',
    'Lamentations',
    'Ezekiel',
    'Daniel',
    'Hosea',
    'Joel',
    'Amos',
    'Obadiah',
    'Jonah',
    'Micah',
    'Nahum',
    'Habakkuk',
    'Zephaniah',
    'Haggai',
    'Zechariah',
    'Malachi',
    'Matthew',
    'Mark',
    'Luke',
    'John',
    'Acts',
    'Romans',
    '1 Corinthians',
    '2 Corinthians',
    'Galatians',
    'Ephesians',
    'Philippians',
    'Colossians',
    '1 Thessalonians',
    '2 Thessalonians',
    '1 Timothy',
    '2 Timothy',
    'Titus',
    'Philemon',
    'Hebrews',
    'James',
    '1 Peter',
    '2 Peter',
    '1 John',
    '2 John',
    '3 John',
    'Jude',
    'Revelation',
];

/** All 66 books in canonical order. */
export const BOOKS = Object.freeze(
    CANONICAL_NAMES.map((name, index) => Object.freeze({ number: index + 1, name })),
);

/** Largest chapter number found in the Protestant canon (Psalms 150). */
export const MAX_CHAPTER = 150;

const ROMAN_ORDINAL = { 1: 'i', 2: 'ii', 3: 'iii' };
const WORD_ORDINAL = { 1: 'first', 2: 'second', 3: 'third' };
const SHORT_ORDINAL = { 1: '1st', 2: '2nd', 3: '3rd' };
const ORDINAL_PREFIXES = {
    1: 1,
    i: 1,
    first: 1,
    '1st': 1,
    2: 2,
    ii: 2,
    second: 2,
    '2nd': 2,
    3: 3,
    iii: 3,
    third: 3,
    '3rd': 3,
};

/** Canonical names and their ordinal variants, e.g. "i corinthians". */
const FULL_NAME_ALIASES = new Map();

for (const book of BOOKS) {
    FULL_NAME_ALIASES.set(normalizeBookName(book.name), book.number);

    const numbered = /^([123])\s+(.+)$/.exec(book.name);
    if (!numbered) {
        continue;
    }

    const [, digit, base] = numbered;
    for (const prefix of [digit, ROMAN_ORDINAL[digit], WORD_ORDINAL[digit], SHORT_ORDINAL[digit]]) {
        FULL_NAME_ALIASES.set(normalizeBookName(`${prefix} ${base}`), book.number);
    }
}

/** Explicit abbreviation table; arrays mean the short form is ambiguous. */
const ABBREVIATIONS = new Map([
    ['gen', 1],
    ['gn', 1],
    ['ex', 2],
    ['exod', 2],
    ['lev', 3],
    ['lv', 3],
    ['num', 4],
    ['nm', 4],
    ['deut', 5],
    ['dt', 5],
    ['josh', 6],
    ['jos', 6],
    ['judg', 7],
    ['jg', 7],
    ['ruth', 8],
    ['ru', 8],
    ['sam', [9, 10]],
    ['samuel', [9, 10]],
    ['kg', [11, 12]],
    ['kgs', [11, 12]],
    ['kings', [11, 12]],
    ['chron', [13, 14]],
    ['chronicles', [13, 14]],
    ['ezra', 15],
    ['ezr', 15],
    ['neh', 16],
    ['nehem', 16],
    ['est', 17],
    ['esth', 17],
    ['job', 18],
    ['ps', 19],
    ['psalm', 19],
    ['psalms', 19],
    ['prov', 20],
    ['pr', 20],
    ['eccle', 21],
    ['ecc', 21],
    ['song', 22],
    ['sos', 22],
    ['song of songs', 22],
    ['song of solomon', 22],
    ['canticles', 22],
    ['isa', 23],
    ['is', 23],
    ['jer', 24],
    ['je', 24],
    ['lam', 25],
    ['ezek', 26],
    ['eze', 26],
    ['dan', 27],
    ['da', 27],
    ['hos', 28],
    ['joel', 29],
    ['amos', 30],
    ['obad', 31],
    ['jon', 32],
    ['jonah', 32],
    ['mic', 33],
    ['nah', 34],
    ['hab', 35],
    ['zeph', 36],
    ['hag', 37],
    ['zech', 38],
    ['mal', 39],
    ['matt', 40],
    ['mt', 40],
    ['mark', 41],
    ['mk', 41],
    ['luke', 42],
    ['lk', 42],
    ['john', 43],
    ['jn', 43],
    ['acts', 44],
    ['ac', 44],
    ['rom', 45],
    ['ro', 45],
    ['cor', [46, 47]],
    ['gal', 48],
    ['ga', 48],
    ['eph', 49],
    ['phil', 50],
    ['col', 51],
    ['thess', [52, 53]],
    ['th', [52, 53]],
    ['tim', [54, 55]],
    ['tit', 56],
    ['titus', 56],
    ['philem', 57],
    ['heb', 58],
    ['jas', 59],
    ['pet', [60, 61]],
    ['pt', [60, 61]],
    ['jude', 65],
    ['jud', 65],
    ['rev', 66],
    ['apoc', 66],
]);

/** Base abbreviations that need explicit numbered forms, e.g. "1 cor". */
const NUMBERED_BASES = [
    ['sam', [9, 10]],
    ['samuel', [9, 10]],
    ['kg', [11, 12]],
    ['kgs', [11, 12]],
    ['kings', [11, 12]],
    ['chron', [13, 14]],
    ['chronicles', [13, 14]],
    ['cor', [46, 47]],
    ['corinthians', [46, 47]],
    ['thess', [52, 53]],
    ['th', [52, 53]],
    ['thessalonians', [52, 53]],
    ['tim', [54, 55]],
    ['timothy', [54, 55]],
    ['pet', [60, 61]],
    ['pt', [60, 61]],
    ['peter', [60, 61]],
    ['jn', [62, 63, 64]],
];

for (const [base, numbers] of NUMBERED_BASES) {
    numbers.forEach((number, index) => {
        const ordinal = index + 1;
        for (const prefix of [
            String(ordinal),
            ROMAN_ORDINAL[ordinal],
            WORD_ORDINAL[ordinal],
            SHORT_ORDINAL[ordinal],
        ]) {
            ABBREVIATIONS.set(`${prefix} ${base}`, number);
            ABBREVIATIONS.set(`${prefix}${base}`, number);
        }
    });
}

/** Normalize a book name for case-insensitive alias lookup. */
export function normalizeBookName(value) {
    return value.trim().toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ');
}

/**
 * Look up a book number by name or abbreviation.
 * @returns {{ number: number } | { ambiguous: number[] } | null}
 */
export function resolveBook(value) {
    const key = normalizeBookName(value);
    if (!key) {
        return null;
    }

    if (FULL_NAME_ALIASES.has(key)) {
        return { number: FULL_NAME_ALIASES.get(key) };
    }

    if (ABBREVIATIONS.has(key)) {
        const match = ABBREVIATIONS.get(key);
        return Array.isArray(match) ? { ambiguous: match } : { number: match };
    }

    const prefixed = /^(\S+)\s+(.+)$/.exec(key);
    if (prefixed && Object.hasOwn(ORDINAL_PREFIXES, prefixed[1])) {
        const base = ABBREVIATIONS.get(prefixed[2]);
        const ordinal = ORDINAL_PREFIXES[prefixed[1]];
        if (Array.isArray(base)) {
            const number = base[ordinal - 1];
            return number ? { number } : { ambiguous: base };
        }
    }

    return null;
}

/** Get a canonical book by number (1-66), or null when out of range. */
export function getBook(number) {
    return BOOKS[number - 1] ?? null;
}
