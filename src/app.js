import './components/index.js';
import { parseReference } from './search.js';

const form = document.querySelector('#search-form');
const input = document.querySelector('#reference');
const searchButton = form?.querySelector('button[type="submit"]');
const searchAlert = document.querySelector('#search-alert');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
const resultControls = document.querySelector('#result-controls');
const hideEmpty = document.querySelector('#hide-empty');
const hiddenDetails = document.querySelector('#hidden-details');
const grid = document.querySelector('#grid');

let workerReady = false;
let latestRequestId = 0;
let renderedCards = [];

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
        renderResult(data);
    }
}

/** Report unrecoverable worker failures without a transient toast. */
function handleWorkerError(event) {
    const message = event.message || 'Bible data failed to load.';
    showAlert(message);
    showStatus(message);
}

/** Parse and submit the current input to the worker. */
function handleSubmit(event) {
    event.preventDefault();
    const raw = input?.value ?? '';
    const parsed = parseReference(raw);

    if (!parsed.ok) {
        clearStatus();
        showAlert(parsed.error);
        return;
    }

    if (!workerReady) {
        showAlert('Bible data is still loading. Please wait.');
        return;
    }

    clearAlert();
    showStatus('Searching…');
    latestRequestId += 1;
    worker.postMessage({
        type: 'search',
        query: parsed.query,
        requestId: latestRequestId,
    });
}

/** Wire the form, filter, and worker once the page is ready. */
function bootstrap() {
    document.documentElement.dataset.appReady = 'true';
    if (searchButton) {
        searchButton.disabled = true;
    }
    if (hideEmpty) {
        hideEmpty.addEventListener('change', applyHideEmpty);
    }
    form?.addEventListener('submit', handleSubmit);
    input?.focus();

    worker.onmessage = handleWorkerMessage;
    worker.onerror = handleWorkerError;
}

const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

bootstrap();
