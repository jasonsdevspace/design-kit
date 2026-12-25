import { expect, type Page, test } from '@playwright/test';

import { sideways } from '../../design-kit/e2e/reflow.js';
import { textSize } from '../../design-kit/e2e/text-size.js';
import { ABOUT } from '../src/routes.js';
import { chooseOwn, ownChoice, ownSwitch, STATUS } from './parts.js';

/*
 * The site's own theme switch: the choice it shows, saves and draws, one made in another tab or
 * while the page was away, a browser that refuses storage, and what the header says in its place
 * with no script.
 */

test.describe('the theme switch', () => {
    /** What the page saved under the theme's key. */
    const saved = (page: Page) => page.evaluate(() => localStorage.getItem('theme'));

    test("draws the switch live, showing the page's choice and taking a new one, and its other copy as a picture", async ({
        page,
    }) => {
        await page.goto('/controls/');
        const state = page.locator('.site-state', {
            hasText: 'The choice of theme, saved for every page',
        });
        const live = state
            .locator('.site-copy:not([inert])')
            .getByRole('radiogroup', { name: 'Theme' });
        await expect(live).toBeVisible();
        await expect(live.getByRole('radio', { name: 'System' })).toBeChecked();
        await live.getByRole('radio', { name: 'Dark' }).check();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        expect(await saved(page)).toBe('dark');
        // The other theme's copy shows System chosen, as its markup checks it, as a picture, and
        // takes no press.
        const other = state.locator('.site-other .dk-theme-switch');
        await expect(other).toBeVisible();
        expect(
            await other.evaluate(
                (group) => group.querySelector<HTMLInputElement>('input[value="system"]')?.checked
            )
        ).toBe(true);
    });

    test("shows the theme saved on this site, in the header's Settings section", async ({
        page,
    }) => {
        await page.addInitScript(() => {
            localStorage.setItem('theme', 'dark');
        });
        await page.goto('/');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        const settings = page.getByRole('banner').getByRole('region', { name: 'Settings' });
        const button = settings.getByRole('button', { name: 'Theme Dark' });
        await expect(button).toBeVisible();
        await button.click();
        const theme = settings.getByRole('radiogroup', { name: 'Theme' });
        await expect(theme).toHaveAccessibleDescription(/design-kit\.dev/);
        await expect(theme).not.toHaveAccessibleDescription(/portfolio|jasonsdevspace/i);
    });

    test('saves a choice on this site, and draws it at once and after a reload', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/tokens/');
        await chooseOwn(page, 'Light');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        expect(await saved(page)).toBe('light');
        await page.reload();
        await expect(ownChoice(page, 'Light')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test("follows the system's theme once System is chosen", async ({ page }) => {
        await page.addInitScript(() => {
            if (localStorage.getItem('theme') === null) localStorage.setItem('theme', 'light');
        });
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.goto('/controls/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
        await chooseOwn(page, 'System');
        expect(await saved(page)).toBe('system');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await page.emulateMedia({ colorScheme: 'light' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    });

    test('moves to the choice another tab saves', async ({ page, context }) => {
        await page.goto('/');
        const other = await context.newPage();
        await other.goto('/how-it-works/');
        await chooseOwn(other, 'Dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test('moves between its choices with the arrow keys, as radios do', async ({ page }) => {
        await page.goto('/');
        // The header's button opens the choices with the focus on the chosen one.
        await ownSwitch(page).getByRole('button', { name: 'Theme System' }).click();
        await expect(ownSwitch(page).getByRole('radio', { name: 'System' })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(ownChoice(page, 'Light')).toBeFocused();
        await expect(ownChoice(page, 'Light')).toBeChecked();
        expect(await saved(page)).toBe('light');
    });

    test('still draws the page when the browser refuses it storage', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', {
                get: () => {
                    throw new Error('refused');
                },
            });
        });
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/');
        await expect(ownChoice(page, 'System')).toBeChecked();
        await chooseOwn(page, 'Dark');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        // The theme script cannot know the choice, and redraws the system's when it changes. A
        // listener added now hears the change after the page's own, so once it has heard it every
        // listener has run.
        await page.evaluate(() => {
            const media = matchMedia('(prefers-color-scheme: dark)');
            media.addEventListener('change', () => {
                document.body.dataset['heard'] = media.matches ? 'dark' : 'light';
            });
        });
        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('body')).toHaveAttribute('data-heard', 'dark');
        // Back to light, where the theme script draws light over the choice.
        await page.emulateMedia({ colorScheme: 'light' });
        await expect(page.locator('body')).toHaveAttribute('data-heard', 'light');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(ownChoice(page, 'Dark')).toBeChecked();
    });

    test('catches up with a choice saved while the page was in the back and forward cache', async ({
        page,
    }) => {
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/');
        await expect(ownChoice(page, 'System')).toBeChecked();
        // A choice saved elsewhere while this page was away, which it never heard, and its return.
        await page.evaluate(() => {
            localStorage.setItem('theme', 'dark');
            window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        });
        await expect(ownChoice(page, 'Dark')).toBeChecked();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test("takes the header's Settings section away where the switch fails to attach, says why, and attaches the page's other pieces", async ({
        page,
        context,
    }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        // Any listener added inside the header's tools is refused, so the kit's attach throws there
        // and nowhere else.
        await page.addInitScript(() => {
            // An element's own listener method, over the one it would take from EventTarget.
            Object.defineProperty(Element.prototype, 'addEventListener', {
                configurable: true,
                value(this: Element, ...args: Parameters<EventTarget['addEventListener']>) {
                    if (this.closest('.dk-site-header-tools'))
                        throw new Error('A listener refused in the header tools');
                    EventTarget.prototype.addEventListener.apply(this, args);
                },
            });
        });
        await page.goto('/');
        await expect(page.locator('.dk-site-header-tools')).toHaveCount(0);
        await expect(page.getByRole('region', { name: 'Settings' })).toHaveCount(0);
        await expect.poll(() => errors).toContain('A listener refused in the header tools');
        // The install command's copy button comes and copies, so the rest of the script ran.
        await page.getByRole('button', { name: 'Copy install command' }).click();
        await expect(page.locator(STATUS)).toHaveText('Copied.');
    });

    test('fits the switch as it comes, and moves nothing on the page, at any width or text size', async ({
        browser,
    }) => {
        // Before the switch comes, the page has run the theme script but not the site's own, which
        // is what shows the switch and the install command's copy button, so the page stands as it
        // is served. The landing page's install row and the tokens page's code take copy buttons
        // from the script, and the explainer is drawn in a layout of its own under the header.
        const moved: string[] = [];
        for (const came of [false, true]) {
            const context = await browser.newContext();
            if (!came) await context.route('**/assets/script-*.js', (route) => route.abort());
            const page = await context.newPage();
            for (const [path, width, scale] of ['/', '/tokens/', ABOUT].flatMap((each) =>
                [320, 390, 768, 769, 820, 1280].flatMap((wide) =>
                    [1, 2].map((size) => [each, wide, size] as const)
                )
            )) {
                const at = `${path} ${String(width)} at text ${String(scale)}`;
                await page.setViewportSize({ width, height: 900 });
                await textSize(page, scale);
                await page.goto(path);
                if (came) {
                    await expect(ownSwitch(page), at).toBeVisible();
                    // The switch keeps the focus ring's room at its sides, so what fits is
                    // the switch inside that room, within the padding of the header that holds it.
                    const spills = await ownSwitch(page).evaluate((group) => {
                        const holder = group.closest('.dk-site-header');
                        if (!holder) return true;
                        const style = getComputedStyle(holder);
                        const outer = holder.getBoundingClientRect();
                        const box = group.getBoundingClientRect();
                        const own = getComputedStyle(group);
                        return (
                            box.left + parseFloat(own.paddingLeft) <
                                outer.left + parseFloat(style.paddingLeft) - 1 ||
                            box.right - parseFloat(own.paddingRight) >
                                outer.right - parseFloat(style.paddingRight) + 1
                        );
                    });
                    expect(spills, at).toBe(false);
                    expect(await sideways(page), at).toBe(0);
                } else {
                    await expect(ownSwitch(page), at).toBeHidden();
                }
                // Where the header's parts, the main content and the footer start on the page,
                // and the footer's text and its own line, so a shift anywhere above them shows.
                const places = await page.evaluate(() =>
                    [
                        'body > .dk-site-header > *',
                        'body > main',
                        'body > .dk-footer',
                        'body > .dk-footer > p',
                    ].flatMap((selector) =>
                        [...document.querySelectorAll(selector)].map((element) => {
                            const box = element.getBoundingClientRect();
                            return `${String(box.left)} ${String(box.top + window.scrollY)}`;
                        })
                    )
                );
                moved.push(`${at}: ${places.join(', ')}`);
            }
            await context.close();
        }
        const half = moved.length / 2;
        expect(moved.slice(half)).toEqual(moved.slice(0, half));
    });
});

test.describe(() => {
    test.use({ javaScriptEnabled: false });

    test("keeps the switch's line for a visitor without script inside the header, on a phone with larger text", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await textSize(page, 2);
        await page.goto('/');
        const line = page.locator('body > .dk-site-header .dk-theme-switch-noscript');
        await expect(line).toBeVisible();
        const fit = await line.evaluate((element) => {
            const section = element.closest('.dk-site-header')?.getBoundingClientRect();
            const own = element.getBoundingClientRect();
            return {
                inside:
                    section !== undefined &&
                    own.bottom <= section.bottom + 0.5 &&
                    own.right <= section.right + 0.5,
                cut: element.scrollWidth > element.clientWidth + 1,
            };
        });
        expect(fit).toEqual({ inside: true, cut: false });
        expect(await sideways(page)).toBe(0);
    });

    test('says the switch needs scripts, where scripts are off', async ({ page }) => {
        await page.goto('/tokens/');
        await expect(page.locator('#theme + p')).toBeVisible();
        const note = page.locator('body > .dk-site-header .dk-theme-switch-noscript');
        await expect(note).toHaveText('With scripts on, a Theme switch sits here.');
        // The explainer's header holds the switch and its line, as every other page's does.
        await page.goto(ABOUT);
        await expect(note).toHaveText('With scripts on, a Theme switch sits here.');
    });
});
