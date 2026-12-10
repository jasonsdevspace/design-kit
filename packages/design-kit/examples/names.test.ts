// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { computeAccessibleName } from 'dom-accessibility-api';
import { describe, expect, it } from 'vitest';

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

/** A block drawn in jsdom, where many pages run their unit tests and no layout is run. */
const drawn = (markup: string) => {
    document.body.innerHTML = markup;
    return document;
};

describe("the reference's names in jsdom", () => {
    it("reads a removable chip's hidden words and its label apart, as Testing Library reads them", () => {
        const page = drawn(blockOf('removableChips'));
        const names = [...page.querySelectorAll('button.dk-pill')].map((chip) =>
            computeAccessibleName(chip)
        );
        expect(names).toEqual(['Remove brand Acme', 'Remove price Under $50']);
    });
});
