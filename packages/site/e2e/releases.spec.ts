import { expect, test } from '@playwright/test';
import { pageWindow } from 'design-kit-release/controls';

import { expectNoFindings } from '../../design-kit/e2e/audit.js';
import { sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { BASE, PRIVACY, RELEASES, SOURCE } from '../src/routes.js';
import { PINNED, RELEASE_PAGES } from './pages.js';

/*
 * The pages of releases, from the pinned version down: the versions on each, the row of page
 * numbers by keyboard and with no script, and the head of each page.
 */

test.describe('the pages of releases', () => {
    /** A page's sentence as it reads, its code spans' backticks dropped. */
    const read = (sentence: string) => sentence.replaceAll('`', '');

    test('are paged from the pinned version down, more than one page of them', () => {
        expect(RELEASE_PAGES[0]?.releases[0]?.version).toBe(PINNED);
        expect(RELEASE_PAGES.length).toBeGreaterThan(1);
    });

    for (const release of RELEASE_PAGES) {
        test(`${release.path} lists its versions, each with its sentence and its notes, and a row of page numbers`, async ({
            page,
        }) => {
            await page.goto(release.path);
            await expect(page).toHaveTitle(release.title);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(release.heading);
            expect(release.heading).toBe(
                `Releases, page ${String(release.number)} of ${String(release.total)}`
            );
            const first = release.releases[0]?.version ?? '';
            const last = release.releases.at(-1)?.version ?? '';
            await expect(page.locator('main > .dk-lead')).toHaveText(
                `The first sentence of what changed in each version of design-kit, from its changelog, with a link to its full notes on GitHub. ${first === last ? `Version ${first}` : `Versions ${first} to ${last}`}, newest first.`
            );
            const sections = page.locator('main > section');
            await expect(sections).toHaveCount(release.releases.length);
            for (const [index, { version, tag, sentence }] of release.releases.entries()) {
                const section = sections.nth(index);
                await expect(section.getByRole('heading', { level: 2 })).toHaveText(version);
                await expect(section.getByRole('heading', { level: 2 })).toHaveId(tag);
                await expect(section.locator('> p').first()).toHaveText(read(sentence));
                await expect(
                    section.getByRole('link', {
                        name: `The notes for ${version} on GitHub`,
                        exact: true,
                    })
                ).toHaveAttribute('href', `${SOURCE}/releases/tag/${tag}`);
            }
            // The row is the main's one navigation, after the last version.
            const navigations = page.getByRole('main').getByRole('navigation');
            await expect(navigations).toHaveCount(1);
            const row = page.getByRole('navigation', { name: 'Release pages', exact: true });
            await expect(page.locator('main > :last-child')).toHaveAttribute(
                'aria-label',
                'Release pages'
            );
            await expect(row).toHaveClass('dk-page-numbers');
            // The row shows the numbers the kit's window gives, and a gap with its words for each
            // run of pages it leaves out.
            const shown = pageWindow(release.number, release.total);
            const shownNumbers = shown.filter((each) => typeof each === 'number');
            const numbers = row.getByRole('link');
            await expect(numbers).toHaveCount(shownNumbers.length);
            for (const [index, number] of shownNumbers.entries()) {
                const link = numbers.nth(index);
                await expect(link).toHaveAccessibleName(`Page ${String(number)}`);
                await expect(link).toHaveText(String(number));
                await expect(link).toHaveAttribute('href', RELEASE_PAGES[number - 1]?.path ?? '');
                await expect(link).toHaveClass('dk-button');
                if (number === release.number)
                    await expect(link).toHaveAttribute('aria-current', 'page');
                else await expect(link).not.toHaveAttribute('aria-current');
            }
            await expect(row.locator('.dk-page-gap')).toHaveText(
                shown
                    .filter((each) => typeof each !== 'number')
                    .map(([from, to]) =>
                        from === to
                            ? `Page ${String(from)} skipped`
                            : `Pages ${String(from)} to ${String(to)} skipped`
                    )
            );
        });
    }

    test('lists every version once across the pages, in the order the changelog holds them', async ({
        page,
    }) => {
        const shown: string[] = [];
        for (const { path } of RELEASE_PAGES) {
            await page.goto(path);
            shown.push(...(await page.locator('main > section > h2').allTextContents()));
        }
        expect(shown).toEqual(
            RELEASE_PAGES.flatMap(({ releases }) => releases.map(({ version }) => version))
        );
        expect(new Set(shown).size).toBe(shown.length);
    });

    test('gives page 2 and the last page the head of the first but for their title and description', async ({
        request,
    }) => {
        /** A page's head as the server sends it, its title and description taken out. */
        const headOf = async (path: string) => {
            const html = await (await request.get(path)).text();
            const head = /<head>([\s\S]*)<\/head>/.exec(html)?.[1] ?? '';
            expect(head, path).toContain('Content-Security-Policy');
            return head
                .replace(/<title>[^<]*<\/title>/, '')
                .replace(/<meta name="description" content="[^"]*" \/>/, '');
        };
        const first = await headOf(RELEASES);
        for (const path of [RELEASE_PAGES[1]?.path, RELEASE_PAGES.at(-1)?.path]) {
            expect(await headOf(path ?? ''), path).toBe(first);
        }
    });

    test('follows a number to its page by the keyboard', async ({ page }) => {
        await page.goto(RELEASE_PAGES[1]?.path ?? '');
        await page.getByRole('link', { name: 'Page 3', exact: true }).focus();
        await page.keyboard.press('Enter');
        await expect(page).toHaveURL(RELEASE_PAGES[2]?.path ?? '');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            RELEASE_PAGES[2]?.heading ?? ''
        );
    });

    test.describe(() => {
        test.use({ javaScriptEnabled: false });

        test('leads from page to page with no script', async ({ page }) => {
            await page.goto(RELEASES);
            await page.getByRole('link', { name: 'Page 2', exact: true }).click();
            await expect(page).toHaveURL(RELEASE_PAGES[1]?.path ?? '');
            await expect(page.getByRole('link', { name: 'Page 2', exact: true })).toHaveAttribute(
                'aria-current',
                'page'
            );
            await page.getByRole('link', { name: 'Page 1', exact: true }).click();
            await expect(page).toHaveURL(RELEASES);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(
                RELEASE_PAGES[0]?.heading ?? ''
            );
        });
    });

    // Each theme and width is a test of its own, so each audit has its own time. The first page
    // is audited with every route.
    for (const colorScheme of ['light', 'dark'] as const) {
        for (const width of [390, 1280]) {
            test(`the last page has no audit findings, in the ${colorScheme} theme at ${String(width)} wide`, async ({
                page,
            }) => {
                await page.emulateMedia({ colorScheme });
                await page.setViewportSize({ width, height: 900 });
                await page.goto(RELEASE_PAGES.at(-1)?.path ?? '');
                await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
                await expectNoFindings(page);
            });
        }
    }

    test('wraps the row inside the column, a section’s step under the last version, at 320 wide and twice the text size', async ({
        page,
    }) => {
        await textSize(page, 2);
        await page.setViewportSize({ width: 320, height: 900 });
        for (const { path } of RELEASE_PAGES) {
            await page.goto(path);
            expect(await sideways(page), path).toBe(0);
            const drawn = await page.evaluate(() => {
                const main = document.querySelector('main');
                const row = document.querySelector('main > nav[aria-label="Release pages"]');
                const section = row?.previousElementSibling;
                if (!main || !row || section?.localName !== 'section') throw new Error('no row');
                const probe = main.appendChild(document.createElement('div'));
                probe.style.height = 'var(--dk-space-7)';
                const step = probe.getBoundingClientRect().height;
                probe.remove();
                const column = main.getBoundingClientRect();
                const style = getComputedStyle(main);
                const box = row.getBoundingClientRect();
                const lines = new Set(
                    [...row.querySelectorAll('a')].map((link) =>
                        Math.round(link.getBoundingClientRect().top)
                    )
                );
                return {
                    step,
                    gap: box.top - section.getBoundingClientRect().bottom,
                    left: box.left - (column.left + Number.parseFloat(style.paddingLeft)),
                    right: column.right - Number.parseFloat(style.paddingRight) - box.right,
                    overflow: row.scrollWidth - row.clientWidth,
                    lines: lines.size,
                };
            });
            expect(drawn.step, path).toBeGreaterThan(0);
            expect(drawn.gap, path).toBeCloseTo(drawn.step, 0);
            expect(drawn.left, path).toBeGreaterThanOrEqual(-0.5);
            expect(drawn.right, path).toBeGreaterThanOrEqual(-0.5);
            expect(drawn.overflow, path).toBe(0);
            expect(drawn.lines, path).toBeLessThanOrEqual(3);
        }
    });

    test('is led to by Releases in the footer, marked as the page on the first page alone', async ({
        page,
    }) => {
        for (const path of [RELEASES, RELEASE_PAGES[1]?.path ?? '', PRIVACY, BASE]) {
            await page.goto(path);
            const links = page.locator('body > .dk-footer > p').first().getByRole('link');
            await expect(links.nth(-2), path).toHaveText('Package on npm');
            const releases = links.last();
            await expect(releases, path).toHaveText('Releases');
            await expect(releases, path).toHaveAttribute('href', RELEASES);
            if (path === RELEASES)
                await expect(releases, path).toHaveAttribute('aria-current', 'page');
            else await expect(releases, path).not.toHaveAttribute('aria-current');
        }
    });
});
