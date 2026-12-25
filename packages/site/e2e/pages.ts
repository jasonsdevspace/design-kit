import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { readChangelog, releasePages } from '../src/releases.js';
import { BASE, RELEASES, ROUTES } from '../src/routes.js';

/*
 * The pages of the built site by the paths its specs open, and the release and the commit the site
 * is built from, each read as the build reads it.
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

/** The behavior page and the page drawn in a palette of its own. */
export const BEHAVIOR = ROUTES.find(({ file }) => file === 'behavior/index.html')?.path ?? BASE;
export const OWN_PALETTE =
    ROUTES.find(({ file }) => file === 'own-palette/index.html')?.path ?? BASE;
