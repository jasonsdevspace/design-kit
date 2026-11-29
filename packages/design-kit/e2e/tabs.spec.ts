import { expect, type Page, test } from '@playwright/test';

import { ORIGIN } from './page.js';
import { recordTabs, walkByTab } from './tabs.js';

/*
 * The recorder the site's spec walks each page by Tab with, so its guard is shown to fail where it
 * must: a control reachable by Tab inside an inert container, in the page's tree, inside a shadow
 * root or behind a shadow host, and a page that keeps Tab from moving focus. A modal dialog escapes
 * the inertness of a container around it, so each reachable control is a button in one.
 */

/** Opens a page of the markup given, with the recorder added before it loads. */
const open = async (page: Page, body: string): Promise<void> => {
    await page.route(`${ORIGIN}/tabs`, (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><html lang="en"><title>Tabs</title><body>${body}</body></html>`,
        })
    );
    await page.addInitScript(recordTabs);
    await page.goto(`${ORIGIN}/tabs`);
};

test('walks a page with nothing inert and no trap with nothing to report', async ({ page }) => {
    await open(page, '<button>One</button><button>Two</button>');
    expect(await walkByTab(page, 4)).toEqual({ tabs: 4, stalls: [], inside: [] });
});

test('names each stop inside an inert container, the one focused as the page loads too', async ({
    page,
}) => {
    await open(
        page,
        '<button>Before</button><div inert><dialog><button>Inside</button></dialog></div>' +
            "<script>document.querySelector('dialog').showModal();</script>"
    );
    const walk = await walkByTab(page, 3);
    expect(walk.inside).toEqual([
        'before the first Tab: button "Inside"',
        'tab stop 2: button "Inside"',
    ]);
});

test('names a stop inside an inert container in a shadow root', async ({ page }) => {
    await open(
        page,
        '<div id="host"><template shadowrootmode="open"><div inert><dialog>' +
            '<button aria-label="Shadowed">S</button></dialog></div></template></div>' +
            "<script>document.querySelector('#host').shadowRoot.querySelector('dialog')" +
            '.showModal();</script>'
    );
    const walk = await walkByTab(page, 3);
    expect(walk.inside).toEqual([
        'before the first Tab: button "Shadowed"',
        'tab stop 2: button "Shadowed"',
    ]);
});

test('names a stop in a shadow root whose host is inside an inert container', async ({ page }) => {
    await open(
        page,
        '<div inert><div id="host"><template shadowrootmode="open"><dialog>' +
            '<button>Hosted</button></dialog></template></div></div>' +
            "<script>document.querySelector('#host').shadowRoot.querySelector('dialog')" +
            '.showModal();</script>'
    );
    const walk = await walkByTab(page, 3);
    expect(walk.inside).toEqual([
        'before the first Tab: button "Hosted"',
        'tab stop 2: button "Hosted"',
    ]);
});

test('names each Tab a page keeps from moving focus', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button>Two</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab') event.preventDefault(); });</script>"
    );
    expect(await walkByTab(page, 3)).toEqual({ tabs: 3, stalls: [1, 2, 3], inside: [] });
});

test('names each Tab after a page starts keeping focus where it is', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button>Two</button><button>Three</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab' && document.activeElement?.textContent === 'Two')" +
            ' event.preventDefault(); });</script>'
    );
    expect(await walkByTab(page, 4)).toEqual({ tabs: 4, stalls: [3, 4], inside: [] });
});
