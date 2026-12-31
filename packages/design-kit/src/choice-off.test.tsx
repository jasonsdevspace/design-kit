// @vitest-environment jsdom
import { act, type ReactNode, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CheckboxField, ChoiceField } from './react.js';

/*
 * A choice and a checkbox field marked off, pressed in jsdom, where React's own handlers run: the
 * box kept as it was, controlled or not, no onChange while it is off and one for the next press
 * once it is on, and which listeners hear the press. Space, an arrow onto a radio and what a
 * screen reader is told are held in each engine by e2e/choice-off.spec.tsx.
 */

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

const draw = (node: ReactNode) => {
    root ??= createRoot(document.body.appendChild(document.createElement('div')));
    const drawn = root;
    act(() => {
        drawn.render(node);
    });
};

const control = (value: string) =>
    document.querySelector<HTMLInputElement>(`input[value="${value}"]`) ?? expect.unreachable();

const press = (element: Element | null | undefined) => {
    act(() => {
        (element as HTMLElement | null)?.click();
    });
};

/** A click on the box, then on its words. */
const pressBoth = (box: HTMLInputElement) => {
    press(box);
    press(box.closest('label'));
};

/** Bolt beside Acme, as a checkbox or a radio, controlled or not, with Bolt off where asked. */
const Brands = ({
    type,
    controlled,
    off,
    heard,
}: {
    readonly type: 'checkbox' | 'radio';
    readonly controlled: boolean;
    readonly off: boolean;
    readonly heard: (value: string) => void;
}) => {
    const [on, setOn] = useState<Record<string, boolean>>({ acme: true, bolt: false });
    return (
        <ChoiceField
            label="Brand"
            name="brand"
            type={type}
            choices={['acme', 'bolt'].map((value) => ({
                value,
                label: value,
                ...(controlled
                    ? { checked: on[value] ?? false }
                    : { defaultChecked: value === 'acme' }),
                off: value === 'bolt' && off,
                onChange: (event) => {
                    heard(value);
                    const { checked } = event.currentTarget;
                    setOn((was) =>
                        type === 'radio'
                            ? { acme: value === 'acme', bolt: value === 'bolt' }
                            : { ...was, [value]: checked }
                    );
                },
            }))}
        />
    );
};

describe.each([
    ['checkbox', true],
    ['checkbox', false],
    ['radio', true],
    ['radio', false],
] as const)('an off %s choice, controlled %s', (type, controlled) => {
    it('is marked off and not disabled, keeps its box and the others as they were, and runs no onChange until it is on', () => {
        const heard = vi.fn();
        draw(<Brands type={type} controlled={controlled} off heard={heard} />);
        const bolt = control('bolt');
        expect([bolt.getAttribute('aria-disabled'), bolt.disabled]).toEqual(['true', false]);
        pressBoth(bolt);
        expect([control('acme').checked, bolt.checked, heard.mock.calls]).toEqual([
            true,
            false,
            [],
        ]);
        draw(<Brands type={type} controlled={controlled} off={false} heard={heard} />);
        expect(bolt.hasAttribute('aria-disabled')).toBe(false);
        press(bolt);
        expect([bolt.checked, heard.mock.calls]).toEqual([true, [['bolt']]]);
    });
});

describe('an off checkbox field', () => {
    it.each([true, false])(
        'is marked off and not disabled, keeps its box, and runs no onChange until it is on, controlled %s',
        (controlled) => {
            const heard = vi.fn();
            const Setting = ({ off }: { readonly off: boolean }) => {
                const [on, setOn] = useState(false);
                return (
                    <CheckboxField
                        label="Let a player skip a round"
                        off={off}
                        {...(controlled ? { checked: on } : { defaultChecked: false })}
                        onChange={(event) => {
                            heard();
                            setOn(event.currentTarget.checked);
                        }}
                    />
                );
            };
            draw(<Setting off />);
            const box = document.querySelector('input') ?? expect.unreachable();
            expect([box.getAttribute('aria-disabled'), box.disabled]).toEqual(['true', false]);
            pressBoth(box);
            expect([box.checked, heard.mock.calls.length]).toEqual([false, 0]);
            draw(<Setting off={false} />);
            press(box);
            expect([box.checked, heard.mock.calls.length]).toEqual([true, 1]);
        }
    );
});

describe('a press on a choice', () => {
    /**
     * What hears a press on Bolt's box or its words, off or on, inside a form with handlers of its
     * own, each named with the element the click was sent to.
     */
    const hearing = (off: boolean, on: 'the box' | 'its words') => {
        const heard: string[] = [];
        const hear =
            (what: string) =>
            ({ target }: { readonly target: EventTarget | null }) =>
                heard.push(`${what} on ${target instanceof Element ? target.localName : 'none'}`);
        const capturing = hear('document capturing');
        const bubbling = hear('document');
        document.addEventListener('click', capturing, true);
        document.addEventListener('click', bubbling);
        draw(
            <form
                onClickCapture={hear('form onClickCapture')}
                onClick={hear('form onClick')}
                onChange={hear('form onChange')}
            >
                <ChoiceField
                    label="Brand"
                    name="brand"
                    type="checkbox"
                    onChange={hear('set onChange')}
                    choices={[
                        {
                            value: 'bolt',
                            label: 'Bolt',
                            off,
                            onClickCapture: hear('own onClickCapture'),
                            onMouseDown: hear('own onMouseDown'),
                        },
                    ]}
                />
            </form>
        );
        const bolt = control('bolt');
        act(() => {
            bolt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        });
        press(on === 'the box' ? bolt : bolt.closest('label')?.querySelector('.dk-choice-words'));
        document.removeEventListener('click', capturing, true);
        document.removeEventListener('click', bubbling);
        return heard;
    };

    it('reaches only its own pointer handlers and what captures around it, while the choice is off', () => {
        expect(hearing(true, 'the box')).toEqual([
            'own onMouseDown on input',
            'document capturing on input',
            'form onClickCapture on input',
        ]);
    });

    it('sends the label a click of its own for a press on its words, which bubbles, while the choice is off', () => {
        expect(hearing(true, 'its words')).toEqual([
            'own onMouseDown on input',
            'document capturing on span',
            'form onClickCapture on span',
            'form onClick on span',
            'document on span',
            'document capturing on input',
            'form onClickCapture on input',
        ]);
    });

    it('reaches every listener while the choice is on', () => {
        expect(hearing(false, 'the box')).toEqual([
            'own onMouseDown on input',
            'document capturing on input',
            'form onClickCapture on input',
            'own onClickCapture on input',
            'form onClick on input',
            'set onChange on input',
            'form onChange on input',
            'document on input',
        ]);
    });
});
