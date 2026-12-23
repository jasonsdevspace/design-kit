import { readFileSync } from 'node:fs';

import { ROUTES } from './routes.js';

/**
 * The pages that load `live-script.ts`, by the HTML file each is built from, read from the files
 * themselves, so the build, the budgets' tests and the browser tests never keep a list that a page
 * could be left off.
 */
export const livePages = (): readonly string[] =>
    ROUTES.map(({ file }) => file).filter((file) =>
        readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').includes('/src/live-script.ts')
    );
