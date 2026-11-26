/** Static inline alert for validation and other important messages. */
export class AppAlert extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = `
            <style>
                :host {
                    display: block;
                    margin-block: 0.5rem;
                }

                :host([hidden]) {
                    display: none;
                }

                [part='container'] {
                    display: flex;
                    align-items: flex-start;
                    gap: 0.6rem;
                    padding: 0.75rem 1rem;
                    border: 1px solid var(--app-alert-color, #b3261e);
                    border-inline-start-width: 0.35rem;
                    border-radius: var(--pico-border-radius, 0.25rem);
                    background: #fbe9e7;
                    background: color-mix(
                        in srgb,
                        var(--app-alert-color, #b3261e) 25%,
                        transparent
                    );
                    color: var(--pico-color, inherit);
                }

                [part='message'] {
                    flex: 1;
                }

                .icon {
                    font-weight: 700;
                }
            </style>
            <div part="container">
                <span class="icon" aria-hidden="true">!</span>
                <span part="message"><slot></slot></span>
            </div>
        `;
    }

    connectedCallback() {
        if (!this.hasAttribute('role')) {
            this.setAttribute('role', 'alert');
        }
        if (!this.hasAttribute('hidden')) {
            this.hidden = true;
        }
    }

    /** Reveal the alert without changing its slotted content. */
    show() {
        this.hidden = false;
    }

    /** Hide the alert without changing its slotted content. */
    hide() {
        this.hidden = true;
    }
}

if (!customElements.get('app-alert')) {
    customElements.define('app-alert', AppAlert);
}
