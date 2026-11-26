/** Transient, polite toast for success confirmations only. */
export class AppToast extends HTMLElement {
    #timer = null;

    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = `
            <style>
                :host {
                    position: fixed;
                    inset-inline: 1rem;
                    bottom: 1rem;
                    z-index: 1000;
                    display: block;
                    pointer-events: none;
                }

                :host([hidden]) {
                    display: none;
                }

                [part='container'] {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.6rem;
                    max-width: 30rem;
                    margin-inline: auto;
                    padding: 0.75rem 1rem;
                    border: 1px solid var(--app-toast-color, #2e7d32);
                    border-radius: var(--pico-border-radius, 0.25rem);
                    background: #e8f5e9;
                    background: color-mix(
                        in srgb,
                        var(--app-toast-color, #2e7d32) 25%,
                        transparent
                    );
                    box-shadow: var(--pico-box-shadow, 0 0.5rem 1rem rgb(0 0 0 / 20%));
                    color: var(--pico-color, inherit);
                    pointer-events: auto;
                }

                .icon {
                    font-weight: 700;
                }
            </style>
            <div part="container">
                <span class="icon" aria-hidden="true">✓</span>
                <span part="message"><slot></slot></span>
            </div>
        `;
    }

    connectedCallback() {
        if (!this.hasAttribute('role')) {
            this.setAttribute('role', 'status');
        }
        if (!this.hasAttribute('aria-live')) {
            this.setAttribute('aria-live', 'polite');
        }
        if (!this.hasAttribute('hidden')) {
            this.hidden = true;
        }
    }

    disconnectedCallback() {
        this.#clearTimer();
    }

    #clearTimer() {
        if (this.#timer !== null) {
            clearTimeout(this.#timer);
            this.#timer = null;
        }
    }

    /** Reveal the toast and restart the countdown from `timeout-seconds`. */
    show() {
        this.#clearTimer();
        this.hidden = false;

        const seconds = Number.parseFloat(this.getAttribute('timeout-seconds') ?? '5');
        const timeout = Number.isFinite(seconds) && seconds > 0 ? seconds : 5;
        this.#timer = setTimeout(() => this.hide(), timeout * 1000);
    }

    /** Hide the toast and cancel its pending timeout. */
    hide() {
        this.#clearTimer();
        this.hidden = true;
    }
}

if (!customElements.get('app-toast')) {
    customElements.define('app-toast', AppToast);
}
