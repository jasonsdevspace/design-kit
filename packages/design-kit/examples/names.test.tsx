// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { computeAccessibleDescription, computeAccessibleName } from 'dom-accessibility-api';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Callout, ChoiceField, CopyButton, InputField, SliderField } from '../src/react.js';
import { rows } from './examples.js';

const REFERENCE = readFileSync(join(import.meta.dirname, '../REFERENCE.md'), 'utf8');

/** The block of HTML the reference prints under an example's marker, as a page copies it. */
const blockOf = (name: string): string => {
    const block = new RegExp(
        String.raw`<!-- example: ${name} -->\n\n\`\`\`html\n([\s\S]*?)\n\`\`\``
    )
        .exec(REFERENCE)
        ?.at(1);
    if (block === undefined) throw new Error(`the reference prints no block for ${name}`);
    return block;
};

/** Markup drawn in jsdom, where many pages run their unit tests and no layout is run. */
const drawn = (markup: string) => {
    document.body.innerHTML = markup;
    return document.body;
};

/** One element of what is drawn, found by a selector. */
const one = (body: HTMLElement, selector: string): Element => {
    const found = body.querySelector(selector);
    if (found === null) throw new Error(`nothing matches ${selector}`);
    return found;
};

/**
 * The words an element is read by, through a label that points at it, as a screen reader reads a
 * callout's title, which names nothing of its own.
 */
const heard = (element: Element): string => {
    element.id ||= 'heard';
    const label = document.body.appendChild(document.createElement('div'));
    label.setAttribute('role', 'region');
    label.setAttribute('aria-labelledby', element.id);
    return computeAccessibleName(label);
};

describe('names and descriptions in jsdom, as Testing Library reads them', () => {
    it("reads a removable chip's hidden words and its label apart, from the reference", () => {
        const chips = drawn(blockOf('removableChips')).querySelectorAll('button.dk-pill');
        expect([...chips].map((chip) => computeAccessibleName(chip))).toEqual([
            'Remove brand Acme',
            'Remove price Under $50',
        ]);
    });

    it("describes a field by its error, the hidden word apart from the error's words", () => {
        const body = drawn(
            renderToStaticMarkup(<InputField id="email" label="Email" error="Enter an email" />)
        );
        expect(computeAccessibleDescription(one(body, 'input'))).toBe('Error: Enter an email');
    });

    it('names a slider by its label alone, so the name holds still as its words change', () => {
        const body = drawn(
            renderToStaticMarkup(
                <SliderField
                    label="Picture quality"
                    hint="A lower quality keeps the picture moving on a slow network."
                    id="quality"
                    min={1}
                    max={4}
                    value={3}
                    words="High"
                    readOnly
                />
            )
        );
        const slider = one(body, '#quality');
        expect(computeAccessibleName(slider)).toBe('Picture quality');
        expect(computeAccessibleDescription(slider)).toBe(
            'A lower quality keeps the picture moving on a slow network.'
        );
        expect(slider.getAttribute('aria-valuetext')).toBe('High');
        expect(one(body, '.dk-slider-words').textContent).toBe('High');
        // The words are a live region of their own unless turned off, which would read each step
        // twice beside the value text.
        expect(one(body, '.dk-slider-words').getAttribute('aria-live')).toBe('off');
    });

    it('never marks a slider required to a screen reader, which ARIA gives a slider no way to be', () => {
        // A page without types can still pass a required mark, which the field drops.
        const required = { mark: 'required' } as unknown as { readonly mark: 'optional' };
        for (const mark of [undefined, 'optional', 'required'] as const) {
            const body = drawn(
                renderToStaticMarkup(
                    <SliderField
                        label="Volume"
                        id="volume"
                        words="Half"
                        {...(mark === 'required' ? required : { mark })}
                        readOnly
                    />
                )
            );
            expect(one(body, '#volume').hasAttribute('aria-required'), String(mark)).toBe(false);
        }
    });

    it('names a row link by its title, detail and figure, each apart from the hidden words', () => {
        const body = drawn(renderToStaticMarkup(rows));
        expect(computeAccessibleName(one(body, 'a.dk-row'))).toBe(
            'Flip 7, Four players, won by Ana, 212 points'
        );
    });

    it('names a copy button by its word and what it copies', () => {
        const body = drawn(renderToStaticMarkup(<CopyButton name="install command" />));
        const button = one(body, 'button');
        button.removeAttribute('hidden');
        expect(computeAccessibleName(button)).toBe('Copy install command');
    });

    it("reads a callout's title after its tone's word", () => {
        const body = drawn(
            renderToStaticMarkup(
                <Callout tone="danger" title="Not loaded">
                    Check the file.
                </Callout>
            )
        );
        expect(heard(one(body, '.dk-callout-title'))).toBe('Error: Not loaded');
    });

    it('names a choice by its word and its gloss', () => {
        const body = drawn(
            renderToStaticMarkup(
                <ChoiceField
                    id="rule"
                    name="rule"
                    label="Rule"
                    type="checkbox"
                    choices={[{ value: 'brand', label: 'Brand', hint: 'the maker' }]}
                />
            )
        );
        expect(computeAccessibleName(one(body, 'input'))).toBe('Brand the maker');
    });
});
