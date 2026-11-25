import './components/index.js';
import { parseReference } from './search.js';

const LAST_REF_KEY = 'parallel-verses:last-ref';
const THEME_KEY = 'parallel-verses:theme';

const form = document.querySelector('#search-form');
const input = document.querySelector('#reference');
const searchButton = form?.querySelector('button[type="submit"]');
const shareButton = document.querySelector('#share');
const themeButton = document.querySelector('#theme-toggle');
const searchAlert = document.querySelector('#search-alert');
const toast = document.querySelector('#toast');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
const resultControls = document.querySelector('#result-controls');
const hideEmpty = document.querySelector('#hide-empty');
const hiddenDetails = document.querySelector('#hidden-details');
const grid = document.querySelector('#grid');

let workerReady = false;
let latestRequestId = 0;
let renderedCards = [];
let currentRef = '';
let pendingAutoRef = '';
let autoRunDone = false;

/** Read a localStorage value, ignoring privacy-mode failures. */
function readStorage(key) {
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

/** Write a localStorage value, ignoring storage failures. */
function writeStorage(key, value) {
    try {
        window.localStorage.setItem(key, value);
    } catch {
        // Persistence is optional.
    }
}

/** Show a persistent validation or load error next to the search controls. */
function showAlert(message) {
    if (!searchAlert) {
        return;
    }
    searchAlert.textContent = message;
    searchAlert.show();
}

/** Clear the persistent alert and its message. */
function clearAlert() {
    if (!searchAlert) {
        return;
    }
    searchAlert.hide();
    searchAlert.textContent = '';
}

/** Show a transient success confirmation. */
function showToast(message) {
    if (!toast) {
        return;
    }
    toast.textContent = message;
    toast.show();
}

/** Show a transient status line and clear the result area. */
function showStatus(message) {
    if (!status) {
        return;
    }
    status.textContent = message;
    status.hidden = false;
    if (summary) {
        summary.hidden = true;
        summary.replaceChildren();
    }
    if (resultControls) {
        resultControls.hidden = true;
    }
    if (grid) {
        grid.replaceChildren();
    }
    renderedCards = [];
}

/** Hide the transient status line. */
function clearStatus() {
    if (status) {
        status.hidden = true;
    }
}

/** Resolve the stored theme or the system preference. */
function getInitialTheme() {
    const stored = readStorage(THEME_KEY);
    if (stored === 'dark' || stored === 'light') {
        return stored;
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Apply a theme and update the toggle's accessible name. */
function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (!themeButton) {
        return;
    }

    const next = theme === 'dark' ? 'light' : 'dark';
    const label = `Switch to ${next} theme`;
    themeButton.textContent = theme === 'dark' ? '☀' : '☾';
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
}

/** Toggle between light and dark themes and persist the choice. */
function toggleTheme() {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    writeStorage(THEME_KEY, theme);
}

/** Prefill and later auto-run ?ref= when present, otherwise the last search. */
function getInitialRef() {
    const params = new URLSearchParams(window.location.search);
    return params.get('ref') || readStorage(LAST_REF_KEY) || '';
}

/** Create the single result summary line. */
function renderSummary(result) {
    if (!summary) {
        return;
    }

    const reference = document.createElement('strong');
    reference.textContent = result.display;
    const verseWord = result.matchCount === 1 ? 'verse' : 'verses';
    const detail = result.partial ? ' (partial range: showing available verses)' : '';
    summary.replaceChildren(
        reference,
        document.createTextNode(` — ${result.matchCount} ${verseWord} found${detail}.`),
    );
    summary.hidden = false;
}

/** Build one focusable result card, empty when no verses matched. */
function createCard(book) {
    const card = document.createElement('app-card');
    const noun = book.verses.length === 1 ? 'verse' : 'verses';
    card.setAttribute('aria-label', `${book.name}: ${book.verses.length} ${noun}`);

    if (book.verses.length === 0) {
        card.dataset.empty = 'manual';
        card.setAttribute('empty', '');
    }

    const title = document.createElement('b');
    title.textContent = book.name;
    card.append(title);

    for (const verse of book.verses) {
        const number = document.createElement('sup');
        number.textContent = String(verse.number);
        card.append(number, document.createTextNode(` ${verse.text} `));
    }

    return { element: card, empty: book.verses.length === 0, name: book.name };
}

/** Apply or clear the hide-empty filter and its hidden-book details. */
function applyHideEmpty() {
    const hidden = hideEmpty?.checked ?? false;
    const hiddenNames = [];

    for (const card of renderedCards) {
        card.element.hidden = hidden && card.empty;
        if (card.empty && hidden) {
            hiddenNames.push(card.name);
        }
    }

    if (!hiddenDetails) {
        return;
    }

    hiddenDetails.hidden = !hidden || hiddenNames.length === 0;
    if (hiddenDetails.hidden) {
        return;
    }

    const count = hiddenNames.length;
    const noun = count === 1 ? 'result' : 'results';
    const label = hiddenDetails.querySelector('summary');
    const names = hiddenDetails.querySelector('span');
    if (label) {
        label.textContent = `${count} empty ${noun} hidden`;
    }
    if (names) {
        names.textContent = hiddenNames.join(', ');
    }
}

/** Render a worker result payload, including the global zero-match case. */
function renderResult(result) {
    clearAlert();
    clearStatus();

    if (result.matchCount === 0) {
        if (summary) {
            summary.textContent = `No matches found for ${result.display}.`;
            summary.hidden = false;
        }
        if (grid) {
            grid.replaceChildren();
        }
        if (resultControls) {
            resultControls.hidden = true;
        }
        renderedCards = [];
        return;
    }

    renderSummary(result);

    if (!grid) {
        return;
    }

    renderedCards = result.books.map(createCard);
    grid.replaceChildren(...renderedCards.map((card) => card.element));

    if (!resultControls) {
        return;
    }

    resultControls.hidden = result.books.length === 0;
    if (hideEmpty) {
        hideEmpty.checked = false;
    }
    applyHideEmpty();
}

/** Parse and submit a reference to the worker, guarding against invalid input. */
function submitReference(raw) {
    const parsed = parseReference(raw);
    if (!parsed.ok) {
        clearStatus();
        showAlert(parsed.error);
        return false;
    }

    if (!workerReady) {
        showAlert('Bible data is still loading. Please wait.');
        return false;
    }

    clearAlert();
    showStatus('Searching…');
    latestRequestId += 1;
    worker.postMessage({
        type: 'search',
        query: parsed.query,
        requestId: latestRequestId,
    });
    return true;
}

/** Handle startup and search messages from the worker. */
function handleWorkerMessage(event) {
    const data = event.data;
    if (!data) {
        return;
    }

    if (data.type === 'ready') {
        workerReady = true;
        if (searchButton) {
            searchButton.disabled = false;
        }
        showStatus('Bible data ready. Enter a reference to search.');
        if (pendingAutoRef && !autoRunDone) {
            autoRunDone = true;
            submitReference(pendingAutoRef);
        }
        return;
    }

    if (data.requestId !== undefined && data.requestId !== latestRequestId) {
        return;
    }

    if (data.type === 'error') {
        showAlert(data.message ?? 'Something went wrong.');
        showStatus(data.message ?? 'Something went wrong.');
        return;
    }

    if (data.type === 'result') {
        currentRef = data.display;
        writeStorage(LAST_REF_KEY, currentRef);
        renderResult(data);
    }
}

/** Report unrecoverable worker failures without a transient toast. */
function handleWorkerError(event) {
    const message = event.message || 'Bible data failed to load.';
    showAlert(message);
    showStatus(message);
}

/** Search the input value on Enter or Search button. */
function handleSubmit(event) {
    event.preventDefault();
    submitReference(input?.value ?? '');
}

/** Share the current reference, updating ?ref= only on click. */
async function handleShare() {
    if (!currentRef) {
        showAlert('Search for a verse before sharing.');
        return;
    }

    const url = new URL(window.location.href);
    url.searchParams.set('ref', currentRef);
    const link = url.toString();
    window.history.replaceState(null, '', link);

    try {
        if (typeof navigator.share === 'function') {
            await navigator.share({ title: document.title, text: currentRef, url: link });
            showToast('Link shared.');
            return;
        }

        if (!navigator.clipboard?.writeText) {
            throw new Error('Clipboard is not available.');
        }
        await navigator.clipboard.writeText(link);
        showToast('Link copied to clipboard.');
    } catch (error) {
        if (error && error.name === 'AbortError') {
            return;
        }
        showAlert('Could not share the link. Copy it from the address bar.');
    }
}

/** Wire the form, controls, persistence, and worker once the page is ready. */
function bootstrap() {
    document.documentElement.dataset.appReady = 'true';
    applyTheme(getInitialTheme());

    pendingAutoRef = getInitialRef();
    if (input && pendingAutoRef) {
        input.value = pendingAutoRef;
    }
    if (searchButton) {
        searchButton.disabled = true;
    }

    form?.addEventListener('submit', handleSubmit);
    hideEmpty?.addEventListener('change', applyHideEmpty);
    themeButton?.addEventListener('click', toggleTheme);
    shareButton?.addEventListener('click', handleShare);
    input?.focus();

    worker.onmessage = handleWorkerMessage;
    worker.onerror = handleWorkerError;
}

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

bootstrap();
