// @vitest-environment jsdom
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FieldFailure } from './form.js';
import { useFormRefusal } from './react.js';

/*
 * What `useFormRefusal` calls with a submit's failures, by either name a page gives it, in jsdom.
 * How it refuses, its focus and its words, is held in a browser by e2e/form.spec.tsx.
 */

type Options = Parameters<typeof useFormRefusal>[0];

let root: Root | undefined;

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});

afterEach(() => {
    act(() => {
        root?.unmount();
    });
    root = undefined;
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
});

const Join = ({ options }: { readonly options: Options }) => {
    const [form] = useFormRefusal<HTMLFormElement>(options);
    return (
        <form ref={form}>
            <input id="name" aria-label="Name" required />
            <button type="submit">Join</button>
        </form>
    );
};

/** Draws the form with the options given. */
const draw = (options: Options) => {
    root ??= createRoot(document.body.appendChild(document.createElement('div')));
    const drawn = root;
    act(() => {
        drawn.render(<Join options={options} />);
    });
};

const say = () => undefined;

describe('the names a form in React hands its failures by', () => {
    for (const { given, called } of [
        { given: ['invalid'], called: 'invalid' },
        { given: ['onInvalid'], called: 'onInvalid' },
        { given: ['invalid', 'onInvalid'], called: 'onInvalid' },
    ] as const)
        it(`calls ${called}, given ${given.join(' and ')}`, () => {
            const calls: string[] = [];
            const hears = (name: string) => (failures: readonly FieldFailure[]) => {
                calls.push(name, ...failures.map(({ control }) => control.id));
            };
            const callbacks = Object.fromEntries(given.map((name) => [name, hears(name)]));
            draw({ say, ...callbacks } as unknown as Options);
            act(() => {
                document.querySelector('button')?.click();
            });
            expect(calls).toEqual([called, 'name']);
        });

    for (const name of ['invalid', 'onInvalid'] as const)
        it(`calls ${name} written as a method on the options it is given in`, () => {
            const heard: unknown[] = [];
            const options = {
                say,
                [name]() {
                    heard.push(this);
                },
            };
            draw(options as unknown as Options);
            act(() => {
                document.querySelector('button')?.click();
            });
            expect(heard).toEqual([options]);
        });

    it('draws the form with neither, and says what is missing at a submit that fails', () => {
        const errors: string[] = [];
        const hears = (event: ErrorEvent) => {
            event.preventDefault();
            errors.push(event.message);
        };
        window.addEventListener('error', hears);
        draw({ say } as unknown as Options);
        expect(document.querySelector('form')).not.toBeNull();
        expect(errors).toEqual([]);
        document.querySelector('button')?.click();
        window.removeEventListener('error', hears);
        expect(errors.join()).toContain('useFormRefusal needs an onInvalid');
    });
});

/** A form whose one required field stands outside it, in error once the page says so. */
const Outside = ({ said }: { readonly said: string[] }) => {
    const [wrong, setWrong] = useState(false);
    const [form] = useFormRefusal<HTMLFormElement>({
        say: (message) => {
            said.push(typeof message === 'function' ? (message() ?? '') : message);
        },
        onInvalid: () => {
            setWrong(true);
        },
    });
    return (
        <>
            <form ref={form} id="join">
                <button type="submit">Join</button>
            </form>
            <input
                id="name"
                aria-label="Name"
                form="join"
                required
                {...(wrong && { 'aria-invalid': true })}
            />
        </>
    );
};

it('marks, focuses and counts a field tied to a form in React from outside', async () => {
    const said: string[] = [];
    const drawn = createRoot(document.body.appendChild(document.createElement('div')));
    root = drawn;
    act(() => {
        drawn.render(<Outside said={said} />);
    });
    const name = document.querySelector('#name');
    const before = name?.getAttribute('aria-invalid');
    await act(async () => {
        document.querySelector('button')?.click();
        await new Promise((done) => setTimeout(done, 100));
    });
    expect(document.activeElement).toBe(name);
    expect(said).toEqual(['Name: 1 field needs attention.']);
    expect(before).toBe('false');
});
