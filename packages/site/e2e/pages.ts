import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { APP, CHROME, EXPLAINER, LAYOUTS, SKIP_LINK } from '../../design-kit/examples/pieces.js';
import { type Control, CONTROLS } from '../../design-kit/examples/states.js';
import { BEHAVIORS } from '../src/behavior.js';
import { OWN_PIECES } from '../src/own-palette.js';
import { readChangelog, releasePages } from '../src/releases.js';
import { BASE, RELEASES, ROUTES } from '../src/routes.js';

/*
 * The pages of the built site by the paths its specs open, and the release and the commit the site
 * is built from, each read as the build reads it. The pages that draw states or hold a disclosure
 * are listed here with how many cards, copies and blocks of code they hold, counted from the
 * modules they are drawn from.
 */

/** The version of the kit the site pins, as the release it installs gives it. */
export const PINNED = (
    JSON.parse(
        readFileSync(
            createRequire(import.meta.url).resolve('design-kit-release/package.json'),
            'utf8'
        )
    ) as { version: string }
).version;

/** The commit the site was built at, read as its build reads it. */
export const BUILT_AT =
    process.env['GITHUB_SHA'] ??
    execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

/** Each page, as the path a visitor asks for. */
export const PAGES = ROUTES.map(({ path }) => path);

/**
 * The pages of releases, from the kit's changelog, paged as the build pages them, and the ones after
 * the first, which are not routes.
 */
export const RELEASE_PAGES = releasePages(readChangelog(), PINNED, RELEASES);
export const LATER_RELEASES = RELEASE_PAGES.slice(1).map(({ path }) => path);

/** The names of the pages the site's navigation leads to, in its order. */
export const NAMED = ROUTES.flatMap(({ nav }) => (nav === null ? [] : [nav]));

/** The page that stacks the newer pieces together. */
export const TOGETHER = ROUTES.find(({ file }) => file === 'together/index.html')?.path ?? BASE;

/** The tokens page, the behavior page and the page drawn in a palette of its own. */
export const TOKENS = ROUTES.find(({ file }) => file === 'tokens/index.html')?.path ?? BASE;
export const BEHAVIOR = ROUTES.find(({ file }) => file === 'behavior/index.html')?.path ?? BASE;
export const OWN_PALETTE =
    ROUTES.find(({ file }) => file === 'own-palette/index.html')?.path ?? BASE;

/** Each page of states, by its address, and the sections it shows, in its order. */
export const STATE_PAGES: readonly {
    readonly path: string;
    readonly sections: readonly Control[];
}[] = [
    { path: '/controls/', sections: CONTROLS },
    { path: '/app-pieces/', sections: APP },
    { path: '/layouts/', sections: LAYOUTS },
    { path: '/page-chrome/', sections: [SKIP_LINK, ...CHROME] },
    { path: '/explainer-pieces/', sections: EXPLAINER },
];

/** How many states a list of sections holds. */
const statesIn = (sections: readonly Pick<Control, 'states'>[]) =>
    sections.reduce((sum, { states }) => sum + states.length, 0);

/**
 * Each page that draws its states in cards, with how many cards it holds and how many copies in the
 * other theme, counted from the module the page draws them from, so a page that loses one fails.
 * The skip link has its code on the page and no card, since the page's own is the live one, and a
 * state drawn alone has no copy in the other theme.
 */
export const WITH_CARDS = [...STATE_PAGES, { path: OWN_PALETTE, sections: [OWN_PIECES] }].map(
    ({ path, sections }) => {
        const carded = sections.filter((section) => section !== SKIP_LINK);
        return {
            path,
            cards: statesIn(carded),
            copies: statesIn(carded.filter((section) => !('alone' in section))),
        };
    }
);

/**
 * Each page with a disclosure to open, and how many of them hold a block of code: one for each
 * state or behavior, and none on the tokens page, whose disclosures hold a table and its tests.
 */
export const FOLDED = [
    ...STATE_PAGES.map(({ path, sections }) => ({ path, codes: statesIn(sections) })),
    { path: OWN_PALETTE, codes: statesIn([OWN_PIECES]) },
    { path: BEHAVIOR, codes: BEHAVIORS.length },
    { path: TOKENS, codes: 0 },
];
