import { expect, test } from '@playwright/test';

import { NAMED, TOGETHER } from './pages.js';
import { LINE, ownChoice, ownSwitch, STATUS } from './parts.js';

/*
 * The two copies of each state: each named by its theme, live or a picture, the note a tap on a
 * preview brings, the live toggle and panel, and the targets and pointer of what is pressed. The
 * copy button's width, the page's status line and the words a phone gets for copying are held here
 * too. What a copy button copies is in `state-code.spec.ts`.
 */

test.describe('how each state is shown', () => {
    test('fills the column with its two copies on a wide screen', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const gaps = await page.evaluate(() => {
            const main = document.querySelector('.dk-page');
            if (!main) return [];
            const style = getComputedStyle(main);
            const right = main.getBoundingClientRect().right - parseFloat(style.paddingRight);
            // Each card runs to the column's edge, and its last copy to the card's padding.
            return [...document.querySelectorAll('.site-state')].flatMap((state) => {
                const room = state.querySelector('.site-state-copies');
                const last = [...state.querySelectorAll('.site-copy')].at(-1);
                if (!room || !last) return [Infinity];
                const inner =
                    room.getBoundingClientRect().right -
                    parseFloat(getComputedStyle(room).paddingRight);
                return [
                    Math.round(right - state.getBoundingClientRect().right),
                    Math.round(inner - last.getBoundingClientRect().right),
                ];
            });
        });
        expect(gaps.length).toBeGreaterThan(0);
        expect(gaps.filter((gap) => Math.abs(gap) > 1)).toEqual([]);
    });

    test('names each copy by its theme, marks the live one, and calls a picture a picture', async ({
        page,
    }) => {
        for (const [scheme, theme, other] of [
            ['light', 'Light', 'Dark'],
            ['dark', 'Dark', 'Light'],
        ] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            // A live state's copies, and a pictured state's, which a page of live states holds
            // too where a live copy would act as the page loads.
            const live = [`${theme} Live`, `${other}, preview only`].join('|');
            const pictured = [`${theme}, a picture`, `${other}, a picture`].join('|');
            for (const [path, pictures] of [
                ['/controls/', 'some'],
                ['/layouts/', 'some'],
                ['/page-chrome/', 'all'],
            ] as const) {
                await page.goto(path);
                // The words a reader sees, which the page's theme decides.
                const shown = await page.evaluate(() =>
                    [...document.querySelectorAll('.site-state')].map((state) => ({
                        pictured: state.classList.contains('site-state-pictured'),
                        alone: state.classList.contains('site-state-alone'),
                        labels: [...state.querySelectorAll<HTMLElement>('.site-copy-label')]
                            .map((label) => label.innerText.replaceAll(/\s+/g, ' ').trim())
                            .join('|'),
                    }))
                );
                const at = `${path} in ${scheme}`;
                expect(
                    // A state drawn alone has its live copy only.
                    shown.filter(({ pictured: picture, alone, labels }) =>
                        picture ? labels !== pictured : labels !== (alone ? `${theme} Live` : live)
                    ),
                    at
                ).toEqual([]);
                const drawn = shown.filter(({ pictured: picture }) => picture).length;
                if (pictures === 'all') expect(drawn, at).toBe(shown.length);
                else {
                    expect(drawn, at).toBeGreaterThan(0);
                    expect(drawn, at).toBeLessThan(shown.length);
                }
            }
        }
    });

    test('frames a copy that cannot be tried with a dashed edge, and a live one with a solid edge', async ({
        page,
    }) => {
        for (const path of ['/controls/', '/layouts/', '/page-chrome/']) {
            await page.goto(path);
            const edges = await page.evaluate(() =>
                [...document.querySelectorAll('.site-copy')].map((copy) => ({
                    inert: copy.hasAttribute('inert'),
                    edge: getComputedStyle(copy).borderTopStyle,
                }))
            );
            expect(edges.length, path).toBeGreaterThan(0);
            expect(
                edges.filter(({ inert, edge }) => edge !== (inert ? 'dashed' : 'solid')),
                path
            ).toEqual([]);
        }
    });

    test('sets light on the left and dark on the right on a wide screen, and the live copy first on a phone', async ({
        page,
    }) => {
        for (const scheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme: scheme });
            for (const [width, phone] of [
                [1280, false],
                [390, true],
            ] as const) {
                await page.setViewportSize({ width, height: 900 });
                await page.goto('/controls/');
                const out = await page.evaluate(
                    ({ scheme, phone }) =>
                        // A state drawn alone has no other copy to stand beside.
                        [
                            ...document.querySelectorAll('.site-state:not(.site-state-alone)'),
                        ].flatMap((state) => {
                            const live = state.querySelector('.site-copy:not(.site-other)');
                            const other = state.querySelector('.site-other');
                            if (!live || !other) return ['a state without both copies'];
                            const [a, b] = [live, other].map((copy) =>
                                copy.getBoundingClientRect()
                            );
                            if (!a || !b) return ['a state whose copies have no box'];
                            const right = phone
                                ? a.bottom <= b.top
                                : scheme === 'light'
                                  ? a.right <= b.left
                                  : b.right <= a.left;
                            return right
                                ? []
                                : [state.querySelector('.site-state-name')?.textContent ?? ''];
                        }),
                    { scheme, phone }
                );
                expect(out, `${String(width)} in ${scheme}`).toEqual([]);
            }
        }
    });

    test('answers a tap on a preview with a note, and its button switches the theme', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const state = page.locator('.site-state').filter({ hasText: 'A field with an error' });
        const preview = state.locator('.site-other');
        const note = page.locator('.site-preview-note');
        await expect(note).toHaveCount(0);
        // A preview is inert, so a tap on it reaches what is under it, as a reader's would.
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await expect(note).toHaveText(
            'This is only a preview of the dark theme. Try the one marked Live, or switch to dark.'
        );
        await expect(page.locator(STATUS)).toHaveText(
            'This is only a preview of the dark theme. Try the light one.'
        );
        // Escape closes it, and so does a tap anywhere else.
        await page.keyboard.press('Escape');
        await expect(note).toHaveCount(0);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await page.getByRole('heading', { level: 1 }).click();
        await expect(note).toHaveCount(0);
        // Its button switches the page, as the page's own switch does.
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await note.getByRole('button', { name: 'switch to dark' }).click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(note).toHaveCount(0);
        await expect(page.locator(STATUS)).toHaveText('The theme is dark now.');
        // Focus goes to the live copy beside it, rather than back to the start of the page.
        await expect(state.locator('.site-copy:not(.site-other)')).toBeFocused();
    });

    test('leaves the preview note on the page when Escape closes an open panel', async ({
        page,
    }) => {
        await page.goto('/controls/');
        const opener = page
            .getByRole('group', { name: 'A button whose panel starts open', exact: true })
            .getByRole('button', { name: 'Filters' });
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const note = page.locator('.site-preview-note');
        // Firefox gives a page no press outside its screen.
        await preview.scrollIntoViewIfNeeded();
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(note).toHaveCount(1);
        await expect(opener).toHaveAttribute('aria-expanded', 'true');
        // Escape on the panel's own button is the panel's, so the note waits for the next one.
        await opener.press('Escape');
        await expect(opener).toHaveAttribute('aria-expanded', 'false');
        await expect(note).toHaveCount(1);
        await opener.press('Escape');
        await expect(note).toHaveCount(0);
    });

    test('holds the preview note for its full time though a copy was said on the line just before', async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.emulateMedia({ colorScheme: 'light' });
        // The clock stands still from the start, so time moves only by the test's own steps. It can
        // only be stopped at a time it has not yet passed, so it stops a second after it starts.
        const time = Date.now();
        await page.clock.install({ time });
        await page.clock.pauseAt(time + 1000);
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
        // The clipboard answers in its own time, so the clock is stepped a little at a time until
        // the copy's words are on the line, and the tap comes no more than a step after them.
        await expect
            .poll(async () => {
                await page.clock.runFor(50);
                return page.locator(STATUS).textContent();
            })
            .toBe('Copied.');
        // A tap on a preview while the copy's words are still on the line.
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await page.clock.runFor(150);
        const said = 'This is only a preview of the dark theme. Try the light one.';
        // On a log, put in beside the copy's words, which another part said, and on a line kept as a
        // status, in their place.
        if ((await page.locator(STATUS).getAttribute('role')) === 'log')
            await expect(page.locator(`${STATUS} > *`)).toHaveText(['Copied.', said]);
        else await expect(page.locator(STATUS)).toHaveText(said);
        // Past when the copy's words were due to leave, the note is still on the line.
        await page.clock.runFor(1900);
        await expect(page.locator(STATUS)).toHaveText(said);
        // And it leaves in its own time.
        await page.clock.runFor(300);
        await expect(page.locator(STATUS)).toHaveText('');
    });

    test('closes the note when the page changes theme some other way, so it never names the wrong one', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        const preview = page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other');
        const box = await preview.boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(1);
        // With System chosen, the system turning dark changes the page with no click to close it.
        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
    });

    test('takes a drag that only ends on a preview for no tap on it', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('/controls/');
        const state = page.locator('.site-state').filter({ hasText: 'A field with an error' });
        const [from, to] = await Promise.all([
            state.locator('.site-copy:not(.site-other)').boundingBox(),
            state.locator('.site-other').boundingBox(),
        ]);
        if (!from || !to) throw new Error('no copies');
        // From the gap between the two copies, which is the state's own, to the preview.
        await page.mouse.move((from.x + from.width + to.x) / 2, to.y + to.height / 2);
        await page.mouse.down();
        await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 4 });
        await page.mouse.up();
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
        // And a tap that starts there too opens it, so the drag is what was refused.
        await page.mouse.click(to.x + to.width / 2, to.y + to.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(1);
    });

    // Each page of states is a test of its own, so each has its own time.
    for (const path of [
        '/controls/',
        '/app-pieces/',
        '/layouts/',
        '/page-chrome/',
        '/explainer-pieces/',
    ]) {
        test(`answers a tap on a button or link in a picture with the note, on ${path}`, async ({
            page,
        }) => {
            await page.emulateMedia({ colorScheme: 'light' });
            const said = 'This is only a picture, so its buttons and links do nothing.';
            const note = page.locator('.site-preview-note');
            await page.goto(path);
            const pictures = page.locator('.site-state-pictured .site-copy');
            expect(await pictures.count(), path).toBeGreaterThan(0);
            // Each copy of each picture, in the page's theme and the other, the first of its
            // buttons and links drawn larger than the pixel an element out of sight keeps.
            let tapped = 0;
            for (const copy of await pictures.all()) {
                const pressables = copy.locator('a[href], button');
                const shown = await pressables.evaluateAll((all) =>
                    all.findIndex((element) => {
                        const box = element.getBoundingClientRect();
                        return box.width > 1 && box.height > 1;
                    })
                );
                if (shown === -1) continue;
                const target = pressables.nth(shown);
                await target.scrollIntoViewIfNeeded();
                const box = await target.boundingBox();
                if (!box) throw new Error(`${path}: a button with no box`);
                await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
                await expect(note, path).toHaveCount(1);
                await expect(note, path).toHaveText(said);
                await expect(page.locator(STATUS), path).toHaveText(said);
                // A tap on the picture's label, which is no button, closes it and brings none. A
                // picture can be taller than the screen, so the label is brought into view first.
                await copy.locator('.site-copy-label').scrollIntoViewIfNeeded();
                const label = await copy.locator('.site-copy-label').boundingBox();
                if (!label) throw new Error(`${path}: a picture with no label`);
                await page.mouse.click(label.x + 2, label.y + label.height / 2);
                await expect(note, path).toHaveCount(0);
                tapped += 1;
            }
            expect(tapped, path).toBeGreaterThan(0);
        });
    }

    test('brings no note for a tap where a link out of sight sits in a picture', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/page-chrome/');
        // A skip link at the top of a pictured strip, as a demo's page draws one, out of sight
        // in its pixel until the keyboard reaches it, which it never does in a picture.
        const copy = page.locator('.site-state-pictured .site-copy').first();
        await copy.evaluate((picture) => {
            const skip = document.createElement('a');
            skip.className = 'dk-skip';
            skip.href = '#main-content';
            skip.textContent = 'Skip to content';
            picture.querySelector('.dk-strip')?.prepend(skip);
        });
        const skip = copy.locator('.dk-skip');
        await expect(skip).toHaveCount(1);
        await copy.scrollIntoViewIfNeeded();
        const box = await skip.boundingBox();
        if (!box) throw new Error('no skip link');
        expect(box.width).toBeLessThanOrEqual(1);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        await expect(page.locator('.site-preview-note')).toHaveCount(0);
    });

    test("adds nothing to the keyboard's path for the previews until a tap brings the note", async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/controls/');
        /**
         * What the keyboard reaches in the main content outside the live copies.
         */
        const reached = () =>
            page.evaluate(() =>
                [
                    ...document.querySelectorAll<HTMLElement>(
                        'main :is(a[href], button, input, select, textarea, summary, [tabindex])'
                    ),
                ]
                    .filter(
                        (element) =>
                            element.tabIndex >= 0 &&
                            element.closest('[inert]') === null &&
                            element.closest('.site-copy') === null
                    )
                    .map(
                        (element) =>
                            ['dk-copy', 'dk-tab', 'dk-button-text', 'dk-code'].find((name) =>
                                element.classList.contains(name)
                            ) ?? element.tagName.toLowerCase()
                    )
            );
        const before = await reached();
        // Only the code's disclosures, tabs, frames and copy buttons, and the tests' links.
        expect(
            before.filter(
                (name) => !['summary', 'dk-tab', 'dk-code', 'dk-copy', 'a'].includes(name)
            )
        ).toEqual([]);
        const box = await page
            .locator('.site-state')
            .filter({ hasText: 'A field with an error' })
            .locator('.site-other')
            .boundingBox();
        if (!box) throw new Error('no preview');
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        const after = await reached();
        expect(after.filter((name) => name === 'dk-button-text')).toHaveLength(1);
        expect(after).toHaveLength(before.length + 1);
    });

    test('names the live copy of each state by the state, for a screen reader moving by control', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(
            page.getByRole('group', { name: 'An action', exact: true }).getByRole('button', {
                name: 'Filters',
            })
        ).toBeVisible();
    });

    test('flips a live toggle when it is pressed', async ({ page }) => {
        await page.goto('/controls/');
        const toggle = page
            .getByRole('group', { name: /^A toggle, starting on/ })
            .getByRole('button', { name: 'Members only' });
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-pressed', 'false');
        await toggle.press('Space');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    });

    test('opens and closes the panel a live button names', async ({ page }) => {
        await page.goto('/controls/');
        const group = page.getByRole('group', {
            name: 'A button whose panel starts open',
            exact: true,
        });
        const button = group.getByRole('button', { name: 'Filters' });
        const panel = group.locator(`#${(await button.getAttribute('aria-controls')) ?? 'none'}`);
        await expect(panel).toBeVisible();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(panel).toBeHidden();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(panel).toBeVisible();
    });

    test("stands each summary on a page of states at least the kit's target tall and wide, with the kit's padding and none of the site's own", async ({
        page,
    }) => {
        for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 900 });
            for (const path of ['/controls/', '/tokens/']) {
                await page.goto(path);
                const at = `${path} at ${String(width)}`;
                const summaries = await page
                    .locator(
                        ':is(.site-code, .site-held, .site-reading, .site-worked) > summary:visible'
                    )
                    .evaluateAll((all) =>
                        all.map((summary) => {
                            const probe = document.createElement('div');
                            probe.style.height = 'var(--dk-target)';
                            summary.append(probe);
                            const target = probe.getBoundingClientRect().height;
                            probe.remove();
                            const style = getComputedStyle(summary);
                            const { width, height } = summary.getBoundingClientRect();
                            return {
                                what: summary.textContent.trim().slice(0, 40),
                                lineHeight: style.lineHeight,
                                top: parseFloat(style.paddingTop),
                                bottom: parseFloat(style.paddingBottom),
                                width,
                                height,
                                target,
                            };
                        })
                    );
                expect(summaries.length, at).toBeGreaterThan(0);
                for (const { what, lineHeight, top, bottom, width, height, target } of summaries) {
                    const name = `${at}: ${what}`;
                    expect(target, name).toBeGreaterThan(0);
                    expect(height, name).toBeGreaterThanOrEqual(target - 0.5);
                    expect(width, name).toBeGreaterThanOrEqual(target - 0.5);
                    // The kit pads a summary above and below by what its line lacks of the
                    // target, so padding of the site's own shows as any other figure.
                    expect(
                        lineHeight,
                        `${name}: its line height is a length the kit's padding is worked out from`
                    ).toMatch(/^\d+(\.\d+)?px$/);
                    const kits = Math.max(0, (target - parseFloat(lineHeight)) / 2);
                    expect(top, `${name}: the padding above it is the kit's`).toBeCloseTo(kits, 1);
                    expect(bottom, `${name}: the padding below it is the kit's`).toBeCloseTo(
                        kits,
                        1
                    );
                }
            }
        }
    });

    test('gives each thing that is clicked a pointer, a chosen tab the arrow where the kit gives one, and a target the size the kit holds to', async ({
        page,
    }) => {
        for (const [width, least] of [
            [1280, 24],
            [390, 44],
        ] as const) {
            await page.setViewportSize({ width, height: 900 });
            for (const [path, selector, opened] of [
                [
                    '/controls/',
                    '.site-code > summary, .site-code [role="tab"], main .dk-theme-switch label, .dk-site-brand, .dk-site-header-tools > .dk-theme-switch > button, .dk-site-header-tools .dk-theme-switch label',
                    'choices',
                ],
                ['/controls/', '.dk-site-header > nav :is(a, button)', 'pages'],
                [TOGETHER, '.site-together a, .site-masthead button', null],
            ] as const) {
                await page.goto(path);
                // The header's lists are open, one at a time as the browser holds them, so what
                // each holds is measured as drawn. A wide screen has the pages in view.
                if (opened === 'choices') {
                    await ownSwitch(page).locator('.dk-theme-switch-button').click();
                    await expect(
                        ownSwitch(page).getByRole('radio', { name: 'System' })
                    ).toBeVisible();
                }
                const menu = page.getByRole('banner').getByRole('button', { name: 'Menu' });
                if (opened === 'pages' && width < 640) await menu.click();
                if (opened === 'pages')
                    await expect(
                        page.getByRole('banner').getByRole('navigation').getByRole('link')
                    ).toHaveText(NAMED);
                const found = await page.evaluate((within) => {
                    // Whether the kit the site loads gives a chosen tab the arrow, read from a bare
                    // selected tab drawn with it and taken away, since a release from before that
                    // rule still gives one the hand.
                    const holder = document.createElement('div');
                    holder.innerHTML =
                        '<button type="button" class="dk-tab" role="tab" aria-selected="true">Tab</button>';
                    document.body.append(holder);
                    const arrow =
                        getComputedStyle(holder.firstElementChild ?? holder).cursor === 'default';
                    holder.remove();
                    // The Menu button is out of sight on a wide screen, so it is no target there.
                    const drawn = [...document.querySelectorAll<HTMLElement>(within)].filter(
                        (element) =>
                            !element.matches('.dk-site-pages-button') || element.checkVisibility()
                    );
                    return drawn.map((element) => {
                        const chosen = element.matches(
                            '.dk-tab:is([aria-selected="true"], [aria-current="page"], [aria-current="step"])'
                        );
                        return {
                            what: element.textContent.trim().slice(0, 30),
                            chosen,
                            height: element.getBoundingClientRect().height,
                            cursor: getComputedStyle(element).cursor,
                            wanted: chosen && arrow ? 'default' : 'pointer',
                        };
                    });
                }, selector);
                expect(found.length, path).toBeGreaterThan(0);
                // Each page holds a chosen tab, so the kit's rule for one is read on both.
                if (opened !== 'pages')
                    expect(
                        found.some(({ chosen }) => chosen),
                        path
                    ).toBe(true);
                expect(
                    found.filter(
                        ({ height, cursor, wanted }) => height < least || cursor !== wanted
                    ),
                    `${path} at ${String(width)}`
                ).toEqual([]);
            }
        }
    });

    test("gives the theme's radios the kit's pointer and accent", async ({ page }) => {
        await page.goto('/');
        const radios = await page.locator('.dk-theme-switch input').evaluateAll((all) =>
            all.map((radio) => {
                const style = getComputedStyle(radio);
                const accent = getComputedStyle(document.documentElement)
                    .getPropertyValue('--dk-accent')
                    .trim();
                return {
                    cursor: style.cursor,
                    accented: style.accentColor !== 'auto' && accent !== '',
                };
            })
        );
        expect(radios.length).toBeGreaterThan(0);
        expect(radios.filter(({ cursor, accented }) => cursor !== 'pointer' || !accented)).toEqual(
            []
        );
    });

    test('keeps a copy button the same width whatever it says', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(navigator, 'clipboard', { value: undefined });
        });
        await page.goto('/controls/');
        await page.locator('summary', { hasText: 'The code, An action' }).click();
        // Found by its place rather than its name, which changes with its word.
        const button = page
            .locator('.site-state', {
                has: page.getByRole('heading', { name: 'An action', exact: true }),
            })
            .locator('.dk-copy')
            .first();
        await expect(button).toHaveAccessibleName('Copy Markup, An action');
        const before = (await button.boundingBox())?.width;
        await button.click();
        await expect(button).toHaveAccessibleName('Selected Markup, An action');
        expect((await button.boundingBox())?.width).toBe(before);
    });

    test('has its status line in the page before anything is copied, and only where code is', async ({
        page,
    }) => {
        await page.goto('/controls/');
        await expect(page.locator(STATUS)).toHaveCount(1);
        await page.goto('/tokens/');
        await expect(page.locator(LINE)).toHaveCount(0);
    });

    test('tells a phone how to copy what it selected, in words a phone has', async ({
        browser,
    }) => {
        const context = await browser.newContext({ hasTouch: true, isMobile: true });
        try {
            const page = await context.newPage();
            await page.addInitScript(() => {
                Object.defineProperty(navigator, 'clipboard', { value: undefined });
            });
            await page.goto('/controls/');
            await page.locator('summary', { hasText: 'The code, An action' }).click();
            await page.getByRole('button', { name: 'Copy Markup, An action' }).click();
            await expect(page.locator(STATUS)).toHaveText(
                "Selected. Copy it with your device's copy command."
            );
        } finally {
            await context.close();
        }
    });
});
