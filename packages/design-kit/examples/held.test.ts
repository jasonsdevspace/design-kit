import { existsSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { HELD } from './held.js';

describe('the files each group lists', () => {
    it('names files of the package, so no link on the site leads nowhere', () => {
        for (const [group, files] of Object.entries(HELD)) {
            for (const file of files) {
                expect(
                    existsSync(new URL(`../${file}`, import.meta.url)),
                    `${group}: ${file}`
                ).toBe(true);
            }
        }
    });

    it('lists each file once in a group, and at least one', () => {
        for (const [group, files] of Object.entries(HELD)) {
            expect(files.length, group).toBeGreaterThan(0);
            expect(new Set(files).size, group).toBe(files.length);
        }
    });
});
