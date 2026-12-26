// @vitest-environment jsdom
import { act } from 'react';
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

    it('throws as it is drawn with neither, since the failures would reach no one', () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        expect(() => {
            draw({ say } as unknown as Options);
        }).toThrow('useFormRefusal needs an onInvalid');
        error.mockRestore();
    });
});
