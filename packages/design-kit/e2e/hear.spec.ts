import { expect, type Page, test } from '@playwright/test';

import { hear, heardWhereWritten, hearing, KIT, stillClock } from './page.js';

/*
 * The recorder the specs share to hear a status line: each write the line takes kept, each element
 * added to it kept once, and a line put in the page already holding words heard as it arrives,
 * alone or inside what holds it. Asked to judge, it keeps apart words written where a screen
 * reader cannot hear them, inert, under aria-hidden, behind a modal dialog, not drawn or gone before
 * the frame that reads them, each wrong page failing `heardWhereWritten` with its own reasons, while
 * pages a reader still hears pass, and a record that judged nothing, or is still waiting, fails.
 */

const heard = (page: Page): Promise<string[]> =>
    page.evaluate(() => (window as unknown as { heard: string[] }).heard);

test('hears a line put in the page already holding words, alone or inside what holds it', async ({
    page,
}) => {
    await page.setContent('<!doctype html><html lang="en"><title>Line</title><main></main></html>');
    await page.evaluate(hear, { line: '.line' });
    await page.evaluate(() => {
        const main = document.querySelector('main');
        main?.insertAdjacentHTML('beforeend', '<p class="line" role="status">Saved.</p>');
        main?.insertAdjacentHTML(
            'beforeend',
            '<div><p class="line" role="status">Round 3 saved.</p></div>'
        );
    });
    await expect.poll(() => heard(page)).toEqual(['Saved.', 'Round 3 saved.']);
});

test('keeps each write, the same words again too, and an empty line only where asked', async ({
    page,
}) => {
    await page.setContent(
        '<!doctype html><html lang="en"><title>Line</title><p class="line" role="status"></p></html>'
    );
    await page.evaluate(hear, { line: '.line' });
    await page.evaluate(hear, { line: '.line', into: 'all', empties: true });
    for (const words of ['Saved.', '', 'Saved.'])
        await page.evaluate((said) => {
            const line = document.querySelector('.line');
            if (line) line.textContent = said;
        }, words);
    await expect.poll(() => heard(page)).toEqual(['Saved.', 'Saved.']);
    expect(await page.evaluate(() => (window as unknown as { all: string[] }).all)).toEqual([
        'Saved.',
        '',
        'Saved.',
    ]);
});

test('keeps each element added to a line once, and none again as another is added', async ({
    page,
}) => {
    await page.setContent(
        '<!doctype html><html lang="en"><title>Line</title><div class="line" role="log"></div></html>'
    );
    await page.evaluate(hear, { line: '.line' });
    for (const words of ['Copied.', '26 results.'])
        await page.evaluate((said) => {
            const node = document.createElement('span');
            node.textContent = said;
            document.querySelector('.line')?.append(node);
        }, words);
    await page.evaluate(() => document.querySelector('.line > span')?.remove());
    await expect.poll(() => heard(page)).toEqual(['Copied.', '26 results.']);
});

test('keeps no words set over the same words, as text or as the text of a node', async ({
    page,
}) => {
    await page.setContent(
        '<!doctype html><html lang="en"><title>Line</title><p class="line" role="status"></p></html>'
    );
    await page.evaluate(hear, { line: '.line' });
    await page.evaluate(() => {
        const line = document.querySelector('.line');
        if (!line) return;
        line.textContent = 'Copied.';
        line.textContent = 'Copied.';
        const [text] = line.childNodes;
        if (text instanceof Text) text.data = 'Copied.';
    });
    await page.evaluate(() => {
        const line = document.querySelector('.line');
        if (line) line.textContent = 'Saved.';
    });
    await expect.poll(() => heard(page)).toEqual(['Copied.', 'Saved.']);
});

/** A page whose line takes words after it is drawn, so `hear` keeps a write. */
type Written = {
    readonly name: string;
    readonly body: string;
    /** Run once the page is drawn and before `hear`, such as a dialog opened or a root attached. */
    readonly setup?: string;
    /** The root `hear` watches, an expression in the page, the document where none is given. */
    readonly root?: string;
    /** The selector of the element the words are added to, the line where none is given. */
    readonly into?: string;
    /** The write itself, where it is not a span added. */
    readonly write?: string;
    /** Whether the line sits in the page's frame, heard and written there. */
    readonly framed?: boolean;
    /** The words the write says, `Saved.` where none are given. */
    readonly said?: string;
};

/** A page whose words go unheard, and every reason the record gives, as printed. */
type Unheard = Written & { readonly reasons: string };

/** Adds a span of words to the element the selector finds in the scope given. */
const addSpan = (scope: string, selector: string) =>
    `${scope}.querySelector(${JSON.stringify(selector)}).append(Object.assign(` +
    `document.createElement('span'), { textContent: 'Saved.' }));`;

const LINE = '<div class="line" role="log"></div>';
const SHADOW_LINE = (mode: string) =>
    `window.root = document.querySelector('#host').attachShadow({ mode: '${mode}' });` +
    `root.innerHTML = '${LINE}';`;

/** Draws the page, hears its line and writes to it, in the page or in its frame. */
const write = async (page: Page, row: Written) => {
    await page.setContent(
        `<!doctype html><html lang="en"><title>Line</title><style>${KIT}</style>` +
            `<body>${row.body}</body></html>`
    );
    if (row.setup) await page.evaluate(row.setup);
    const scope = row.framed ? page.frames()[1] : page;
    if (!scope) throw new Error('expected the frame');
    await scope.evaluate(hearing('.line', { root: row.root ?? 'document', judge: true }));
    await scope.evaluate(row.write ?? addSpan(row.root ?? 'document', row.into ?? '.line'));
    await expect
        .poll(() => scope.evaluate(() => (window as unknown as { heard: string[] }).heard))
        .toEqual([row.said ?? 'Saved.']);
    return scope;
};

/** A failure message matched whole, since a string given to `toThrow` matches any part of one. */
const whole = (message: string): RegExp =>
    new RegExp(`^${message.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);

const UNHEARD: readonly Unheard[] = [
    {
        name: 'a line inside an inert element',
        body: `<div inert>${LINE}</div>`,
        reasons: 'inert',
    },
    {
        name: 'a line put in already holding words inside an inert element',
        body: '<div inert id="room"></div>',
        write: `document.querySelector('#room').innerHTML = '<div class="line" role="log">Saved.</div>';`,
        reasons: 'inert',
    },
    {
        name: 'a line in a shadow root whose host is under aria-hidden',
        body: '<div aria-hidden="true"><div id="host"></div></div>',
        setup: SHADOW_LINE('open'),
        root: 'root',
        reasons: 'aria-hidden',
    },
    {
        name: 'words added under an aria-hidden child of the line',
        body: '<div class="line" role="log"><div class="part" aria-hidden="true"></div></div>',
        into: '.part',
        reasons: 'aria-hidden',
    },
    {
        name: 'a line marked aria-hidden false inside an aria-hidden ancestor',
        body: '<div aria-hidden="TRUE"><div class="line" role="log" aria-hidden="false"></div></div>',
        reasons: 'aria-hidden',
    },
    {
        name: 'a line behind a dialog opened by showModal',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        setup: `document.querySelector('#ask').showModal();`,
        reasons: 'behind a modal dialog',
    },
    {
        name: 'a line written while a modal dialog is open, the dialog closed a frame later',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        setup: `document.querySelector('#ask').showModal();`,
        // The close waits a frame past the one the read is queued for.
        write: `${addSpan('document', '.line')} requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('#ask').close()));`,
        reasons: 'behind a modal dialog',
    },
    {
        name: 'a run of text added to the line and taken out before the frame that reads it',
        body: LINE,
        // Asked for before the write, so it runs ahead of the read in the same frame.
        write: `const run = document.createTextNode('Saved.'); requestAnimationFrame(() => run.remove()); document.querySelector('.line').append(run);`,
        reasons: 'gone before drawn',
    },
    {
        name: 'a line whose words are taken out before the frame that reads them',
        body: LINE,
        // Asked for before the write, so it runs ahead of the read in the same frame.
        write: `const span = Object.assign(document.createElement('span'), { textContent: 'Saved.' }); requestAnimationFrame(() => span.remove()); document.querySelector('.line').append(span);`,
        reasons: 'gone before drawn',
    },
    {
        name: 'a line written in a task that opens a modal dialog in a later microtask',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        // Queued after the write, so it runs after the observer's callback.
        write: `${addSpan('document', '.line')} queueMicrotask(() => document.querySelector('#ask').showModal());`,
        reasons: 'behind a modal dialog',
    },
    {
        name: "a line in a shadow root, heard from there, behind the document's modal dialog",
        body: '<div id="host"></div><dialog id="ask"><p>Save the notes?</p></dialog>',
        setup: `${SHADOW_LINE('open')} document.querySelector('#ask').showModal();`,
        root: 'root',
        reasons: 'behind a modal dialog',
    },
    {
        name: "a line in a frame of the page's origin behind the page's modal dialog",
        body: `<iframe title="Notes" srcdoc='${LINE}'></iframe><dialog id="ask"><p>Save?</p></dialog>`,
        setup: `new Promise((done) => {
            const frame = document.querySelector('iframe');
            const opened = () => { document.querySelector('#ask').showModal(); done(); };
            if (frame.contentDocument?.querySelector('.line')) opened();
            else frame.addEventListener('load', opened);
        });`,
        framed: true,
        reasons: 'behind a modal dialog',
    },
    {
        name: 'a line under an element drawn with display none',
        body: `<div style="display: none">${LINE}</div>`,
        reasons: 'not drawn',
    },
    {
        name: 'a line in a dialog written after the dialog closes',
        body: `<dialog id="ask">${LINE}</dialog>`,
        setup: `const ask = document.querySelector('#ask'); ask.showModal(); ask.close();`,
        reasons: 'not drawn',
    },
    {
        name: 'a line that takes visibility hidden from an ancestor',
        body: `<div style="visibility: hidden">${LINE}</div>`,
        reasons: 'not drawn',
    },
    {
        name: 'a line in a shadow host that no slot takes',
        body: `<div id="host">${LINE}</div>`,
        setup: `document.querySelector('#host').attachShadow({ mode: 'open' }).innerHTML = '<p>Inside</p>';`,
        reasons: 'not drawn',
    },
    {
        name: 'a line put in already holding words in an aria-hidden span',
        body: '<div id="room"></div>',
        write: `document.querySelector('#room').innerHTML = '<div class="line" role="log"><span aria-hidden="true">Saved.</span></div>';`,
        reasons: 'aria-hidden',
    },
    {
        name: 'an element added to the line whose every run of words is hidden',
        body: LINE,
        write: `document.querySelector('.line').insertAdjacentHTML('beforeend', '<span><span aria-hidden="true">✓</span> <span hidden>Saved.</span></span>');`,
        said: '✓ Saved.',
        reasons: 'aria-hidden, not drawn',
    },
    {
        name: 'an element added to the line whose words sit in a hidden span inside it',
        body: LINE,
        write: `document.querySelector('.line').insertAdjacentHTML('beforeend', '<span><span hidden>Saved.</span></span>');`,
        reasons: 'not drawn',
    },
];

for (const row of UNHEARD)
    test(`keeps apart words written in ${row.name}, and keeps them as heard too`, async ({
        page,
    }) => {
        const scope = await write(page, row);
        await expect(heardWhereWritten(scope)).rejects.toThrow(
            whole(
                'Words under heard were written where a screen reader cannot hear them:\n' +
                    `${JSON.stringify(row.said ?? 'Saved.')}: ${row.reasons}`
            )
        );
    });

const HEARD: readonly Written[] = [
    {
        name: 'a line set with text while it is drawn as display contents',
        body: '<div class="line" role="log" style="display: contents"></div>',
        write: `document.querySelector('.line').textContent = 'Saved.';`,
    },
    {
        name: 'a run of text added to a line that already holds a hidden span',
        body: '<div class="line" role="log"><span hidden>Earlier.</span></div>',
        write: `document.querySelector('.line').append('Saved.');`,
    },
    {
        name: 'a span replaced by one with the same words before the frame that reads them',
        body: LINE,
        write: `const span = Object.assign(document.createElement('span'), { textContent: 'Saved.' }); requestAnimationFrame(() => span.replaceWith(Object.assign(document.createElement('span'), { textContent: 'Saved.' }))); document.querySelector('.line').append(span);`,
    },
    {
        name: 'a line whose words are taken out a frame after the frame that reads them',
        body: LINE,
        write: `const span = Object.assign(document.createElement('span'), { textContent: 'Saved.' }); requestAnimationFrame(() => requestAnimationFrame(() => span.remove())); document.querySelector('.line').append(span);`,
    },
    {
        name: 'a line behind a modal dialog closed in a later microtask of the task that writes it',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        setup: `document.querySelector('#ask').showModal();`,
        write: `${addSpan('document', '.line')} queueMicrotask(() => document.querySelector('#ask').close());`,
    },
    {
        name: 'an element added to the line with a hidden mark beside its words',
        body: LINE,
        write: `document.querySelector('.line').insertAdjacentHTML('beforeend', '<span><span aria-hidden="true">✓</span> Saved.</span>');`,
        said: '✓ Saved.',
    },
    {
        name: 'a line behind a modal dialog closed in the task that writes it',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        setup: `document.querySelector('#ask').showModal();`,
        write: `${addSpan('document', '.line')} document.querySelector('#ask').close();`,
    },
    {
        name: 'a line inside the open modal dialog',
        body: `<dialog id="ask">${LINE}</dialog>`,
        setup: `document.querySelector('#ask').showModal();`,
    },
    {
        name: 'a line in a shadow root inside the open modal dialog',
        body: '<dialog id="ask"><div id="host"></div></dialog>',
        setup: `${SHADOW_LINE('open')} document.querySelector('#ask').showModal();`,
        root: 'root',
    },
    {
        name: 'a line under aria-hidden false',
        body: `<div aria-hidden="false">${LINE}</div>`,
    },
    {
        name: 'a line outside a dialog opened by show',
        body: `${LINE}<dialog id="ask"><p>Save the notes?</p></dialog>`,
        setup: `document.querySelector('#ask').show();`,
    },
    {
        name: 'a line marked visibility visible inside a hidden ancestor',
        body: '<div style="visibility: hidden"><div class="line" role="log" style="visibility: visible"></div></div>',
    },
    {
        name: 'a line the kit hides from sight alone',
        body: '<div class="line dk-visually-hidden" role="log"></div>',
    },
    {
        name: 'a line drawn at no opacity',
        body: '<div class="line" role="log" style="opacity: 0"></div>',
    },
    {
        name: 'a line out of view under content-visibility auto',
        body: `<div style="height: 300vh"></div><div style="content-visibility: auto">${LINE}</div>`,
    },
];

for (const row of HEARD)
    test(`passes words written in ${row.name}`, async ({ page }) => {
        await heardWhereWritten(await write(page, row));
    });

test('passes a line outside an element shown full screen', async ({ page }) => {
    await page.setContent(
        '<!doctype html><html lang="en"><title>Line</title>' +
            `<div id="stage"><button type="button" id="go">Full screen</button></div>${LINE}</html>`
    );
    await page.evaluate(() => {
        document.querySelector('#go')?.addEventListener('click', () => {
            Object.assign(window, { shown: document.querySelector('#stage')?.requestFullscreen() });
        });
    });
    await page.locator('#go').click();
    // A refusal rejects here with the browser's own error.
    await page.evaluate(() => (window as unknown as { shown: Promise<void> }).shown);
    expect(await page.evaluate(() => document.querySelector(':modal')?.id)).toBe('stage');
    await page.evaluate(hearing('.line', { judge: true }));
    await page.evaluate(addSpan('document', '.line'));
    await expect.poll(() => heard(page)).toEqual(['Saved.']);
    await heardWhereWritten(page);
});

test('passes an inert line emptied, which says nothing', async ({ page }) => {
    await page.setContent(
        '<!doctype html><html lang="en"><title>Line</title>' +
            '<div inert><div class="line" role="log"><span>Saved.</span></div></div></html>'
    );
    await page.evaluate(hearing('.line', { empties: true, judge: true }));
    await page.evaluate(() => document.querySelector('.line span')?.remove());
    await expect.poll(() => heard(page)).toEqual(['']);
    await heardWhereWritten(page);
});

test('fails where the clock stands still and no frame has judged the words', async ({ page }) => {
    await stillClock(page.clock);
    await page.setContent('<!doctype html><html lang="en"><title>Line</title>' + LINE + '</html>');
    await page.evaluate(hearing('.line', { judge: true }));
    await page.evaluate(addSpan('document', '.line'));
    await expect.poll(() => heard(page)).toEqual(['Saved.']);
    await expect(heardWhereWritten(page)).rejects.toThrow(
        whole('Words under heard still wait to be judged, step the clock past a frame.')
    );
});

test('fails where the page draws no frame while its clock runs', async ({ page }) => {
    await page.setContent('<!doctype html><html lang="en"><title>Line</title>' + LINE + '</html>');
    await page.evaluate(hearing('.line', { judge: true }));
    // A page out of sight draws no frame, which a frame request that never calls back stands for.
    await page.evaluate(() => {
        window.requestAnimationFrame = () => 0;
    });
    await page.evaluate(addSpan('document', '.line'));
    await expect.poll(() => heard(page)).toEqual(['Saved.']);
    await expect(heardWhereWritten(page)).rejects.toThrow(
        whole('Words under heard still wait to be judged, step the clock past a frame.')
    );
});

test('keeps words written in a frame of another origin as not read', async ({ page }) => {
    await page.route('https://kit.test/**', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body:
                '<!doctype html><html lang="en"><title>Line</title>' +
                '<iframe title="Notes" src="https://other.test/"></iframe></html>',
        })
    );
    await page.route('https://other.test/**', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><html lang="en"><title>Notes</title>${LINE}</html>`,
        })
    );
    await page.goto('https://kit.test/');
    const frame = page.frame({ url: 'https://other.test/' });
    if (!frame) throw new Error('expected the frame');
    await frame.evaluate(hearing('.line', { judge: true }));
    await frame.evaluate(addSpan('document', '.line'));
    await expect
        .poll(() => frame.evaluate(() => (window as unknown as { heard: string[] }).heard))
        .toEqual(['Saved.']);
    await expect(heardWhereWritten(frame)).rejects.toThrow(
        whole(
            'Words under heard were written where a screen reader cannot hear them:\n' +
                '"Saved.": not read, cross-origin frame'
        )
    );
});

test('fails where the hear under the name given was not asked to judge', async ({ page }) => {
    await page.setContent('<!doctype html><html lang="en"><title>Line</title>' + LINE + '</html>');
    await page.evaluate(hear, { line: '.line' });
    await page.evaluate(hearing('.line', { into: 'written' }));
    await page.evaluate(addSpan('document', '.line'));
    await expect.poll(() => heard(page)).toEqual(['Saved.']);
    await expect(heardWhereWritten(page)).rejects.toThrow(
        whole('The hear under heard keeps no judgment, since it was not given judge.')
    );
    await expect(heardWhereWritten(page, 'written')).rejects.toThrow(
        whole('The hear under written keeps no judgment, since it was not given judge.')
    );
});

test('fails where no hear keeps a record under the name given', async ({ page }) => {
    await page.setContent('<!doctype html><html lang="en"><title>Line</title>' + LINE + '</html>');
    await page.evaluate(hearing('.line'));
    await expect(heardWhereWritten(page, 'herd')).rejects.toThrow(
        'No hear keeps a record under herd.'
    );
});
