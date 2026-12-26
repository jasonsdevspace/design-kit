import { type Browser, type BrowserContext, expect, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { codeTabs, siteHeaderTools } from '../examples/examples.js';
import {
    CopyButton,
    CopyStatus,
    DemoFooter,
    StatusLine,
    ThemeSwitch,
    Toast,
} from '../src/react.js';
import { THEME_KEY, themeScript } from '../src/theme.js';
import { themeScriptHash } from '../src/vite.js';
import { expectNoFindings } from './audit.js';
import {
    colorOf,
    folding,
    frames,
    hearing,
    ORIGIN,
    servePage,
    stillClock,
    tabKey,
    themeOf,
} from './page.js';
import { textSize } from './text-size.js';

/*
 * The theme switch and the copy button as a page attaches them, served from an origin of its own
 * under a policy that allows scripts only from that origin or by the theme script's hash and styles
 * only from that origin: hidden with no script, showing the saved choice once attached, saving and
 * drawing a new one, following another tab, holding a choice the browser will not save through a
 * Back, attaching once however often it is asked, the switch read by its name and its note, the
 * collapsed switch in a strip on a screen narrower than 20rem and in a site header's tools at any
 * width opening its choices under one button and closing them again, and copying, from a pointer or
 * the keyboard, or selecting where the clipboard is refused, with the button and the status line
 * saying which and focus held on the button, a button taken away mid-press left hidden, at Copy and
 * silent, a press whose source changed before the clipboard answered saying what it did but
 * selecting nothing, and the block a code head's chosen tab shows copied, and a screen's own status
 * line saying each message on an element of its own, taken out as it leaves, the same words twice
 * heard twice, and another part's message added beside one already there. The roving group, the
 * toast, the site header and its pages attach, work and take down in a window with no
 * `ResizeObserver`, as jsdom has none. A switch marked to keep its room loses the mark as it is
 * attached, and keeps the mark and the room where it is
 * not.
 */

const POLICY = `default-src 'self'; script-src 'self' ${themeScriptHash}; style-src 'self'`;

const MARKUP = renderToStaticMarkup(
    <main>
        <h1>Controls</h1>
        <ThemeSwitch />
        <div className="dk-strip">
            <section id="holder" className="dk-strip-tools">
                <ThemeSwitch />
            </section>
        </div>
        <pre id="code">npm install @jasonsdevspace/design-kit</pre>
        <CopyButton name="install command" />
        <CopyStatus />
    </main>
);

const ATTACH = `import { attachCopyButton, attachThemeSwitch, chooseTheme } from './controls.js';
const group = document.querySelector('.dk-theme-switch');
attachThemeSwitch(group);
window.detachFirst = attachThemeSwitch(group);
window.attachFirst = () => attachThemeSwitch(group);
window.kit = { attachCopyButton, attachThemeSwitch, chooseTheme };
window.detachHeld = attachThemeSwitch(document.querySelector('#holder'));
window.detachCopy = attachCopyButton(document.querySelector('.dk-copy'), {
    source: () => document.querySelector('#code'),
    status: document.querySelector('[role="log"]'),
});`;

/**
 * A page whose script attaches no switch as it loads, only offers the kit, so a choice it makes
 * with chooseTheme is made with nothing of the switch's listening yet.
 */
const BARE = `import { attachThemeSwitch, chooseTheme } from './controls.js';
window.kit = { attachThemeSwitch, chooseTheme };
window.attachFirst = () => attachThemeSwitch(document.querySelector('.dk-theme-switch'));`;

/** A tab on the test origin, every file served from memory under the policy. */
const tab = async (context: BrowserContext, attach = true, script = ATTACH): Promise<Page> => {
    await servePage(context, {
        title: 'Controls',
        head: `<script>${themeScript}</script>`,
        body: MARKUP,
        script: attach ? script : undefined,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.goto(`${ORIGIN}/`);
    return opened;
};

/** A site's page whose header holds the switch in its tools, beside the room copy that sizes it. */
const HEADED = renderToStaticMarkup(
    <>
        {siteHeaderTools}
        <main>
            <h1>Scorekeeper</h1>
            <p>
                Keep score for any card game. <a href="/about/">How it works</a>
            </p>
        </main>
    </>
);

/** A tab of the site's page, its header's tools attached as a page attaches them. */
const headed = async (context: BrowserContext): Promise<Page> => {
    await servePage(context, {
        title: 'Scorekeeper',
        head: `<script>${themeScript}</script>`,
        body: HEADED,
        script: `import { attachThemeSwitch } from './controls.js';
window.detachHeld = attachThemeSwitch(document.querySelector('.dk-site-header-tools'));`,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.goto(`${ORIGIN}/`);
    return opened;
};

/** The first switch on the page, the one attached directly. */
const first = (opened: Page) => opened.getByRole('radiogroup', { name: 'Theme' }).first();

/** The switch inside the holder, attached through the element that holds it. */
const held = (opened: Page) => opened.locator('#holder').getByRole('radiogroup', { name: 'Theme' });

/**
 * A context whose pages may copy. Chromium writes to the clipboard only once leave is granted,
 * while WebKit, as Safari does, lets a press write to it and has no such leave to grant.
 */
const copying = async (browser: Browser, browserName: string): Promise<BrowserContext> => {
    const context = await browser.newContext();
    if (browserName !== 'webkit')
        await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: ORIGIN });
    return context;
};

/**
 * What the clipboard holds. WebKit, as Safari does, refuses a script's read outside a paste, so
 * there the clipboard is pasted into a field of the test's own, taken away once read.
 */
const clipboardOf = async (opened: Page, browserName: string): Promise<string> => {
    if (browserName !== 'webkit') return opened.evaluate(() => navigator.clipboard.readText());
    const field = await opened.evaluateHandle(() =>
        document.body.appendChild(document.createElement('textarea'))
    );
    try {
        await field.focus();
        await opened.keyboard.press('ControlOrMeta+V');
        return await field.evaluate((element) => element.value);
    } finally {
        // Taken away however the paste went, so the test goes on with the page as it left it.
        await field.evaluate((element) => {
            element.remove();
        });
        await field.dispose();
    }
};

test(
    'keeps both controls hidden where no script attaches them',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        const opened = await tab(context, false);
        await expect(first(opened)).toBeHidden();
        await expect(held(opened)).toBeHidden();
        await expect(opened.locator('.dk-copy')).toBeHidden();
        // With scripts on and the switch not attached, the line for a visitor without script stays
        // out of sight, since the browser keeps a noscript element's words as text where it runs
        // script.
        await expect(opened.locator('.dk-theme-switch-noscript')).toHaveCount(0);
        await context.close();
    }
);

test(
    'says what sits where the switch would be, only to a visitor without script',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        // The line is found by its class, since the text engine passes a noscript element by.
        const context = await browser.newContext({ javaScriptEnabled: false });
        const opened = await tab(context);
        const lines = opened.locator('.dk-theme-switch-noscript');
        await expect(lines).toHaveCount(2);
        await expect(lines.first()).toBeVisible();
        await expect(lines.first()).toHaveText('With scripts on, a Theme switch sits here.');
        await expect(first(opened)).toBeHidden();
        await context.close();
        // With script on, the browser keeps the words as text inside the noscript element, so no
        // page that runs script draws them, attached or not.
        const scripted = await browser.newContext();
        const attached = await tab(scripted);
        await expect(first(attached)).toBeVisible();
        await expect(attached.locator('.dk-theme-switch-noscript')).toHaveCount(0);
        expect(
            await attached
                .locator('noscript')
                .evaluateAll((all) => all.map((e) => e.childElementCount))
        ).toEqual([0, 0]);
        await scripted.close();
    }
);

test(
    'shows the saved choice alone checked, then saves and draws a new one, with nothing the policy refuses',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        await context.addInitScript((key) => {
            localStorage.setItem(key, 'dark');
        }, THEME_KEY);
        const refused: string[] = [];
        context.on('console', (message) => {
            if (/Content Security Policy/i.test(message.text())) refused.push(message.text());
        });
        const opened = await tab(context);
        await expect(first(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
        // The markup checks System, and the saved choice takes its place, the only one checked.
        await expect(first(opened).locator('input:checked')).toHaveCount(1);
        expect(await themeOf(opened)).toBe('dark');
        await first(opened).getByRole('radio', { name: 'Light' }).check();
        expect(await themeOf(opened)).toBe('light');
        expect(await opened.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBe('light');
        expect(refused).toEqual([]);
        await context.close();
    }
);

test(
    'saves once a choice made on a switch attached twice',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        await context.addInitScript(() => {
            const set = localStorage.setItem.bind(localStorage);
            Storage.prototype.setItem = (key: string, value: string) => {
                (window as unknown as { saves: number }).saves =
                    ((window as unknown as { saves?: number }).saves ?? 0) + 1;
                set(key, value);
            };
        });
        const opened = await tab(context);
        await first(opened).getByRole('radio', { name: 'Dark' }).check();
        expect(await opened.evaluate(() => (window as unknown as { saves: number }).saves)).toBe(1);
        await context.close();
    }
);

test("checks the saved choice again after a form's reset puts back the System its markup checks", async ({
    browser,
}) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    await context.addInitScript((key) => {
        localStorage.setItem(key, 'dark');
    }, THEME_KEY);
    await servePage(context, {
        title: 'Settings',
        head: `<script>${themeScript}</script>`,
        body: renderToStaticMarkup(
            <main>
                <h1>Settings</h1>
                <form id="settings">
                    <ThemeSwitch />
                </form>
            </main>
        ),
        script: `import { attachThemeSwitch } from './controls.js';
attachThemeSwitch(document.querySelector('.dk-theme-switch'));`,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.goto(`${ORIGIN}/`);
    const dark = first(opened).getByRole('radio', { name: 'Dark' });
    await expect(dark).toBeChecked();
    await opened.locator('#settings').evaluate((form: HTMLFormElement) => form.reset());
    await expect(dark).toBeChecked();
    await expect(first(opened).locator('input:checked')).toHaveCount(1);
    expect(await themeOf(opened)).toBe('dark');
    await context.close();
});

test('follows a choice saved in another tab', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    const opened = await tab(context);
    const other = await context.newPage();
    await other.goto(`${ORIGIN}/`);
    await other.evaluate((key) => {
        localStorage.setItem(key, 'dark');
    }, THEME_KEY);
    await expect(first(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
    expect(await themeOf(opened)).toBe('dark');
    await context.close();
});

test('holds a choice the browser will not save, through a page restored by Back', async ({
    browser,
}) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    await context.addInitScript(() => {
        Storage.prototype.setItem = () => {
            throw new Error('refused');
        };
        Storage.prototype.getItem = () => {
            throw new Error('refused');
        };
    });
    const opened = await tab(context);
    await first(opened).getByRole('radio', { name: 'Dark' }).check();
    expect(await themeOf(opened)).toBe('dark');
    // The theme script draws the system's light from storage it cannot read, then the switch's
    // choice is drawn again after it.
    await opened.evaluate(() => {
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
    });
    expect(await themeOf(opened)).toBe('dark');
    await expect(first(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
    await context.close();
});

test(
    'shows one choice on every switch, one attached through the element that holds it',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        const opened = await tab(context);
        await expect(held(opened)).toBeVisible();
        await first(opened).getByRole('radio', { name: 'Dark' }).check();
        await expect(held(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
        await held(opened).getByRole('radio', { name: 'Light' }).check();
        await expect(first(opened).getByRole('radio', { name: 'Light' })).toBeChecked();
        expect(await themeOf(opened)).toBe('light');
        await context.close();
    }
);

test('hides a switch again once it is taken away', { tag: '@no-webkit' }, async ({ browser }) => {
    const context = await browser.newContext();
    const opened = await tab(context);
    await expect(held(opened)).toBeVisible();
    await opened.evaluate(() => {
        (window as unknown as { detachHeld: () => void }).detachHeld();
    });
    await expect(held(opened)).toBeHidden();
    await context.close();
});

test(
    'shows the choice saved meanwhile on a switch attached again after every switch was taken away',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        const opened = await tab(context);
        await first(opened).getByRole('radio', { name: 'Light' }).check();
        await opened.evaluate(() => {
            (window as unknown as { detachHeld: () => void }).detachHeld();
            (window as unknown as { detachFirst: () => void }).detachFirst();
        });
        const other = await context.newPage();
        await other.goto(`${ORIGIN}/`);
        await other.evaluate((key) => {
            localStorage.setItem(key, 'dark');
        }, THEME_KEY);
        await expect.poll(() => themeOf(opened)).toBe('dark');
        await opened.evaluate(() => {
            (window as unknown as { attachFirst: () => void }).attachFirst();
        });
        await expect(first(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
        await context.close();
    }
);

test(
    'draws a choice the page holds on a switch attached again after every switch was taken away',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        await context.addInitScript(() => {
            Storage.prototype.setItem = () => {
                throw new Error('refused');
            };
            Storage.prototype.getItem = () => {
                throw new Error('refused');
            };
        });
        const opened = await tab(context);
        await first(opened).getByRole('radio', { name: 'Dark' }).check();
        await opened.evaluate(() => {
            (window as unknown as { detachHeld: () => void }).detachHeld();
            (window as unknown as { detachFirst: () => void }).detachFirst();
            // The theme script draws the system's light from storage it cannot read, and the choice
            // the page holds is drawn again after it, with no switch on the page.
            window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
        });
        expect(await themeOf(opened)).toBe('dark');
        await opened.evaluate(() => {
            (window as unknown as { attachFirst: () => void }).attachFirst();
        });
        await expect(first(opened).getByRole('radio', { name: 'Dark' })).toBeChecked();
        expect(await themeOf(opened)).toBe('dark');
        await context.close();
    }
);

test(
    'attaches one element as a copy button though it was attached as a switch first',
    { tag: '@no-webkit' },
    async ({ browser, browserName }) => {
        const context = await copying(browser, browserName);
        const opened = await tab(context);
        await opened.evaluate(() => {
            const kit = (
                window as unknown as {
                    kit: {
                        attachThemeSwitch: (element: HTMLElement) => () => void;
                        attachCopyButton: (
                            element: HTMLElement,
                            options: { source: () => HTMLElement; status: HTMLElement }
                        ) => () => void;
                    };
                }
            ).kit;
            const fresh = document.createElement('button');
            fresh.className = 'dk-button dk-copy';
            fresh.id = 'fresh';
            fresh.innerHTML =
                '<span class="dk-copy-words"><span>Copy</span><span aria-hidden="true">Copied</span><span aria-hidden="true">Selected</span></span>';
            document.querySelector('main')?.append(fresh);
            // Attached as a switch first, which a button with no choices is refused as, so nothing
            // of the switch's holds the element when it is attached as a copy button.
            try {
                kit.attachThemeSwitch(fresh);
            } catch {
                // Refused, as a switch needs its choices.
            }
            kit.attachCopyButton(fresh, {
                source: () => document.querySelector<HTMLElement>('#code') ?? document.body,
                status: document.querySelector<HTMLElement>('[role="log"]') ?? document.body,
            });
        });
        await opened.locator('#fresh').click();
        await expect(opened.locator('#fresh')).toHaveAccessibleName('Copied');
        await context.close();
    }
);

test(
    'copies from the new source and speaks on the new line when attached again with them, its word back to Copy',
    { tag: '@no-webkit' },
    async ({ browser, browserName }) => {
        const context = await copying(browser, browserName);
        const opened = await tab(context);
        const button = opened.locator('.dk-copy');
        // Copied from the first source, its word says so.
        await button.click();
        await expect(button).toHaveAccessibleName('Copied install command');
        const shownAfter = await opened.evaluate(() => {
            const kit = (
                window as unknown as {
                    kit: {
                        attachCopyButton: (
                            element: HTMLElement,
                            options: { source: () => HTMLElement; status: HTMLElement }
                        ) => () => void;
                    };
                }
            ).kit;
            const found = (selector: string): HTMLElement => {
                const element = document.querySelector<HTMLElement>(selector);
                if (!element) throw new Error(`the page has no ${selector}`);
                return element;
            };
            const other = document.createElement('pre');
            other.id = 'other';
            other.textContent = 'npm run verify';
            const line = document.createElement('div');
            line.id = 'other-status';
            line.setAttribute('role', 'log');
            line.setAttribute('aria-relevant', 'additions');
            found('main').append(other, line);
            // A page that draws the button again with a new source and line attaches it again with
            // them.
            kit.attachCopyButton(found('.dk-copy'), { source: () => other, status: line });
            // The word shown at once, before the first copy's moment is up.
            return [...found('.dk-copy').querySelectorAll('.dk-copy-words > *')].findIndex(
                (word) => !word.hasAttribute('aria-hidden')
            );
        });
        // The word shown for the first source goes back to Copy as it is attached again.
        expect(shownAfter).toBe(0);
        await button.click();
        await expect(button).toHaveAccessibleName('Copied install command');
        expect(await clipboardOf(opened, browserName)).toBe('npm run verify');
        await expect(opened.locator('#other-status')).toHaveText('Copied.');
        await context.close();
    }
);

test(
    'puts a copy button back to Copy, hidden, when it is taken away mid-message',
    { tag: '@no-webkit' },
    async ({ browser, browserName }) => {
        const context = await copying(browser, browserName);
        const opened = await tab(context);
        const button = opened.locator('.dk-copy');
        await button.click();
        await expect(button).toHaveAccessibleName('Copied install command');
        await opened.evaluate(() => {
            (window as unknown as { detachCopy: () => void }).detachCopy();
        });
        await expect(button).toBeHidden();
        expect(
            await button.evaluate((element) => element.textContent.replace(/\s+/g, ' ').trim())
        ).toContain('Copy');
        expect(
            await button.locator('.dk-copy-words > span').first().getAttribute('aria-hidden')
        ).toBeNull();
        await context.close();
    }
);

test('copies the source on a click or on Enter, says Copied on the button and the status line, then Copy again', async ({
    browser,
    browserName,
}) => {
    const context = await copying(browser, browserName);
    const opened = await tab(context);
    const button = opened.locator('.dk-copy');
    await expect(button).toHaveAccessibleName('Copy install command');
    await button.click();
    await expect(button).toHaveAccessibleName('Copied install command');
    await expect(opened.getByRole('log')).toHaveText('Copied.');
    expect(await clipboardOf(opened, browserName)).toBe('npm install @jasonsdevspace/design-kit');
    await expect(button).toHaveAccessibleName('Copy install command', { timeout: 4000 });
    // From the keyboard too, which reaches the button as a button and so the same press.
    await button.focus();
    await opened.keyboard.press('Enter');
    await expect(button).toHaveAccessibleName('Copied install command');
    await expect(opened.getByRole('log')).toHaveText('Copied.');
    await context.close();
});

/** The code head with tabs as the reference writes it, each block holding code of its own. */
const CODE_TABS = renderToStaticMarkup(
    <main>
        <h1>Code</h1>
        {codeTabs}
        <CopyStatus />
    </main>
)
    .replace('<code>…</code>', '<code>count += 1</code>')
    .replace('<code>…</code>', '<code>setCount(count + 1)</code>');

/**
 * The tabs attached as the reference has it: the row's keys from attachRoving, the page choosing
 * the tab in onMove or on a click and attaching the copy button again, and the button's source the
 * chosen panel's block.
 */
const CODE_TABS_ATTACH = `import { attachCopyButton, attachRoving } from './controls.js';
const row = document.querySelector('[role="tablist"]');
const copy = () =>
    attachCopyButton(document.querySelector('.dk-copy'), {
        source: () => document.querySelector('[role="tabpanel"]:not([hidden]) .dk-code'),
        status: document.querySelector('[role="log"]'),
    });
const choose = (chosen) => {
    for (const tab of row.querySelectorAll('[role="tab"]')) {
        tab.setAttribute('aria-selected', String(tab === chosen));
        document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== chosen;
    }
    copy();
};
attachRoving(row, { onMove: choose });
row.addEventListener('click', (event) => {
    const tab = event.target.closest('[role="tab"]');
    if (tab) choose(tab);
});
copy();`;

test("copies the block a code head's chosen tab shows", async ({ browser, browserName }) => {
    const context = await copying(browser, browserName);
    // On a stand-in clock, so a Copied word stays until the tab changes rather than timing out.
    await stillClock(context.clock);
    await servePage(context, {
        title: 'Code',
        body: CODE_TABS,
        script: CODE_TABS_ATTACH,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.goto(`${ORIGIN}/`);
    const button = opened.getByRole('button', { name: /counter code$/ });
    const react = opened.getByRole('tab', { name: 'React' });
    await react.click();
    await button.click();
    await expect(button).toHaveAccessibleName('Copied counter code');
    expect(await clipboardOf(opened, browserName)).toBe('setCount(count + 1)');
    // Back to Markup by the arrow, which attaches the button again and so puts it back to Copy.
    await react.focus();
    await opened.keyboard.press('ArrowLeft');
    await expect(opened.getByRole('tab', { name: 'Markup' })).toBeFocused();
    await expect(opened.getByRole('region', { name: 'A counter Markup' })).toBeVisible();
    await expect(button).toHaveAccessibleName('Copy counter code');
    await button.focus();
    await opened.keyboard.press('Enter');
    await expect(button).toHaveAccessibleName('Copied counter code');
    expect(await clipboardOf(opened, browserName)).toBe('count += 1');
    await context.close();
});

test(
    'reads the switch by its name, and describes it by its note',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        const opened = await tab(context);
        // Found by its role alone, so the name is what is held, not what found it.
        const group = opened.getByRole('radiogroup').first();
        await expect(group).toHaveAccessibleName('Theme');
        await expect(group).toHaveAccessibleDescription(
            'Your choice is saved for every page of this site.'
        );
        await context.close();
    }
);

test("hears a site header's collapsed switch as its button alone, the name hidden and the note read inside the group", async ({
    browser,
}) => {
    const note = 'Your choice is saved for every page of this site.';
    const context = await browser.newContext();
    const opened = await headed(context);
    const tools = opened.getByRole('region', { name: 'Settings' });
    // The switch itself, not the room copy beside it.
    const group = tools.locator(':scope > .dk-theme-switch');
    const button = group.getByRole('button');
    await expect(button).toHaveAccessibleName('Theme System');
    // Collapsed, the region holds the button alone, with no name or note read beside it.
    expect(await tools.ariaSnapshot()).toBe(
        '- region "Settings":\n  - button "Theme System": System'
    );
    await expect(group.locator('.dk-theme-switch-name')).toHaveAttribute('aria-hidden', 'true');
    await expect(group.locator('.dk-theme-switch-choices > .dk-visually-hidden')).toHaveText(note);
    // Open, the group takes the name and is described by the note among its radios.
    await button.click();
    const choices = group.getByRole('radiogroup');
    await expect(choices).toHaveAccessibleName('Theme');
    await expect(choices).toHaveAccessibleDescription(note);
    await expect(choices.getByRole('radio')).toHaveCount(3);
    await expectNoFindings(opened, { include: '.dk-site-header-tools > .dk-theme-switch' });
    // Outside a collapsed form, as in a footer, the group still takes the name over its radios.
    const plain = await tab(context);
    await expect(first(plain)).toHaveAccessibleDescription(note);
    await expect(first(plain).getByRole('radio')).toHaveCount(3);
    await context.close();
});

/**
 * The site's page with its header's pages attached by the test, a page among them that is a link to
 * a fragment, and the button wrapped in an element of its own where asked.
 */
const sitePages = async (
    page: Page,
    browserName: string,
    { fold = false, wrapped = false, framed = false } = {}
) => {
    // A header that folds shows the button on any phone. In one that does not, Chromium sets the
    // text size, which shows the button on a phone, and the others show it on a screen narrower
    // than 20rem at the usual size.
    const larger = browserName === 'chromium' && !fold;
    await page.setViewportSize({ width: larger || fold ? 390 : 300, height: 900 });
    await servePage(page, {
        title: 'Scorekeeper',
        head: `<script>${themeScript}</script>`,
        body: fold ? folding(HEADED) : HEADED,
        script: `import { attachSitePages, attachThemeSwitch } from './controls.js';
attachThemeSwitch(document.querySelector('.dk-site-header-tools'));
const button = document.querySelector('.dk-site-pages-button');
document
    .querySelector('.dk-site-header .dk-pills')
    .insertAdjacentHTML('beforeend', '<li><a class="dk-pill" href="#rules">Rules</a></li>');
// Links a site's router opens in place, and links that open another window or download, each
// kept from leaving the page.
const kept = (id, more = '') =>
    \`<li><a class="dk-pill" href="/rounds/" id="\${id}"\${more}>\${id}</a></li>\`;
document
    .querySelector('.dk-site-header .dk-pills')
    .insertAdjacentHTML('afterbegin', kept('routed') + kept('away', ' target="_blank"') + kept('saved', ' download'));
for (const id of ['routed', 'away', 'saved'])
    document.querySelector('#' + id).addEventListener('click', (event) => {
        event.preventDefault();
        if (id === 'routed') history.pushState(null, '', '/rounds/');
    });
if (${String(framed)})
    document.querySelector('main').insertAdjacentHTML('afterbegin', '<iframe title="Notes" srcdoc="<button>Inside</button>"></iframe>');
if (${String(wrapped)}) button.replaceWith(Object.assign(document.createElement('span'), { id: 'wrap' }));
if (${String(wrapped)}) document.querySelector('#wrap').append(button);
window.attachPages = (signal) => attachSitePages(button, signal ? { signal } : undefined);
window.ready = true;`,
        headers: { 'content-security-policy': POLICY },
    });
    await page.waitForFunction(() => 'ready' in window);
    if (larger) await textSize(page, 2);
    const button = page.getByRole('button', { name: 'Pages' });
    await expect(button).toBeVisible();
    const list = page.locator('.dk-site-header .dk-pills');
    const isOpen = () => list.evaluate((element) => element.matches(':popover-open'));
    /** Opens the list from its button, focused as the keyboard leaves it. */
    const open = async () => {
        await button.focus();
        await page.keyboard.press('Enter');
        await expect.poll(isOpen).toBe(true);
        await expect(button).toBeFocused();
    };
    return { button, list, isOpen, open };
};

/** How many pages the list holds, every one a stop for Tab. */
const PAGES = 7;

/** Calls what the page offers by name, with no value back. */
const call = (page: Page, name: string, ...args: unknown[]) =>
    page.evaluate(
        ([fn, given]) => {
            (window as unknown as Record<string, (...rest: unknown[]) => unknown>)[fn]?.(...given);
        },
        [name, args] as const
    );

for (const fold of [false, true]) {
    const where = fold ? ', in a header that folds on any phone' : '';
    test(`closes a site header's pages when focus leaves the button and the list, or a page is picked${where}`, async ({
        page,
        browserName,
    }) => {
        const tab = tabKey(browserName);
        const { button, isOpen, open } = await sitePages(page, browserName, { fold });
        await page.evaluate(() => {
            Object.assign(window, {
                detachPages: (window as unknown as { attachPages: () => () => void }).attachPages(),
            });
        });
        // Tab through every page and once more, and focus lands on the first link in main.
        await open();
        for (let step = 0; step < PAGES; step += 1) {
            await page.keyboard.press(tab);
            expect(await isOpen(), `page ${String(step + 1)}`).toBe(true);
        }
        await page.keyboard.press(tab);
        await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
        expect(await isOpen()).toBe(false);
        // Shift+Tab from the button closes it, with focus on the tools.
        await open();
        await page.keyboard.press(`Shift+${tab}`);
        await expect(page.locator('.dk-site-header-tools > .dk-theme-switch button')).toBeFocused();
        expect(await isOpen()).toBe(false);
        // A page picked closes it, and one opened in a new tab or window leaves it open.
        await open();
        await page.getByRole('link', { name: 'Rules' }).click({ modifiers: ['ControlOrMeta'] });
        expect(await isOpen()).toBe(true);
        await page.getByRole('link', { name: 'Rules' }).click();
        await expect.poll(isOpen).toBe(false);
        // Tab into the list leaves it open.
        await open();
        await page.keyboard.press(tab);
        await expect(page.locator('#routed')).toBeFocused();
        expect(await isOpen()).toBe(true);
        await page.keyboard.press('Escape');
        await expect.poll(isOpen).toBe(false);
        // Taken down, Tab past leaves it open, as a bare popover does.
        await call(page, 'detachPages');
        await open();
        for (let step = 0; step <= PAGES; step += 1) await page.keyboard.press(tab);
        await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
        expect(await isOpen()).toBe(true);
        await page.keyboard.press('Escape');
        // Attached under two signals and let go by one, it still closes.
        await page.evaluate(() => {
            const attach = (window as unknown as { attachPages: (signal: AbortSignal) => void })
                .attachPages;
            const one = new AbortController();
            attach(one.signal);
            attach(new AbortController().signal);
            one.abort();
        });
        await open();
        await page.keyboard.press(`Shift+${tab}`);
        expect(await isOpen()).toBe(false);
        await expect(button).not.toBeFocused();
    });

    test(`presses a site header's pages button in a wrapper of its own, and lets Tab into its pages${where}`, async ({
        page,
        browserName,
    }) => {
        const tab = tabKey(browserName);
        const { isOpen, open } = await sitePages(page, browserName, { fold, wrapped: true });
        await expect(page.locator('#wrap > .dk-site-pages-button')).toHaveCount(1);
        await call(page, 'attachPages');
        await open();
        // The button takes the pressed look while its list is open, wrapped as it is.
        await expect(page.locator('.dk-site-pages-button')).toHaveCSS(
            'background-color',
            await colorOf(page, 'var(--dk-highlight)')
        );
        await page.keyboard.press(tab);
        await expect(page.locator('#routed')).toBeFocused();
        expect(await isOpen()).toBe(true);
        // Tab past the last page still closes it.
        for (let step = 1; step <= PAGES; step += 1) await page.keyboard.press(tab);
        await expect(page.getByRole('main').getByRole('link').first()).toBeFocused();
        expect(await isOpen()).toBe(false);
    });

    test(`closes a site header's pages on a pick a router opens in place, letting focus go rather than back to the button${where}`, async ({
        page,
        browserName,
    }) => {
        const { button, isOpen, open } = await sitePages(page, browserName, { fold });
        await call(page, 'attachPages');
        // A keyboard pick of a page the site's router opens in place, its click's default prevented.
        await open();
        await page.locator('#routed').focus();
        await page.keyboard.press('Enter');
        await expect.poll(isOpen).toBe(false);
        expect(await page.evaluate(() => location.pathname)).toBe('/rounds/');
        await expect(button).not.toBeFocused();
        // A keyboard pick of a part of the page, which the page itself scrolls to.
        await open();
        await page.getByRole('link', { name: 'Rules' }).focus();
        await page.keyboard.press('Enter');
        await expect.poll(isOpen).toBe(false);
        expect(await page.evaluate(() => location.hash)).toBe('#rules');
        await expect(button).not.toBeFocused();
        // A link that opens another window, or downloads, leaves the list open.
        await open();
        await page.locator('#away').click();
        expect(await isOpen()).toBe(true);
        await page.locator('#saved').click();
        expect(await isOpen()).toBe(true);
    });

    test(`closes a site header's pages as focus moves into a frame${where}`, async ({
        page,
        browserName,
    }) => {
        const tab = tabKey(browserName);
        const { isOpen, open } = await sitePages(page, browserName, { fold, framed: true });
        await call(page, 'attachPages');
        await open();
        for (let step = 0; step <= PAGES; step += 1) await page.keyboard.press(tab);
        await expect(
            page.frameLocator('iframe').getByRole('button', { name: 'Inside' })
        ).toBeFocused();
        await expect.poll(isOpen).toBe(false);
    });

    test(`closes a site header's pages as its button goes out of sight, as when a phone turns${where}`, async ({
        page,
        browserName,
    }) => {
        const { isOpen, open } = await sitePages(page, browserName, { fold });
        await call(page, 'attachPages');
        await open();
        await page.setViewportSize(
            fold ? { width: 844, height: 390 } : { width: 1280, height: 900 }
        );
        await expect(page.locator('.dk-site-pages-button')).toBeHidden();
        await expect.poll(isOpen).toBe(false);
    });
}

/** A site's page with a toolbar and a toast, beside the header and its pages button. */
const UNSIZED = renderToStaticMarkup(
    <>
        {siteHeaderTools}
        <main>
            <h1>Scorekeeper</h1>
            <div className="dk-button-grid" role="group" aria-label="Score">
                <button className="dk-button" type="button">
                    1
                </button>
                <button className="dk-button" type="button">
                    2
                </button>
                <button className="dk-button" type="button">
                    3
                </button>
            </div>
        </main>
        <Toast />
    </>
);

test('attaches the roving group, the toast, the site header and its pages with no ResizeObserver, as jsdom has none', async ({
    page,
    browserName,
}) => {
    test.skip(
        browserName !== 'chromium',
        'the cause is a missing global, the same in every engine'
    );
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.addInitScript(() => {
        delete (window as Partial<Window & typeof globalThis>).ResizeObserver;
    });
    await servePage(page, {
        title: 'Scorekeeper',
        head: `<script>${themeScript}</script>`,
        body: UNSIZED,
        script: `import { attachRoving, attachSiteHeader, attachSitePages, attachToast } from './controls.js';
window.kit = { attachRoving, attachSiteHeader, attachSitePages, attachToast };
window.ready = true;`,
        headers: { 'content-security-policy': POLICY },
    });
    await page.waitForFunction(() => 'ready' in window);
    expect(await page.evaluate(() => typeof window.ResizeObserver)).toBe('undefined');
    type Kit = Record<string, (target: Element, options?: { signal: AbortSignal }) => unknown>;
    /** Attaches a control to what the selector finds, keeping its takedown, or its error. */
    const attach = (name: string, selector: string) =>
        page.evaluate(
            ([fn, query]) => {
                const held = new AbortController();
                const target = document.querySelector(query) as Element;
                try {
                    const handle = (window as unknown as { kit: Kit }).kit[fn]?.(target, {
                        signal: held.signal,
                    });
                    Object.assign(window, { held, handle });
                    return '';
                } catch (error) {
                    return String(error);
                }
            },
            [name, selector] as const
        );
    const takeDown = () =>
        page.evaluate(() => {
            (window as unknown as { held: AbortController }).held.abort();
        });
    // Each attach is judged on its own, so every control that throws is named in one run.
    await test.step('attachRoving', async () => {
        const error = await attach('attachRoving', '.dk-button-grid');
        expect.soft(error, 'attachRoving').toBe('');
        if (error) return;
        const cells = page.getByRole('toolbar', { name: 'Score' }).getByRole('button');
        await cells.first().focus();
        await page.keyboard.press('ArrowRight');
        await expect(cells.nth(1)).toBeFocused();
        await expect(cells.nth(1)).toHaveAttribute('tabindex', '0');
        await takeDown();
        await expect(page.locator('.dk-button-grid')).toHaveAttribute('role', 'group');
    });
    await test.step('attachToast', async () => {
        const error = await attach('attachToast', '.dk-toast');
        expect.soft(error, 'attachToast').toBe('');
        if (error) return;
        await page.evaluate(() => {
            const show = (window as unknown as { handle: (words: string) => () => void }).handle;
            Object.assign(window, { dismiss: show('Round saved.') });
        });
        await expect(page.locator('.dk-toast-message')).toHaveText('Round saved.');
        await page.evaluate(() => {
            (window as unknown as { dismiss: () => void }).dismiss();
        });
        await expect(page.locator('.dk-toast')).not.toHaveAttribute('data-shown');
        await takeDown();
    });
    await test.step('attachSiteHeader', async () => {
        const error = await attach('attachSiteHeader', '.dk-site-header');
        expect.soft(error, 'attachSiteHeader').toBe('');
        if (error) return;
        const room = () =>
            page.evaluate(() =>
                document.documentElement.style.getPropertyValue('--_dk-site-header')
            );
        expect(Number.parseFloat(await room())).toBeGreaterThan(0);
        await takeDown();
        await expect.poll(room).toBe('');
    });
    await test.step('attachSitePages', async () => {
        await page.setViewportSize({ width: 300, height: 900 });
        const error = await attach('attachSitePages', '.dk-site-pages-button');
        expect.soft(error, 'attachSitePages').toBe('');
        if (error) return;
        const button = page.getByRole('button', { name: 'Pages' });
        await button.focus();
        await page.keyboard.press('Enter');
        const list = page.locator('.dk-site-header .dk-pills');
        await expect
            .poll(() => list.evaluate((element) => element.matches(':popover-open')))
            .toBe(true);
        await takeDown();
    });
    expect(errors).toEqual([]);
});

/**
 * Where a switch is collapsed to one button: a strip's section on a screen narrower than 20rem, and
 * a site header's tools at any width, a wide screen and a phone. A test of the strip keeps its
 * name.
 */
const HOLDERS = [
    { header: false, width: 300, suffix: '' },
    { header: true, width: 1280, suffix: ", in a site header's tools on a wide screen" },
    { header: true, width: 320, suffix: ", in a site header's tools on a phone" },
] as const;

type Holder = (typeof HOLDERS)[number];

/** The collapsed switch in the holder given, the strip's unless another is named. */
const collapsed = async (context: BrowserContext, holder: Holder = HOLDERS[0]) => {
    const opened = holder.header ? await headed(context) : await tab(context);
    await opened.setViewportSize({ width: holder.width, height: 600 });
    const section = opened.locator(holder.header ? '.dk-site-header-tools' : '#holder');
    // The switch itself, not the room copy a header writes beside it.
    const group = section.locator(':scope > .dk-theme-switch');
    return {
        opened,
        group,
        button: group.getByRole('button'),
        radio: (name: string) => group.getByRole('radio', { name }),
    };
};

for (const holder of HOLDERS.filter(({ header }) => header))
    test(`names the choice on a button the target tall${holder.suffix}`, async ({ browser }) => {
        const context = await browser.newContext();
        const { button } = await collapsed(context, holder);
        await expect(button).toHaveAccessibleName('Theme System');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
        await context.close();
    });

for (const holder of HOLDERS)
    test(`keeps the choices open, with focus on them, when a press on a choice is dragged off and lifted outside${holder.suffix}`, async ({
        browser,
    }) => {
        const context = await browser.newContext();
        const { opened, group, button, radio } = await collapsed(context, holder);
        await button.click();
        await expect(radio('System')).toBeFocused();
        const from = await group
            .locator('.dk-theme-switch-choice', { hasText: 'Light' })
            .boundingBox();
        if (!from) throw new Error('no choice');
        await opened.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
        await opened.mouse.down();
        await opened.mouse.move(4, 500, { steps: 4 });
        await opened.mouse.up();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(group.locator('input[type="radio"]:focus')).toHaveCount(1);
        await context.close();
    });

test('keeps a word on the button of a switch worded by hand that offers no radio for the choice saved', async ({
    browser,
}) => {
    // A switch with Light and Dark alone, collapsed in a strip under 20rem, with System saved.
    const markup = renderToStaticMarkup(
        <main>
            <div className="dk-strip">
                <section className="dk-strip-tools">
                    <ThemeSwitch />
                </section>
            </div>
        </main>
    ).replace(
        /<label class="dk-theme-switch-choice">(?:(?!<\/label>).)*value="system"(?:(?!<\/label>).)*<\/label>/,
        ''
    );
    const context = await browser.newContext();
    await context.addInitScript((key) => {
        localStorage.setItem(key, 'system');
    }, THEME_KEY);
    await servePage(context, {
        title: 'Controls',
        head: `<script>${themeScript}</script>`,
        body: markup,
        script: `import { attachThemeSwitch, chooseTheme } from './controls.js';
attachThemeSwitch(document.querySelector('.dk-theme-switch'));
window.chooseTheme = chooseTheme;`,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.setViewportSize({ width: 300, height: 600 });
    await opened.goto(`${ORIGIN}/`);
    const button = opened.locator('.dk-theme-switch-button');
    await expect(opened.locator('input[type="radio"]')).toHaveCount(2);
    /** The words the button shows, by those not hidden and drawn with a width. */
    const seen = () =>
        button.evaluate((element) =>
            [...element.children]
                .filter(
                    (word) =>
                        !word.hasAttribute('aria-hidden') &&
                        getComputedStyle(word).visibility !== 'hidden' &&
                        word.getBoundingClientRect().width > 0
                )
                .map((word) => word.textContent)
        );
    // No radio matches System, so the button shows its first word.
    await expect(button).toHaveAccessibleName('Theme Light');
    expect(await seen()).toEqual(['Light']);
    // Once a choice is shown, a choice with no radio leaves its word in place.
    const choose = (choice: string) =>
        opened.evaluate((value) => {
            (window as unknown as { chooseTheme: (choice: string) => void }).chooseTheme(value);
        }, choice);
    await choose('dark');
    await expect(button).toHaveAccessibleName('Theme Dark');
    await choose('system');
    await expect(opened.locator('input:checked')).toHaveCount(0);
    await expect(button).toHaveAccessibleName('Theme Dark');
    expect(await seen()).toEqual(['Dark']);
    await context.close();
});

test('collapses the switch in a strip on a screen narrower than 20rem to one button naming the choice shown', async ({
    browser,
}) => {
    const context = await browser.newContext();
    await context.addInitScript((key) => {
        localStorage.setItem(key, 'dark');
    }, THEME_KEY);
    const { opened, button, radio } = await collapsed(context);
    await expect(button).toHaveAccessibleName('Theme Dark');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(radio('Dark')).toBeHidden();
    // The switch outside the strip keeps its row, and the button names the choice as it moves.
    await first(opened).getByRole('radio', { name: 'Light' }).check();
    await expect(button).toHaveAccessibleName('Theme Light');
    // At 20rem the strip's switch is the row of choices again, with no button.
    await opened.setViewportSize({ width: 320, height: 600 });
    await expect(button).toBeHidden();
    await expect(radio('Light')).toBeChecked();
    await expect(radio('Light')).toBeVisible();
    await context.close();
});

for (const holder of HOLDERS)
    test(`keeps the choices open through a swipe beside them, so a touch can scroll to them, and closes on a tap there${holder.suffix}`, async ({
        browser,
    }) => {
        const context = await browser.newContext({ hasTouch: true });
        const { opened, button } = await collapsed(context, holder);
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        /**
         * A touch beside the list, as a browser reports it: lifted for a tap, canceled for a swipe.
         */
        const touch = (end: 'pointerup' | 'pointercancel') =>
            opened.evaluate((type) => {
                const beside = document.querySelector('main > h1') ?? document.body;
                const init = { bubbles: true, pointerType: 'touch', isPrimary: true, pointerId: 7 };
                beside.dispatchEvent(new PointerEvent('pointerdown', init));
                beside.dispatchEvent(new PointerEvent(type, init));
            }, end);
        // A swipe the browser takes for a scroll ends canceled, never lifted, and leaves them open.
        await touch('pointercancel');
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await touch('pointerup');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await context.close();
    });

for (const holder of HOLDERS)
    test(`opens the choices under the button, one to a row at the target, and closes on a pick by pointer with focus on the button${holder.suffix}`, async ({
        browser,
    }) => {
        const context = await browser.newContext();
        const { opened, group, button, radio } = await collapsed(context, holder);
        const below = await opened
            .locator('main')
            .evaluate((main) => main.getBoundingClientRect().bottom);
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(radio('System')).toBeFocused();
        const boxes = await Promise.all(
            ['System', 'Light', 'Dark'].map(async (name) => {
                const box = await group
                    .locator('.dk-theme-switch-choice', { hasText: name })
                    .boundingBox();
                return {
                    height: Math.round(box?.height ?? 0),
                    width: Math.round(box?.width ?? 0),
                    top: box?.y ?? 0,
                };
            })
        );
        for (const box of boxes) expect(box.height).toBeGreaterThanOrEqual(44);
        expect(new Set(boxes.map((box) => box.width)).size).toBe(1);
        const tops = boxes.map((box) => box.top);
        expect(tops).toEqual([...tops].sort((a, b) => a - b));
        // Over the page, so nothing below the strip moved.
        expect(
            await opened.locator('main').evaluate((main) => main.getBoundingClientRect().bottom)
        ).toBe(below);
        await radio('Dark').click();
        await expect(opened.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(button).toHaveAccessibleName('Theme Dark');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        await expect(radio('Dark')).toBeHidden();
        await context.close();
    });

for (const holder of HOLDERS)
    test(`moves the choice with the arrow keys without closing, and closes on Escape or a press outside${holder.suffix}`, async ({
        browser,
    }) => {
        const context = await browser.newContext();
        const { opened, group, button, radio } = await collapsed(context, holder);
        await button.click();
        await opened.keyboard.press('ArrowDown');
        await expect(radio('Light')).toBeChecked();
        await expect(opened.locator('html')).toHaveAttribute('data-theme', 'light');
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await expect(radio('Light')).toBeFocused();
        await opened.keyboard.press('Escape');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        await button.click();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await opened.locator('h1').click();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        // Focus left the switch with the press, and is not pulled back to the button.
        await expect(button).not.toBeFocused();
        // Taken away, the switch closes what it had open and hides.
        await button.click();
        await opened.evaluate(() => {
            (window as unknown as { detachHeld: () => void }).detachHeld();
        });
        await expect(group).toBeHidden();
        // Found by its class, since a hidden button has no role to find it by.
        await expect(group.locator('.dk-theme-switch-button')).toHaveAttribute(
            'aria-expanded',
            'false'
        );
        await context.close();
    });

for (const holder of HOLDERS)
    test(`closes the choices where they are when focus leaves the switch, and keeps them when it lands on the button${holder.suffix}`, async ({
        browser,
        browserName,
    }) => {
        const context = await browser.newContext();
        const { opened, button, radio } = await collapsed(context, holder);
        const forward = tabKey(browserName);
        await button.click();
        await expect(radio('System')).toBeFocused();
        // Back to the button, which is the switch's own, so nothing closes.
        await opened.keyboard.press(`Shift+${forward}`);
        await expect(button).toBeFocused();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await opened.keyboard.press(forward);
        await expect(radio('System')).toBeFocused();
        // Out of the switch, and the choices close without pulling focus back.
        await opened.keyboard.press(forward);
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).not.toBeFocused();
        await expect(radio('System')).toBeHidden();
        await context.close();
    });

for (const holder of HOLDERS)
    test(`moves no focus on a press on the button or a choice, so the choices stay until the click${holder.suffix}`, async ({
        browser,
        browserName,
    }) => {
        // A browser that gives a pressed button no focus blurs the open choices as the press
        // begins, which would close them for the click to open again, so the press moves no focus
        // at all.
        const context = await browser.newContext();
        const { opened, button, radio } = await collapsed(context, holder);
        await button.click();
        await expect(radio('System')).toBeFocused();
        const at = async (name: string) => {
            const box = await (name === 'button' ? button : radio(name)).boundingBox();
            if (!box) throw new Error(`${name} is not drawn`);
            return [box.x + box.width / 2, box.y + box.height / 2] as const;
        };
        await opened.mouse.move(...(await at('button')));
        await opened.mouse.down();
        await expect(radio('System')).toBeFocused();
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await opened.mouse.up();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        await button.click();
        await opened.mouse.move(...(await at('Dark')));
        await opened.mouse.down();
        await expect(radio('System')).toBeFocused();
        await opened.mouse.up();
        await expect(opened.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        // A press with another button ends in no click, and leaves nothing that holds a later Tab.
        await button.click();
        await opened.mouse.move(...(await at('Light')));
        await opened.mouse.down({ button: 'right' });
        await opened.mouse.up({ button: 'right' });
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        await opened.keyboard.press(tabKey(browserName));
        await opened.keyboard.press(tabKey(browserName));
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await context.close();
    });

for (const holder of HOLDERS)
    test(`keeps the choices open on a press on the list's own padding, and closes them on one on the name${holder.suffix}`, async ({
        browser,
    }) => {
        const context = await browser.newContext();
        const { opened, group, button, radio } = await collapsed(context, holder);
        await button.click();
        const list = group.locator('.dk-theme-switch-choices');
        const box = await list.boundingBox();
        if (!box) throw new Error('the choices are not drawn');
        // The list's padding below its last choice, clear of the rounded corners.
        await opened.mouse.click(box.x + box.width / 2, box.y + box.height - 3);
        await expect(button).toHaveAttribute('aria-expanded', 'true');
        // Focus stays on the chosen radio, so Escape and Tab still reach the choices.
        await expect(radio('System')).toBeFocused();
        await opened.keyboard.press('Escape');
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).toBeFocused();
        await button.click();
        await group.locator('.dk-theme-switch-name').click();
        await expect(button).toHaveAttribute('aria-expanded', 'false');
        await expect(button).not.toBeFocused();
        await context.close();
    });

test('selects the source where the clipboard is refused, says how to copy it, and keeps focus on the button pressed by Space', async ({
    browser,
}) => {
    const context = await browser.newContext();
    await context.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: () => Promise.reject(new Error('refused')) },
        });
    });
    const opened = await tab(context);
    const button = opened.locator('.dk-copy');
    await button.focus();
    await opened.keyboard.press('Space');
    await expect(button).toHaveAccessibleName('Selected install command');
    await expect(opened.getByRole('log')).toContainText('Selected.');
    expect(await opened.evaluate(() => window.getSelection()?.toString())).toBe(
        'npm install @jasonsdevspace/design-kit'
    );
    // Selecting the source moves focus nowhere, so the keys the status line names still reach the
    // page, and a screen reader stays where the visitor was.
    await expect(button).toBeFocused();
    await context.close();
});

/** Calls chooseTheme as a page's own menu does, with whatever plain JavaScript passes. */
const choose = (opened: Page, choice: string) =>
    opened.evaluate((value) => {
        (window as unknown as { kit: { chooseTheme: (choice: string) => void } }).kit.chooseTheme(
            value
        );
    }, choice);

test('follows a choice another tab saves after a choice made with no switch, on a switch attached later', async ({
    browser,
}) => {
    const context = await browser.newContext({ colorScheme: 'light' });
    const opened = await tab(context, true, BARE);
    await choose(opened, 'dark');
    expect(await themeOf(opened)).toBe('dark');
    const other = await context.newPage();
    await other.goto(`${ORIGIN}/`);
    await other.evaluate((key) => {
        localStorage.setItem(key, 'light');
    }, THEME_KEY);
    await expect.poll(() => themeOf(opened)).toBe('light');
    await opened.evaluate(() => {
        (window as unknown as { attachFirst: () => void }).attachFirst();
    });
    await expect(first(opened).getByRole('radio', { name: 'Light' })).toBeChecked();
    expect(await themeOf(opened)).toBe('light');
    await context.close();
});

test(
    'ignores a theme that is no choice, as plain JavaScript can pass',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        const opened = await tab(context);
        await choose(opened, 'dark');
        await choose(opened, 'blue');
        expect(await themeOf(opened)).toBe('dark');
        expect(await opened.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBe('dark');
        await context.close();
    }
);

test(
    'leaves a theme switch with no choices hidden and unattached, to be attached once they are drawn',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        const opened = await tab(context);
        expect(
            await opened.evaluate(() => {
                const empty = document.createElement('div');
                empty.className = 'dk-theme-switch';
                empty.hidden = true;
                document.querySelector('main')?.append(empty);
                (
                    window as unknown as {
                        kit: { attachThemeSwitch: (element: HTMLElement) => void };
                    }
                ).kit.attachThemeSwitch(empty);
                return empty.hidden;
            })
        ).toBe(true);
        await context.close();
    }
);

/**
 * A page of a demo whose footer holds a switch marked to keep its room. Its script attaches nothing
 * until the test asks.
 */
const FOOTED = renderToStaticMarkup(
    <>
        <main>
            <h1>Example</h1>
        </main>
        <DemoFooter
            about="./about/"
            source="https://github.com/jasonsdevspace/example"
            tools={<ThemeSwitch waits />}
        />
    </>
);

const footed = async (context: BrowserContext) => {
    await servePage(context, {
        title: 'Example',
        head: `<script>${themeScript}</script>`,
        body: FOOTED,
        script: BARE,
        headers: { 'content-security-policy': POLICY },
    });
    const opened = await context.newPage();
    await opened.goto(`${ORIGIN}/`);
    const footer = opened.locator('.dk-footer');
    return {
        opened,
        group: footer.locator('.dk-theme-switch'),
        /** How tall the footer is, which the switch's room adds a row to. */
        tall: () => footer.evaluate((element) => element.getBoundingClientRect().height),
    };
};

test(
    'clears the mark of a switch that kept its room as it attaches it, so one taken down leaves no gap',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        const { opened, group, tall } = await footed(context);
        await expect(group).toHaveAttribute('data-waits', '');
        const waiting = await tall();
        await opened.evaluate(() => {
            const page = window as unknown as { attachFirst: () => () => void; stop: () => void };
            page.stop = page.attachFirst();
        });
        await expect(group).toBeVisible();
        await expect(group).not.toHaveAttribute('data-waits');
        expect(await tall()).toBe(waiting);
        await opened.evaluate(() => {
            (window as unknown as { stop: () => void }).stop();
        });
        await expect(group).toBeHidden();
        await expect(group).toHaveCSS('display', 'none');
        expect(await tall()).toBeLessThan(waiting);
        await context.close();
    }
);

for (const [why, aborted] of [
    ['its signal was already aborted', true],
    ['its choices are not drawn yet', false],
] as const)
    test(
        `leaves a marked switch its mark and its room where ${why}`,
        { tag: '@no-webkit' },
        async ({ browser }) => {
            const context = await browser.newContext();
            const { opened, group, tall } = await footed(context);
            await opened.evaluate((abort) => {
                const element = document.querySelector<HTMLElement>('.dk-theme-switch');
                if (!element) throw new Error('expected the switch');
                if (!abort) element.querySelector('.dk-theme-switch-choices')?.replaceChildren();
                const { kit } = window as unknown as {
                    kit: {
                        attachThemeSwitch: (
                            element: HTMLElement,
                            options?: { signal: AbortSignal }
                        ) => void;
                    };
                };
                kit.attachThemeSwitch(element, abort ? { signal: AbortSignal.abort() } : undefined);
            }, aborted);
            await expect(group).toBeHidden();
            await expect(group).toHaveAttribute('data-waits', '');
            const kept = await tall();
            await group.evaluate((element) => {
                element.removeAttribute('data-waits');
            });
            expect(kept).toBeGreaterThan(await tall());
            await context.close();
        }
    );

test(
    'keeps a choice the browser will not save drawn over one another tab saves',
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext({ colorScheme: 'light' });
        const opened = await tab(context, true, BARE);
        // Storage that reads but will not take this page's choice, as a full quota does, while the
        // other tab's saves still go through. Set on the prototype, since WebKit, as the standard
        // says, takes a property defined on the storage itself as an item saved under that name.
        await opened.evaluate(() => {
            Storage.prototype.setItem = () => {
                throw new Error('full');
            };
        });
        await choose(opened, 'dark');
        const other = await context.newPage();
        await other.goto(`${ORIGIN}/`);
        await other.evaluate((key) => {
            localStorage.setItem(key, 'light');
        }, THEME_KEY);
        // Once this page has heard the other tab's save, and the theme script has drawn it, the
        // choice held here is drawn again over it.
        await expect
            .poll(() => opened.evaluate((key) => localStorage.getItem(key), THEME_KEY))
            .toBe('light');
        // Frames for the redraw that follows the save, which comes by an event and no timer.
        await frames(opened);
        expect(await themeOf(opened)).toBe('dark');
        await context.close();
    }
);

/**
 * Holds the clipboard's answer until the test lets it go with `release`, so a press can be
 * outlasted.
 */
const holdClipboard = (opened: Page): Promise<void> =>
    opened.evaluate(() => {
        const held = window as unknown as { release?: (done: boolean) => void };
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: () =>
                    new Promise<void>((resolve, reject) => {
                        held.release = (done) => {
                            if (done) resolve();
                            else reject(new Error('refused'));
                        };
                    }),
            },
        });
    });

const release = (opened: Page, done: boolean): Promise<void> =>
    opened.evaluate((answer) => {
        (window as unknown as { release: (done: boolean) => void }).release(answer);
    }, done);

test('leaves a copy button taken away mid-press hidden, at Copy, and silent once the clipboard answers', async ({
    browser,
}) => {
    const context = await browser.newContext();
    await stillClock(context.clock);
    const opened = await tab(context);
    await holdClipboard(opened);
    const button = opened.locator('.dk-copy');
    await button.click();
    await opened.evaluate(() => {
        (window as unknown as { detachCopy: () => void }).detachCopy();
    });
    await release(opened, true);
    // Past the moment the status line says a message, where a guard left out would show Copied and
    // say it.
    await opened.clock.runFor(300);
    await expect(button).toBeHidden();
    expect(
        await button.evaluate((element) =>
            [...element.querySelectorAll('.dk-copy-words > *')].findIndex(
                (word) => !word.hasAttribute('aria-hidden')
            )
        )
    ).toBe(0);
    await expect(opened.locator('[role="log"]')).toHaveText('');
    await context.close();
});

test('says what a press did but selects nothing when its source changed before the clipboard answered', async ({
    browser,
}) => {
    const context = await browser.newContext();
    const opened = await tab(context);
    await holdClipboard(opened);
    const button = opened.locator('.dk-copy');
    await button.click();
    // The block the button copies is now another, as a tab changed would make it.
    await opened.evaluate(() => {
        const first = document.querySelector('#code');
        const other = document.createElement('pre');
        other.textContent = 'npm run verify';
        first?.removeAttribute('id');
        other.id = 'code';
        document.querySelector('main')?.append(other);
    });
    await release(opened, false);
    await expect(opened.locator('[role="log"]')).toHaveText('Not copied. Press Copy again.');
    // Nothing is selected, and the button stays at Copy for the new block.
    expect(await opened.evaluate(() => String(document.getSelection() ?? ''))).toBe('');
    await expect(button).toHaveAccessibleName('Copy install command');
    await context.close();
});

/** A screen's own status line as the React component draws it, put in the page before any message. */
const SCREEN_LINE = renderToStaticMarkup(<StatusLine className="screen-line" />);

test(
    "says a screen's messages on its own status line, the same words twice, each on an element taken out as it leaves",
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        // On a stand-in clock, so the moment before a message and the time it holds are stepped
        // through exactly rather than waited out.
        await stillClock(context.clock);
        const opened = await tab(
            context,
            true,
            `import { attachStatus } from './controls.js';
document.querySelector('main').insertAdjacentHTML('beforeend', ${JSON.stringify(SCREEN_LINE)});
const line = document.querySelector('.screen-line');
${hearing('.screen-line', { empties: true })}window.attach = () => { window.say = attachStatus(line); };`
        );
        try {
            await opened.waitForFunction(() => 'attach' in window);
            const line = opened.locator('.screen-line');
            await expect(line).toHaveAttribute('role', 'log');
            await expect(line).toHaveAttribute('aria-relevant', 'additions');
            const heard = () =>
                opened.evaluate(() => [...(window as unknown as { heard: string[] }).heard]);
            const say = () =>
                opened.evaluate(() => {
                    (window as unknown as { say: (message: string) => void }).say(
                        'Ann moves to seat 2.'
                    );
                });
            // Counted before the line is attached, so attaching it adds nothing either.
            const before = await opened.evaluate(() => document.querySelectorAll('*').length);
            await opened.evaluate(() => {
                (window as unknown as { attach: () => void }).attach();
            });
            await say();
            await opened.clock.runFor(100);
            expect(await line.textContent()).toBe('Ann moves to seat 2.');
            // The message is an element of its own on the line.
            expect(await line.evaluate((element) => element.children.length)).toBe(1);
            // The same words again take their own first words off and come back a moment later on
            // an element of their own, so a screen reader hears an addition and says them again.
            // Words set over themselves would change nothing it listens for.
            await say();
            expect(await line.textContent()).toBe('');
            await opened.clock.runFor(100);
            expect(await line.textContent()).toBe('Ann moves to seat 2.');
            expect(await heard()).toEqual(['Ann moves to seat 2.', '', 'Ann moves to seat 2.']);
            // The message holds its time, then leaves, so reading by line finds no old words.
            await opened.clock.runFor(1900);
            expect(await line.textContent()).toBe('Ann moves to seat 2.');
            await opened.clock.runFor(200);
            expect(await line.textContent()).toBe('');
            expect(await heard()).toEqual(['Ann moves to seat 2.', '', 'Ann moves to seat 2.', '']);
            // The element the message was on left with it, so the page holds what it held before.
            expect(await line.evaluate((element) => element.children.length)).toBe(0);
            expect(await opened.evaluate(() => document.querySelectorAll('*').length)).toBe(before);
        } finally {
            await context.close();
        }
    }
);

test(
    "adds another part's message on an element of its own, leaving the one already on the line",
    { tag: '@no-webkit' },
    async ({ browser }) => {
        const context = await browser.newContext();
        await stillClock(context.clock);
        const opened = await tab(
            context,
            true,
            `import { attachCopyButton, attachStatus } from './controls.js';
Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: () => Promise.resolve() },
});
document.querySelector('main').insertAdjacentHTML('beforeend', ${JSON.stringify(SCREEN_LINE)});
const line = document.querySelector('.screen-line');
${hearing('.screen-line')}window.say = attachStatus(line);
attachCopyButton(document.querySelector('.dk-copy'), {
    source: () => document.querySelector('#code'),
    status: line,
});
window.ready = true;`
        );
        try {
            await opened.waitForFunction(() => 'ready' in window);
            const line = opened.locator('.screen-line');
            await opened.evaluate(() => {
                (window as unknown as { say: (message: string) => void }).say(
                    'Ann moves to seat 2.'
                );
            });
            await opened.clock.runFor(100);
            // The element the first message is on, kept to find it again.
            await line.evaluate((element) => {
                Object.assign(window, { first: element.firstElementChild });
            });
            await opened.evaluate(() =>
                document.querySelector<HTMLButtonElement>('.dk-copy')?.click()
            );
            await opened.clock.runFor(100);
            expect(
                await line.evaluate((element) => [
                    element.children.length,
                    element.firstElementChild === (window as unknown as { first: Element }).first,
                    element.lastElementChild?.textContent,
                ])
            ).toEqual([2, true, 'Copied.']);
            // The first message is heard once, and not again as the second is added.
            expect(
                await opened.evaluate(() => [...(window as unknown as { heard: string[] }).heard])
            ).toEqual(['Ann moves to seat 2.', 'Copied.']);
        } finally {
            await context.close();
        }
    }
);
