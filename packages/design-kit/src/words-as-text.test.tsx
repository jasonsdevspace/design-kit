// @vitest-environment jsdom
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { attachForm, attachStatus, attachToast } from './controls.js';
import { InputField, StatusLine, StatusProvider, Toast, useStatus } from './react.js';

/*
 * Words a page hands a piece may hold a visitor's own, a name they typed for one, so markup in them
 * is shown as it was typed and makes no element, whether a function draws them or a component does.
 * jsdom parses markup as a browser does, which is all this asks of it.
 */

/** Words that draw an element where they are read as markup, with an "@", which an error splits. */
const TYPED = '<b>ada@example.com</b> &amp; <img src="x" alt="">';

/** Past the moment a status line waits before it puts words in. */
const SOON = 1000;

const part = (selector: string): HTMLElement => {
    const found = document.querySelector<HTMLElement>(selector);
    if (!found) throw new Error(`the page should hold ${selector}`);
    return found;
};

const draw = (markup: string) => {
    document.body.innerHTML = markup;
};

/** Takes the mounted component off the page. */
let leave: (() => void) | undefined;

/** Draws a component as a page does, until the test ends. */
const mount = (page: ReactNode) => {
    const holder = document.createElement('div');
    document.body.append(holder);
    const root = createRoot(holder);
    act(() => {
        root.render(page);
    });
    leave = () => {
        act(() => {
            root.unmount();
        });
    };
};

const Says = () => {
    const say = useStatus();
    return (
        <button
            type="button"
            onClick={() => {
                say(TYPED);
            }}
        >
            Save
        </button>
    );
};

/** A form whose one field is refused with the typed words, with what the page drew beside it. */
const refuse = (drawn = '') => {
    draw(`<form>${drawn}<input id="email" required><button>Save</button></form>`);
    attachForm(part('form'), {
        say: () => undefined,
        errorWords: { valueMissing: TYPED },
    });
    part('button').click();
};

beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});

afterEach(() => {
    leave?.();
    leave = undefined;
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.useRealTimers();
});

const inError = { '.dk-field-error': `Error: ${TYPED}` };

describe('markup in the words a page gives', () => {
    it.each<[string, () => void, Readonly<Record<string, string>>]>([
        [
            "a toast's words and its action, by attachToast in the Toast component",
            () => {
                mount(<Toast />);
                attachToast(part('.dk-toast'))(TYPED, {
                    label: TYPED,
                    onAction: () => undefined,
                });
            },
            {
                '.dk-toast-message': TYPED,
                '.dk-toast-action': TYPED,
                '.dk-toast-status': `${TYPED} ${TYPED} is available.`,
            },
        ],
        [
            'a status line, by attachStatus',
            () => {
                draw(renderToStaticMarkup(<StatusLine />));
                attachStatus(part('[role="log"]'))(TYPED);
            },
            { '[role="log"]': TYPED },
        ],
        [
            'a status line, by StatusProvider and useStatus',
            () => {
                mount(
                    <StatusProvider>
                        <Says />
                    </StatusProvider>
                );
                part('button').click();
            },
            { '[role="log"]': TYPED },
        ],
        [
            "a field's error attachForm draws",
            () => {
                refuse();
            },
            inError,
        ],
        [
            "a field's error the page drew and attachForm fills",
            () => {
                refuse('<p class="dk-field-error" id="email-error" hidden></p>');
            },
            inError,
        ],
        [
            "a field's error, in the InputField component",
            () => {
                mount(<InputField label="Email" error={TYPED} />);
            },
            inError,
        ],
    ])('is shown as text in %s', (_where, show, shown) => {
        show();
        vi.advanceTimersByTime(SOON);
        for (const [selector, words] of Object.entries(shown)) {
            expect(part(selector).textContent, selector).toBe(words);
        }
        expect(document.querySelector('b, img')).toBeNull();
    });
});
