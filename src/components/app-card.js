/** Focusable result card with a dashed empty state when no content is slotted. */
export class AppCard extends HTMLElement {
    #slot = null;

    constructor() {
        super();
        const root = this.attachShadow({ mode: 'open' });
        root.innerHTML = `
            <style>
                :host {
                    display: block;
                    border-radius: var(--pico-border-radius, 0.25rem);
                }

                :host([hidden]) {
                    display: none;
                }

                :host(:focus-visible) {
                    outline: 2px solid var(--pico-primary, #006bb8);
                    outline-offset: 2px;
                }

                [part='card'] {
                    height: 100%;
                    padding: 1rem;
                    border: 1px solid var(--pico-border-color, #ccc);
                    border-radius: inherit;
                    box-sizing: border-box;
                    background: var(
                        --pico-card-background-color,
                        var(--pico-background-color, #fff)
                    );
                    color: var(--pico-color, inherit);
                }

                [part='body'] {
                    line-height: 1.5;
                }

                [part='empty'] {
                    display: none;
                    padding: 1rem;
                    border: 1px dashed var(--pico-border-color, #ccc);
                    border-radius: inherit;
                    color: var(--pico-muted-color, #666);
                    text-align: center;
                }

                :host([empty]) [part='card'] {
                    border-style: dashed;
                }

                :host([empty]) [part='empty'] {
                    display: block;
                }

                ::slotted(b) {
                    display: block;
                    margin-block-end: 0.5rem;
                    font-size: 1.05rem;
                }

                ::slotted(sup) {
                    margin-inline-end: 0.15rem;
                    color: var(--pico-muted-color, #666);
                    font-size: 0.75em;
                }

                ::slotted(em) {
                    font-style: italic;
                }

                em {
                    font-style: italic;
                }
            </style>
            <div part="card">
                <div part="body"><slot></slot></div>
                <div part="empty"><em>No verse</em></div>
            </div>
        `;

        this.#slot = root.querySelector('slot');
        this.#slot.addEventListener('slotchange', () => this.#syncEmpty());
    }

    connectedCallback() {
        if (!this.hasAttribute('tabindex')) {
            this.tabIndex = 0;
        }
        queueMicrotask(() => this.#syncEmpty());
    }

    #syncEmpty() {
        if (!this.#slot || this.dataset.empty === 'manual') {
            return;
        }

        const hasContent = this.#slot.assignedNodes().some((node) => {
            return node.nodeType !== Node.TEXT_NODE || node.textContent.trim().length > 0;
        });
        this.toggleAttribute('empty', !hasContent);
    }
}

if (!customElements.get('app-card')) {
    customElements.define('app-card', AppCard);
}
