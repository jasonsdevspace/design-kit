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

test('walks a page with nothing inert and no trap through every stop and back out', async ({
    page,
}) => {
    await open(page, '<button>One</button><button>Two</button>');
    expect(await walkByTab(page)).toEqual({
        tabs: 3,
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 3,
    });
});

test('counts the stops as the browser takes them', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button disabled>Off</button><button hidden>Hidden</button>' +
            '<button style="visibility: hidden">Unseen</button><button tabindex="-1">Skipped</button>' +
            '<details><summary>More</summary><button>Folded</button></details>' +
            '<input type="radio" name="size" aria-label="Small">' +
            '<input type="radio" name="size" aria-label="Large" checked>' +
            '<input type="radio" name="side" aria-label="Left"><input type="radio" name="side" aria-label="Right">' +
            '<div id="host"><template shadowrootmode="open"><button>Shadowed</button></template></div>' +
            '<div inert><button>Inert</button></div><a href="#top">Top</a><a>No link</a>' +
            '<div style="height: 3em; overflow: auto"><p style="height: 9em">Scrolled</p></div>' +
            '<div style="height: 3em; overflow: auto"><p style="height: 9em"><button>Held</button></p></div>' +
            '<div style="height: 3em; overflow: hidden"><p style="height: 9em">Clipped</p></div>' +
            '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" usemap="#map" width="40" height="40" alt="Map">' +
            '<map name="map"><area shape="rect" coords="0,0,20,20" href="#corner" alt="Corner"></map>' +
            '<map name="unused"><area shape="rect" coords="0,0,20,20" href="#none" alt="None"></map>' +
            '<button tabindex="2">Second</button><button tabindex="1">First</button>'
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 11,
        tabbable: 11,
        missed: [],
        extra: [],
    });
});

test('counts scrolling boxes and areas as the browser takes them', async ({ page }) => {
    const gif = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    await open(
        page,
        '<div style="height: 3em; overflow: auto"><p style="height: 9em"><button disabled>Off</button></p></div>' +
            '<div style="height: 3em; overflow: auto"><p style="height: 9em"><span inert><button>Inert</button></span></p></div>' +
            '<div style="height: 3em; overflow: auto"><div id="held"><template shadowrootmode="open">' +
            '<p style="height: 9em"><button>Shadowed</button></p></template></div></div>' +
            `<img src="${gif}" usemap="#byid" width="40" height="40" alt="By id">` +
            '<map id="byid"><area shape="rect" coords="0,0,20,20" href="#id" alt="By id"></map>' +
            `<img src="${gif}" usemap="#CASED" width="40" height="40" alt="Cased">` +
            '<map name="cased"><area shape="rect" coords="0,0,20,20" href="#cased" alt="Cased"></map>' +
            '<div id="drawing"><template shadowrootmode="open">' +
            `<img src="${gif}" usemap="#inner" width="40" height="40" alt="Inner">` +
            '<map name="inner"><area shape="rect" coords="0,0,20,20" href="#inner" alt="Inner"></map>' +
            '</template></div>'
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 4,
        tabbable: 4,
        missed: [],
        extra: [],
    });
});

test('counts only the stops inside an open modal in a shadow root', async ({ page }) => {
    await open(
        page,
        '<button>Out</button><div id="host"><template shadowrootmode="open">' +
            '<button>Beside</button><dialog><button>In</button><button>Also</button></dialog>' +
            '</template></div>' +
            "<script>document.querySelector('#host').shadowRoot.querySelector('dialog')" +
            '.showModal();</script>'
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('counts a scrolling box that holds only an element taken out of the order', async ({
    page,
}) => {
    await open(
        page,
        '<button>One</button><div style="height: 3em; overflow: auto">' +
            '<p style="height: 9em"><span tabindex="-1">Held</span></p></div>'
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        missed: [],
        extra: [],
    });
});

test('walks a page twice on one load, each walk from a clean record', async ({ page }) => {
    await open(page, '<button>One</button><button>Two</button>');
    const once = await walkByTab(page);
    const twice = await walkByTab(page);
    expect(twice).toEqual(once);
    expect(twice).toMatchObject({ tabs: 3, wrapped: true, stalls: [], reached: 2, tabbable: 2 });
});

test('counts only the stops inside an open modal', async ({ page }) => {
    await open(
        page,
        '<button>Out</button><dialog><button>In</button><button>Also</button></dialog>' +
            "<script>document.querySelector('dialog').showModal();</script>"
    );
    expect(await walkByTab(page)).toMatchObject({
        tabs: 3,
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('begins the walk on a stop the page focused as it loaded', async ({ page }) => {
    await open(page, '<button>One</button><button autofocus>Two</button><button>Three</button>');
    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();
    expect(await walkByTab(page)).toEqual({
        tabs: 4,
        wrapped: true,
        stalls: [],
        reached: 3,
        tabbable: 3,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 4,
    });
});

test('begins the walk on an element the page focused as it loaded that is not a stop', async ({
    page,
}) => {
    await open(
        page,
        '<button>One</button><h1 tabindex="-1">Title</h1><button>Two</button><button>Three</button>' +
            "<script>document.querySelector('h1').focus();</script>"
    );
    expect(await walkByTab(page)).toEqual({
        tabs: 5,
        wrapped: true,
        stalls: [],
        reached: 3,
        tabbable: 3,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 5,
    });
});

test('counts a link in a drawing that has its address in the XLink namespace', async ({ page }) => {
    await open(
        page,
        '<button>One</button><svg width="80" height="20" xmlns:xlink="http://www.w3.org/1999/xlink">' +
            '<a xlink:href="#one"><text x="0" y="15">Linked</text></a>' +
            '<a><text x="40" y="15">Bare</text></a></svg>'
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('counts only the stops inside the topmost of two open modals', async ({ page }) => {
    await open(
        page,
        '<button>Out</button><dialog id="under"><button>Under</button></dialog>' +
            '<dialog id="over"><button>Over</button><button>Also</button></dialog>' +
            "<script>document.querySelector('#under').showModal();" +
            " document.querySelector('#over').showModal();</script>"
    );
    expect(await walkByTab(page)).toMatchObject({
        tabs: 3,
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('names a Tab trapped on the last stop of a walk that began on focus the page set', async ({
    page,
}) => {
    await open(
        page,
        '<button>One</button><button autofocus>Two</button><button>Three</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab' && document.activeElement?.textContent === 'One')" +
            ' event.preventDefault(); });</script>'
    );
    await expect(page.getByRole('button', { name: 'Two' })).toBeFocused();
    expect(await walkByTab(page)).toMatchObject({ tabs: 4, wrapped: false, stalls: [4] });
});

test('counts only the stops inside the innermost of two nested open modals', async ({ page }) => {
    await open(
        page,
        '<button>Out</button><dialog id="outer"><button>Outer</button>' +
            '<dialog id="inner"><button>Inner</button><button>Also</button></dialog></dialog>' +
            "<script>document.querySelector('#outer').showModal();" +
            " document.querySelector('#inner').showModal();</script>"
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('counts the stops of the topmost modal when it takes no pointer', async ({ page }) => {
    await open(
        page,
        '<button>Out</button><dialog id="under"><button>Under</button></dialog>' +
            '<dialog id="over" style="pointer-events: none"><button>Over</button><button>Also</button></dialog>' +
            "<script>document.querySelector('#under').showModal();" +
            " document.querySelector('#over').showModal();</script>"
    );
    expect(await walkByTab(page)).toMatchObject({
        wrapped: true,
        stalls: [],
        reached: 2,
        tabbable: 2,
        missed: [],
        extra: [],
    });
});

test('walks a page with no stops and reports nothing', async ({ page }) => {
    await open(page, '<p>Nothing to press.</p>');
    expect(await walkByTab(page)).toEqual({
        tabs: 1,
        wrapped: true,
        stalls: [],
        reached: 0,
        tabbable: 0,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 1,
    });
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
    expect(await walkByTab(page, 3)).toMatchObject({ tabs: 3, wrapped: false, stalls: [1, 2, 3] });
});

test('names each Tab after a page starts keeping focus where it is', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button>Two</button><button>Three</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab' && document.activeElement?.textContent === 'Two')" +
            ' event.preventDefault(); });</script>'
    );
    expect(await walkByTab(page, 4)).toMatchObject({ tabs: 4, wrapped: false, stalls: [3, 4] });
});

test('names the stops a page never lets Tab reach by sending focus back', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button>Two</button><button>Three</button><button>Four</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            ' const at = document.activeElement;' +
            " if (event.key === 'Tab' && at?.textContent === 'Three') {" +
            ' event.preventDefault(); at.previousElementSibling.focus(); } });</script>'
    );
    expect(await walkByTab(page)).toMatchObject({
        tabs: 5,
        wrapped: false,
        stalls: [],
        missed: ['button "Four"'],
    });
});

test('names the stops a page takes out of the walk once it begins', async ({ page }) => {
    await open(
        page,
        '<button>One</button><button>Two</button><button>Three</button><button>Four</button>' +
            "<script>addEventListener('keydown', () => {" +
            " for (const late of document.querySelectorAll('button:nth-child(n+3)'))" +
            ' late.tabIndex = -1; }, { once: true });</script>'
    );
    expect(await walkByTab(page)).toMatchObject({
        tabs: 5,
        wrapped: false,
        reached: 2,
        tabbable: 4,
        missed: ['button "Three"', 'button "Four"'],
    });
});

test('names each Tab a page keeps from moving focus after a stop in a frame', async ({ page }) => {
    await open(
        page,
        '<button>One</button><iframe title="Inner" srcdoc="<button>In</button>"></iframe>' +
            '<button>Two</button><button>Three</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab' && document.activeElement?.textContent === 'Two')" +
            ' event.preventDefault(); });</script>'
    );
    await expect(page.frameLocator('iframe').getByRole('button')).toBeAttached();
    expect(await walkByTab(page, 5)).toMatchObject({
        tabs: 5,
        wrapped: false,
        stalls: [4, 5],
        unread: [],
    });
});

test('walks the stops inside a frame of the page origin in its place and back out', async ({
    page,
}) => {
    await open(
        page,
        '<button>One</button><iframe title="Inner" srcdoc="<button>In</button><button>Also</button>">' +
            '</iframe><button>Two</button>'
    );
    await expect(page.frameLocator('iframe').getByRole('button', { name: 'Also' })).toBeAttached();
    expect(await walkByTab(page)).toEqual({
        tabs: 5,
        wrapped: true,
        stalls: [],
        reached: 4,
        tabbable: 4,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 5,
    });
});

test('walks a page whose only stops are inside a frame of its origin, inside one inside it too', async ({
    page,
}) => {
    await open(
        page,
        `<iframe title="Outer" srcdoc="<button>In</button><iframe title='Nested' srcdoc='<button>Deep</button>'>` +
            '</iframe><button>Also</button>"></iframe>'
    );
    await expect(
        page.frameLocator('iframe').frameLocator('iframe').getByRole('button')
    ).toBeAttached();
    expect(await walkByTab(page)).toEqual({
        tabs: 4,
        wrapped: true,
        stalls: [],
        reached: 3,
        tabbable: 3,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 4,
    });
});

test('counts a frame of the page origin with no stop as one stop, as Chromium does', async ({
    page,
}) => {
    // Chromium descends into a frame for its first stop and, finding none, focuses the frame
    // itself, where the HTML standard would pass over it. A frame taken out of the order is passed
    // over, stops and all.
    await open(
        page,
        '<button>One</button><iframe title="Empty" srcdoc="<p>Words</p>"></iframe>' +
            '<iframe title="Inner" srcdoc="<button>In</button><button>Also</button>"></iframe>' +
            '<iframe title="Skipped" tabindex="-1" srcdoc="<button>Out</button>"></iframe>' +
            '<button>Two</button>'
    );
    for (const name of ['Inner', 'Skipped'])
        await expect(
            page.frameLocator(`iframe[title="${name}"]`).getByRole('button').first()
        ).toBeAttached();
    expect(await walkByTab(page)).toEqual({
        tabs: 6,
        wrapped: true,
        stalls: [],
        reached: 5,
        tabbable: 5,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 6,
    });
});

test('counts only the stops inside an open modal in a frame of the page origin', async ({
    page,
}) => {
    await open(
        page,
        '<button>One</button><iframe title="Inner" srcdoc="<button>Beside</button>' +
            '<dialog><button>In</button></dialog>' +
            "<script>document.querySelector('dialog').showModal();</script>\"></iframe>" +
            '<button>Two</button>'
    );
    await expect(page.frameLocator('iframe').getByRole('button', { name: 'In' })).toBeFocused();
    expect(await walkByTab(page)).toMatchObject({
        tabs: 4,
        wrapped: true,
        stalls: [],
        reached: 3,
        tabbable: 3,
        missed: [],
        extra: [],
    });
});

test('names a stop inside an inert container in a frame of the page origin', async ({ page }) => {
    await open(
        page,
        '<button>Before</button><iframe title="Inner" srcdoc="<div inert><dialog>' +
            '<button>Inside</button></dialog></div>' +
            "<script>document.querySelector('dialog').showModal();</script>\"></iframe>"
    );
    await expect(page.frameLocator('iframe').getByRole('button')).toBeFocused();
    // The modal holds focus inside the frame alone, so Tab goes on to the page's stop, out of the
    // document and back into the frame.
    const walk = await walkByTab(page, 3);
    expect(walk.inside).toEqual([
        'before the first Tab: button "Inside"',
        'tab stop 3: button "Inside"',
    ]);
});

test('names a stop inside a frame of the page origin that sits in an inert container', async ({
    page,
}) => {
    // Chromium lets a modal inside the frame take focus, though the frame takes none by Tab.
    await open(
        page,
        '<button>One</button><div inert><iframe title="Inner" srcdoc="<dialog>' +
            '<button>Held</button></dialog>' +
            "<script>document.querySelector('dialog').showModal();</script>\"></iframe></div>"
    );
    await expect(page.frameLocator('iframe').getByRole('button')).toBeFocused();
    const walk = await walkByTab(page);
    expect(walk.inside).toEqual(['before the first Tab: button "Held"']);
});

test('names each Tab trapped inside a frame of the page origin', async ({ page }) => {
    await open(
        page,
        '<button>One</button><iframe title="Inner" srcdoc="<button>In</button><button>Also</button>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab') event.preventDefault(); });</script>\"></iframe>" +
            '<button>Two</button>'
    );
    await expect(page.frameLocator('iframe').getByRole('button', { name: 'Also' })).toBeAttached();
    expect(await walkByTab(page)).toMatchObject({
        tabs: 5,
        wrapped: false,
        stalls: [3, 4, 5],
        missed: ['button "Also"', 'button "Two"'],
    });
});

test('names each Tab trapped inside a frame of the page origin with no stop', async ({ page }) => {
    await open(
        page,
        '<button>One</button><iframe title="Empty" srcdoc="<p>Words</p>' +
            "<script>addEventListener('keydown', (event) => {" +
            " if (event.key === 'Tab') event.preventDefault(); });</script>\"></iframe>" +
            '<button>Two</button>'
    );
    await expect(page.frameLocator('iframe').getByText('Words')).toBeAttached();
    expect(await walkByTab(page)).toMatchObject({
        tabs: 4,
        wrapped: false,
        stalls: [3, 4],
        missed: ['button "Two"'],
    });
});

test('names each frame of another origin, which the walk counts as one stop unread', async ({
    page,
}) => {
    await page.route('https://other.test/inner', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html lang="en"><title>Other</title><body><button>In</button></body></html>',
        })
    );
    await open(
        page,
        '<button>One</button><iframe title="Other" src="https://other.test/inner"></iframe>'
    );
    await expect(page.frameLocator('iframe').getByRole('button')).toBeAttached();
    const walk = await walkByTab(page);
    expect(walk).toMatchObject({ tabbable: 2, unread: ['iframe "Other"'] });
});

test('names a sandboxed frame, which has an origin of its own, as unread', async ({ page }) => {
    await open(
        page,
        '<button>One</button><iframe title="Sandboxed" sandbox srcdoc="<button>In</button>"></iframe>'
    );
    expect(await walkByTab(page)).toMatchObject({ unread: ['iframe "Sandboxed"'] });
});

test('names a sandboxed frame of the page origin that runs no script as unread', async ({
    page,
}) => {
    // The recorder is added to the frame, but a frame kept from running scripts runs none of its
    // listeners, so it keeps no record of its own.
    await open(
        page,
        '<button>One</button><iframe title="Quiet" sandbox="allow-same-origin"' +
            ' srcdoc="<button>In</button><button>Also</button>"></iframe><button>Two</button>'
    );
    await expect(page.frameLocator('iframe').getByRole('button', { name: 'Also' })).toBeAttached();
    expect(await walkByTab(page)).toMatchObject({ unread: ['iframe "Quiet"'] });
});

test('walks the stops inside an object of the page origin in its place', async ({ page }) => {
    await page.route(`${ORIGIN}/inner`, (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html lang="en"><title>Inner</title><body><button>In</button><button>Also</button></body></html>',
        })
    );
    await open(
        page,
        `<button>One</button><object title="Inner" type="text/html" data="${ORIGIN}/inner"` +
            ' width="200" height="60"></object><button>Two</button>'
    );
    // Playwright reaches the document an object holds by its address, not through the object.
    await expect
        .poll(
            () =>
                page
                    .frame({ url: `${ORIGIN}/inner` })
                    ?.getByRole('button')
                    .count() ?? 0
        )
        .toBe(2);
    expect(await walkByTab(page)).toEqual({
        tabs: 5,
        wrapped: true,
        stalls: [],
        reached: 4,
        tabbable: 4,
        missed: [],
        extra: [],
        inside: [],
        unread: [],
        pressed: 5,
    });
});

test('names an embed as unread, since the page cannot read the document it holds', async ({
    page,
}) => {
    await page.route(`${ORIGIN}/inner`, (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html lang="en"><title>Inner</title><body><button>In</button></body></html>',
        })
    );
    await open(
        page,
        `<button>One</button><embed title="Embedded" type="text/html" src="${ORIGIN}/inner"` +
            ' width="200" height="60"><button>Two</button>'
    );
    expect(await walkByTab(page)).toMatchObject({ unread: ['embed "Embedded"'] });
});

test('names a stop by the words it is labeled by, its label, its text, its title or its field', async ({
    page,
}) => {
    await open(
        page,
        '<div inert><dialog><button aria-label=" Labeled ">L</button>' +
            '<button aria-labelledby="by" aria-label="Passed over"></button><span id="by">Labeled by</span>' +
            '<button aria-label=" "> Texted </button><button title="Titled"></button>' +
            '<label for="field">Field</label><input id="field">' +
            '<input type="checkbox" name="agree"></dialog></div>' +
            "<script>document.querySelector('dialog').showModal();</script>"
    );
    expect((await walkByTab(page, 6)).inside).toEqual([
        'before the first Tab: button "Labeled"',
        'tab stop 1: button "Labeled by"',
        'tab stop 2: button "Texted"',
        'tab stop 3: button "Titled"',
        'tab stop 4: input#field "Field"',
        'tab stop 5: input type="checkbox" name="agree"',
    ]);
});
