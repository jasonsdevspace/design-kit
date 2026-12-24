import { expect, type Locator, type Page, test } from '@playwright/test';
import { renderToStaticMarkup } from 'react-dom/server';

import { InputField, StepperField, Toast } from '../src/react.js';
import { bundle } from './bundle.js';
import { frames, ORIGIN, servePage, tabKey } from './page.js';

/*
 * Every place focus can be, against every piece that reads it. Each row is a place, built by
 * grid-page.tsx: the page, a frame of the page's origin, a frame of another origin, an open and a
 * closed shadow root, a frame inside an open shadow root, an open shadow root inside a frame, a
 * frame whose next page has not arrived, a frame that has loaded its next page, and a frame the page
 * takes away. Each column is a piece or
 * a focus request. One that remembers where focus was, as a dialog and a toast do, is drawn on the
 * page, and one that reads focus inside itself, as a stepper or a grid of cells does, is drawn in
 * the place. A column puts focus on a control in the place, the place's frame goes on to its next
 * page where it has one, and the piece acts. Each square states where focus should end, or what the
 * piece should do, a square that cannot be drawn is left out with its row saying why, and a square
 * that fails gives the wrong answer its cause predicts. A square whose answer is a move polls for
 * it, and every square reads its answer again some frames later, and once more past the time a move
 * is watched for, in real time where focus stays and by the page's clock where it moves, so a move
 * that lands late fails.
 */

/**
 * A place focus can be: the name grid-page.tsx builds it by, the words a test reads, and the path
 * focus in it is read by, through the frames and shadow hosts that hold it.
 */
const ROWS = [
    ['page', 'on the page', ''],
    ['frame', "in a frame of the page's origin", 'f/'],
    ['other', 'in a frame of another origin', 'x/'],
    ['open', 'in an open shadow root', 'host/'],
    ['closed', 'in a closed shadow root', 'host/'],
    ['frame in shadow', 'in a frame inside an open shadow root', 'host/fs/'],
    ['shadow in frame', 'in an open shadow root inside a frame', 'sf/host/'],
    ['loading', 'in a frame whose next page has not arrived', 'fl/'],
    ['arrived', 'in a frame that has loaded its next page', 'fa/'],
    ['removed', 'in a frame the page takes away', 'fr/'],
] as const;

type Row = (typeof ROWS)[number][0];

const TOAST = renderToStaticMarkup(<Toast />);

const BODY =
    '<main tabindex="-1" data-name="main"><h1>Focus</h1><button type="button" id="go" data-name="go">Go</button>' +
    '<h2 id="view" tabindex="-1" data-name="view">The view</h2>' +
    '<div id="place"></div><div class="line" role="log" aria-relevant="additions"></div></main>' +
    TOAST +
    '<dialog class="dk-dialog" id="ask" aria-labelledby="ask-title"><h2 class="dk-dialog-title" id="ask-title">Save the notes?</h2>' +
    '<form method="dialog" class="dk-dialog-actions"><button type="submit" class="dk-button">Keep editing</button></form></dialog>';

const PANEL =
    '<button type="button" class="dk-button" data-name="opener" aria-expanded="false" aria-controls="tips">Tips</button>' +
    '<div class="dk-panel" id="tips" hidden><p class="dk-panel-title">Tips</p><p><a href="#deal" data-name="link">How to deal</a></p></div>';

const STEPPER = renderToStaticMarkup(
    <StepperField id="seats" label="Seats" min={0} max={10} defaultValue={5} />
);

const FORM = renderToStaticMarkup(
    <form noValidate>
        <InputField id="seat" label="Seat" required />
        <button type="submit" data-name="save">
            Save
        </button>
    </form>
);

const CELLS =
    '<div data-name="cells" role="group" aria-label="Cells">' +
    '<button type="button" data-name="one">1</button><button type="button" data-name="two">2</button>' +
    '<button type="button" data-name="three">3</button></div>';

const ROUNDS = 8;

/**
 * A table whose pinned column is wider than the room its frame keeps for it, so a link the frame
 * cuts under the column is one the browser counts as in view, and its rounds 5 and 6 are links
 * named first and second.
 */
const TABLE = `<style>.dk-table-scroll { --dk-table-pinned-size: 3rem; }</style>
<div style="inline-size: 280px"><p class="dk-table-title" id="scores">Scores</p>
<div class="dk-table-scroll" role="region" aria-labelledby="scores" tabindex="0">
<table class="dk-table dk-table-pinned" aria-labelledby="scores">
<thead><tr><th scope="col">Player</th>${Array.from(
    { length: ROUNDS },
    (_, round) => `<th scope="col">Round ${String(round + 1)}</th>`
).join('')}</tr></thead>
<tbody><tr><th scope="row">Annabelle-Ruth</th>${Array.from({ length: ROUNDS }, (_, round) => {
    const name = ({ 4: 'first', 5: 'second' } as Readonly<Record<number, string>>)[round];
    return `<td><a href="#r${String(round)}"${name ? ` data-name="${name}"` : ''}>Edit&nbsp;round&nbsp;${String(round + 1)}</a></td>`;
}).join('')}</tr></tbody></table></div></div>`;

const THEME = `<div class="dk-strip-tools"><div class="dk-theme-switch" hidden><span class="dk-theme-switch-name" id="theme-name">Theme</span>
<button type="button" class="dk-theme-switch-button" id="theme-button" aria-labelledby="theme-name theme-button" aria-expanded="false" aria-controls="theme-choices">System</button>
<div class="dk-theme-switch-choices" id="theme-choices" role="radiogroup" aria-labelledby="theme-name">${[
    'system',
    'light',
    'dark',
]
    .map(
        (value) =>
            `<label class="dk-theme-switch-choice"><input type="radio" name="theme" value="${value}"><span>${value}</span></label>`
    )
    .join('')}</div></div></div>`;

/** The page of another origin a place holds. */
const OTHER: Readonly<Record<string, string>> = {
    '/x': '<!doctype html><title>X</title><button type="button" data-name="c">Here</button><input data-name="typed" aria-label="Typed">',
};
const NEXT = '<!doctype html><html lang="en"><title>Next</title><p>The next page.</p></html>';

let script = '';
test.beforeAll(async () => {
    test.setTimeout(120_000);
    script = await bundle('grid-page.tsx');
});

/**
 * Calls a method of the page module's grid, which must have it, as a square's act where acting is
 * set, so the frames its move takes are counted from the call.
 */
const call = (page: Page, method: string, argument?: string, acting = false): Promise<unknown> =>
    page.evaluate(
        async ([name, given, act]) => {
            if (act) window.acted();
            const grid = (window as unknown as { grid: Record<string, unknown> }).grid;
            const found = grid[name];
            if (typeof found !== 'function') throw new Error(`the grid has no ${name}`);
            return await (found as (value?: string) => unknown)(given);
        },
        [method, argument, acting] as const
    );

/** Calls a method of the page module's grid as a square's act. */
const actBy = (page: Page, method: string, argument?: string): Promise<unknown> =>
    call(page, method, argument, true);

/**
 * Puts a clock on the page that a square can run forward, and that keeps pace with real time until
 * then. It is called before the page opens. The browser's own frames are put back over the clock's
 * stand-in for them, so a piece runs on the frames the page draws and a move is counted in the same
 * ones. The stand-in fires by a timer, faster than a slow page draws, and makes up every frame a
 * stopped process missed.
 */
const clocked = async (page: Page): Promise<void> => {
    const context = page.context();
    await context.addInitScript(() => {
        window.ownFrames = {
            requestAnimationFrame: window.requestAnimationFrame.bind(window),
            cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
        };
    });
    await page.clock.install();
    await context.addInitScript(() => {
        Object.assign(window, window.ownFrames);
    });
};

/** Opens the page and builds the place the row names. */
const open = async (page: Page, row: Row): Promise<void> => {
    await servePage(page, { title: 'Focus', body: BODY, script });
    await page.route('https://other.test/**', (route) =>
        route.fulfill({
            body: OTHER[new URL(route.request().url()).pathname] ?? '',
            contentType: 'text/html',
        })
    );
    await page.route(`${ORIGIN}/next`, (route) =>
        route.fulfill({ body: NEXT, contentType: 'text/html' })
    );
    // The page a frame goes on to that never arrives, so the frame is still loading as it acts.
    await page.route(`${ORIGIN}/held`, () => undefined);
    await page.waitForFunction(() => 'grid' in window);
    await call(page, 'build', row);
};

/** The element named in the place, where Playwright can find it, and null in a closed root. */
const located = (page: Page, row: Row, name: string): Locator | null => {
    const named = `[data-name="${name}"]`;
    switch (row) {
        case 'page':
            return page.locator(`#place ${named}`);
        case 'frame':
            return page.frameLocator('iframe[name="f"]').locator(named);
        case 'other':
            return page.frameLocator('iframe[name="x"]').locator(named);
        case 'open':
            return page.locator('#host').locator(named);
        case 'closed':
            return null;
        case 'frame in shadow':
            return page.frameLocator('iframe[name="fs"]').locator(named);
        case 'shadow in frame':
            return page.frameLocator('iframe[name="sf"]').locator(named);
        case 'loading':
            return page.frameLocator('iframe[name="fl"]').locator(named);
        case 'arrived':
            return page.frameLocator('iframe[name="fa"]').locator(named);
        case 'removed':
            return page.frameLocator('iframe[name="fr"]').locator(named);
    }
};

/** Where focus is in one document, as a path, or the frame of another origin it is inside. */
const walk = (): { readonly path: readonly string[]; readonly into?: string } => {
    let closed: WeakMap<Element, ShadowRoot> | undefined;
    try {
        closed = (top as unknown as { closedRoots?: WeakMap<Element, ShadowRoot> }).closedRoots;
    } catch {
        closed = undefined;
    }
    const path: string[] = [];
    let at: Element | null = document.activeElement;
    for (;;) {
        if (!at) return { path: [...path, 'nothing'] };
        const named = at as HTMLElement;
        const name = named.dataset['name'] ?? (named.id || named.tagName.toLowerCase());
        if (at.tagName === 'IFRAME') {
            const frame = at as HTMLIFrameElement;
            const doc = frame.contentDocument;
            if (!doc) return { path, into: frame.name };
            path.push(frame.name);
            const inner = doc.activeElement;
            if (!inner || inner === doc.body) return { path };
            at = inner;
            continue;
        }
        const root = at.shadowRoot ?? closed?.get(at);
        if (root?.activeElement) {
            path.push(name);
            at = root.activeElement;
            continue;
        }
        return { path: [...path, name] };
    }
};

/**
 * Where focus is, as the path of frames and shadow hosts that hold it and the element's data-name or
 * id, such as `f/c`, followed into a frame of another origin by its own document. A frame focused
 * with nothing in it reads as the frame's path, and the page's body as `body`.
 */
const where = async (page: Page): Promise<string> => {
    let frame = page.mainFrame();
    const path: string[] = [];
    for (;;) {
        const found = await frame.evaluate(walk);
        if (found.into === undefined) {
            // A frame of another origin with nothing focused in it reads as the frame.
            if (path.length > 0 && found.path.join('/') === 'body') return path.join('/');
            return [...path, ...found.path].join('/');
        }
        const into = found.into;
        path.push(...found.path, into);
        const child = frame.childFrames().find((each) => each.name() === into);
        if (!child) return path.join('/');
        frame = child;
    }
};

/** What a column works with: the page, its row, the engine and the path names take in the place. */
type Square = {
    readonly page: Page;
    readonly row: Row;
    readonly browserName: string;
    /** A name in the place, with the path focus there is read by. */
    readonly at: (name: string) => string;
};

/** Focuses the element named in the place and finds focus there. */
const focusOn = async ({ page, row, at }: Square, name: string): Promise<void> => {
    const found = located(page, row, name);
    if (found) await found.focus();
    else
        await page.evaluate((given) => {
            (window as unknown as { grid: { named: (n: string) => HTMLElement } }).grid
                .named(given)
                .focus();
        }, name);
    await expect.poll(() => where(page), `focus on ${name}`).toBe(at(name));
};

/** Presses the element named in the place by pointer. */
const clickOn = async ({ page, row }: Square, name: string): Promise<void> => {
    const found = located(page, row, name);
    if (found) {
        await found.click();
        return;
    }
    const { x, y } = (await call(page, 'point', name)) as { x: number; y: number };
    await page.mouse.click(x, y);
};

/** Waits until the element named is drawn in the place. */
const drawn = (page: Page, name: string): Promise<unknown> =>
    page.waitForFunction(
        (given) => (window as unknown as { grid: { has: (n: string) => boolean } }).grid.has(given),
        name
    );

type Key =
    | 'dialog'
    | 'dialogGone'
    | 'panel'
    | 'toast'
    | 'readOnly'
    | 'takeDown'
    | 'form'
    | 'cells'
    | 'table'
    | 'theme'
    | 'moveFocus'
    | 'arrival'
    | 'press'
    | 'focusAfterDraw'
    | 'arrivalHook'
    | 'refusalHook'
    | 'rovingHook';

/** What reads focus, how a square runs it, and what it should give. */
type Column = {
    readonly name: string;
    /** The column's short name, as a square's answer or failure is listed by. */
    readonly key: Key;
    /** Drawn in the place, so a place the page cannot draw in cannot hold it. */
    readonly inPlace: boolean;
    /** Reaches into the place from the page, so a place the page cannot draw in skips it too. */
    readonly reaches?: true;
    /** Draws the piece and puts focus where the square starts, before the frame goes on. */
    readonly start: (square: Square) => Promise<void>;
    /** What the piece or the visitor does once the frame has gone on. */
    readonly act: (square: Square) => Promise<void>;
    /** What the square gives once the piece has acted, where focus is unless given. */
    readonly read?: (square: Square) => Promise<string>;
    readonly expected: (square: Square) => string;
};

const COLUMNS: readonly Column[] = [
    {
        name: "a dialog hands focus back to the control it was opened from, not the browser's",
        key: 'dialog',
        inPlace: false,
        start: async (square) => {
            await focusOn(square, 'c');
            // Opened from the field while focus is on the button, so only the kit hands it back.
            await call(square.page, 'ask');
            await expect(square.page.locator('#ask')).toBeVisible();
        },
        act: async ({ page }) => {
            await page.keyboard.press('Escape');
            await expect(page.locator('#ask')).toBeHidden();
        },
        expected: ({ at }) => at('typed'),
    },
    {
        name: 'a dialog whose opener the page removes hands focus to the main content',
        key: 'dialogGone',
        inPlace: false,
        // The page reaches into the place to remove the opener, so the place is one it can draw in.
        reaches: true,
        start: async (square) => {
            // Opened from the field that has focus, which the page then removes.
            await focusOn(square, 'typed');
            await call(square.page, 'ask');
            await expect(square.page.locator('#ask')).toBeVisible();
        },
        act: async ({ page }) => {
            // The page removes the opener first, and the count starts at the key that follows.
            await call(page, 'remove', 'typed');
            await page.keyboard.press('Escape');
            await expect(page.locator('#ask')).toBeHidden();
        },
        expected: () => 'main',
    },
    {
        name: 'a panel hands focus back to its button',
        key: 'panel',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'panel', PANEL);
            await clickOn(square, 'opener');
            // A press opens the panel in its own task, so the panel is polled for.
            await expect
                .poll(() => call(square.page, 'opened'), 'the panel opens from its button')
                .toBe(true);
            await focusOn(square, 'link');
        },
        act: async ({ page }) => {
            await page.keyboard.press('Escape');
        },
        expected: ({ at }) => at('opener'),
    },
    {
        name: 'a toast hands focus back',
        key: 'toast',
        inPlace: false,
        start: async (square) => {
            const { page } = square;
            await focusOn(square, 'c');
            await call(page, 'show');
            await expect(page.locator('.dk-toast-message')).toHaveText('Round 3 saved.');
            await page.locator('.dk-toast-action').focus();
            await expect(page.locator('.dk-toast-action')).toBeFocused();
        },
        act: async ({ page }) => {
            await page.keyboard.press('Enter');
            await expect(page.locator('.dk-toast-message')).toHaveText('');
        },
        expected: ({ at }) => at('c'),
    },
    {
        name: 'a stepper going read only keeps focus on its button, marked off, and hides the other',
        key: 'readOnly',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'stepper', STEPPER);
            await focusOn(square, 'up');
        },
        act: async ({ page }) => {
            await actBy(page, 'readOnly');
        },
        read: async ({ page }) => `${await where(page)}, ${String(await call(page, 'marks'))}`,
        expected: ({ at }) => `${at('up')}, marked, down hidden`,
    },
    {
        name: 'a stepper being taken down hands focus to its box',
        key: 'takeDown',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'stepper', STEPPER);
            await focusOn(square, 'up');
        },
        act: async ({ page }) => {
            await actBy(page, 'takeDown');
        },
        expected: ({ at }) => at('box'),
    },
    {
        name: "a form's refusal focuses the field in error",
        key: 'form',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'form', FORM);
            await focusOn(square, 'save');
        },
        act: async ({ page }) => {
            await page.keyboard.press('Enter');
        },
        expected: ({ at }) => at('field'),
    },
    {
        name: 'a grid of cells moves focus by an arrow',
        key: 'cells',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'cells', CELLS);
            await focusOn(square, 'one');
        },
        act: async ({ page }) => {
            await page.keyboard.press('ArrowRight');
        },
        expected: ({ at }) => at('two'),
    },
    {
        name: 'a table brings a link the keyboard reaches out from under its pinned column',
        key: 'table',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'table', TABLE);
            await call(square.page, 'cut', 'first');
            await focusOn(square, 'second');
        },
        act: async ({ page, browserName }) => {
            await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        },
        read: async ({ page }) =>
            `${await where(page)}, ${String(await call(page, 'whole', 'first'))}`,
        expected: ({ at }) => `${at('first')}, whole`,
    },
    {
        name: "a theme switch's choices hand focus back to its button on Escape",
        key: 'theme',
        inPlace: true,
        start: async (square) => {
            // The switch shows its button, which opens its choices, in a strip under 20rem wide.
            await square.page.setViewportSize({ width: 300, height: 700 });
            await call(square.page, 'theme', THEME);
            // Opened by a key, since a press's lift inside a closed shadow root reaches the page as
            // one on its host, which closes the choices again in Safari as often as not.
            await focusOn(square, 'switch');
            await square.page.keyboard.press('Enter');
            // The choices open with focus on the chosen one, and the visitor moves to the next.
            await expect.poll(() => where(square.page)).toBe(square.at('system'));
            await focusOn(square, 'light');
        },
        act: async ({ page }) => {
            await page.keyboard.press('Escape');
        },
        expected: ({ at }) => at('switch'),
    },
    {
        name: 'moveFocus lands on a heading of the page',
        key: 'moveFocus',
        inPlace: false,
        start: async (square) => {
            await focusOn(square, 'c');
        },
        act: async ({ page }) => {
            await actBy(page, 'moveFocus');
        },
        expected: () => 'view',
    },
    {
        name: "focusOnArrival focuses the view's heading after a press",
        key: 'arrival',
        inPlace: false,
        start: async (square) => {
            await clickOn(square, 'c');
        },
        act: async ({ page }) => {
            await actBy(page, 'arrive');
        },
        expected: () => 'view',
    },
    {
        name: 'a press the visitor moves on from leaves focus in the field they went to',
        key: 'press',
        inPlace: false,
        start: async (square) => {
            await square.page.locator('#go').click();
            await clickOn(square, 'typed');
            await expect.poll(() => where(square.page)).toBe(square.at('typed'));
        },
        act: async ({ page }) => {
            await actBy(page, 'arrive');
        },
        expected: ({ at }) => at('typed'),
    },
    {
        name: 'useFocusAfterDraw lands on the control it asks for',
        key: 'focusAfterDraw',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'hooks');
            await drawn(square.page, 'ask');
            await focusOn(square, 'ask');
        },
        act: async ({ page }) => {
            await page.keyboard.press('Enter');
        },
        expected: ({ at }) => at('target'),
    },
    {
        name: "useArrivalFocus focuses the view's heading after a press",
        key: 'arrivalHook',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'round');
            await drawn(square.page, 'next');
        },
        act: async (square) => {
            await clickOn(square, 'next');
        },
        expected: ({ at }) => at('heading'),
    },
    {
        name: 'useFormRefusal focuses the field in error',
        key: 'refusalHook',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'seat');
            await drawn(square.page, 'save');
            await focusOn(square, 'save');
        },
        act: async ({ page }) => {
            await page.keyboard.press('Enter');
        },
        expected: ({ at }) => at('field'),
    },
    {
        name: 'useRoving moves focus by an arrow',
        key: 'rovingHook',
        inPlace: true,
        start: async (square) => {
            await call(square.page, 'roving');
            await drawn(square.page, 'one');
            await focusOn(square, 'one');
        },
        act: async ({ page }) => {
            await page.keyboard.press('ArrowRight');
        },
        expected: ({ at }) => at('two'),
    },
];

type Engine = 'chromium' | 'firefox' | 'webkit';

/** Something said of a square in every engine, or in the engines named. */
type ByEngine = string | Readonly<Partial<Record<Engine, string>>>;

const inEngine = (said: ByEngine | undefined, engine: string): string | undefined =>
    typeof said === 'string' ? said : said?.[engine as Engine];

/** Something said of squares apart from their column, by row and then by column. */
type Squares<Said> = Readonly<Partial<Record<Row, Readonly<Partial<Record<Key, Said>>>>>>;

/**
 * Squares whose right answer differs from their column's. A frame of another origin is as near as
 * the page can hand focus back to inside one, and Firefox will not focus one from a key, so a toast
 * dismissed by Enter goes on to the main content. A press inside a frame that holds no piece, of
 * another origin or of the page's, is never heard, so the view takes no focus for it, and focus
 * stays where the press left it, on the frame in Safari, which leaves focus off a button a pointer
 * presses. A frame that has loaded its next page is as near as the page can hand focus back to once
 * the control is gone.
 */
const ANSWERS: Squares<ByEngine> = {
    other: {
        dialog: 'x',
        toast: { chromium: 'x', webkit: 'x', firefox: 'main' },
        arrival: { chromium: 'x/c', firefox: 'x/c', webkit: 'x' },
    },
    arrived: { dialog: 'fa', toast: 'fa', press: 'fa', arrival: 'fa' },
    // The visitor's field went with the frame, and no press stands, so focus stays where it fell.
    removed: { dialog: 'main', toast: 'main', press: 'body', arrival: 'body' },
    // A frame the opener sat in is nearer than the main content while it is still on the page.
    frame: { dialogGone: 'f', arrival: { chromium: 'f/c', firefox: 'f/c', webkit: 'f' } },
    'frame in shadow': {
        dialogGone: 'host/fs',
        arrival: { chromium: 'host/fs/c', firefox: 'host/fs/c', webkit: 'host/fs' },
    },
    'shadow in frame': {
        dialogGone: 'sf',
        arrival: { chromium: 'sf/host/c', firefox: 'sf/host/c', webkit: 'sf' },
    },
    loading: { dialogGone: 'fl', arrival: { chromium: 'fl/c', firefox: 'fl/c', webkit: 'fl' } },
};

/** Why a piece cannot be drawn in a place, for a column drawn in it. */
const UNDRAWN: Readonly<Partial<Record<Row, string>>> = {
    other: 'The page cannot draw a piece inside a frame of another origin.',
    arrived: 'A piece drawn in a frame goes with the page the frame leaves.',
    removed: 'A piece drawn in a frame goes with the frame the page takes away.',
};

/** Record 19's limit: focus inside a closed shadow root reads as its host to the page. */
const CLOSED_HOST =
    'Focus inside a closed shadow root reads as its host, which takes no focus, so a toast on the page has nothing there to hand focus back to.';

/** The same limit, for a press. */
const CLOSED_PRESS =
    'The first press inside a closed shadow root the kit has not read focus in reaches the page as a press on its host, which is no control.';

/** A square that fails: the wrong answer its cause gives, and the cause. */
type Failing = { readonly gives: ByEngine; readonly because: string };

/**
 * Squares that fail, each with the wrong answer its cause gives and the cause, a limit record 19
 * names or a read that stops short of where focus is. A square that gives another answer fails the
 * run, the right one included, so the list is always the grid's state.
 */
const FAILING: Squares<Failing> = {
    closed: {
        toast: { gives: 'main', because: CLOSED_HOST },
        arrival: {
            gives: { chromium: 'host/c', firefox: 'host/c', webkit: 'main' },
            because: CLOSED_PRESS,
        },
    },
};

/**
 * Whether a column's square can run in a place, drawn there or reaching into it from the page,
 * which a place with a reason in `UNDRAWN` cannot.
 */
const runs = (column: Column, row: Row): boolean =>
    UNDRAWN[row] === undefined || (!column.inPlace && column.reaches !== true);

/**
 * Squares held out of an engine's blocking run while they are flaky there, each tagged for that
 * engine's quarantine, which CI runs in a job that reports and does not block, unchanged otherwise.
 */
const QUARANTINED: Squares<`@quarantine-${Engine}`> = {};

/**
 * How long a square goes on before it reads focus for the last time, so a move held for a second,
 * which a keyboard user notices, fails. A square whose answer is that focus stays put waits it in
 * real time, so a move that comes by a transition or a change of layout fails as one by a timer
 * does. One whose answer is a move runs the page's clock forward by it, since a real wait there too
 * would make the file far longer.
 */
const MOVE_WITHIN = 1000;

/**
 * How many of the page's frames a square's answer that is a move may take to land, counted from
 * the act reaching the page to the last change of focus. A hand-back lands within a few frames, and
 * one a timer holds for over half a second fails. Frames are counted in the page, not the runner's
 * milliseconds, since a runner that stops the page's process for a moment delays a read past any
 * deadline while no frame passes. They are counted from the act's key, press or call as the page
 * receives it, not from when the runner set out to send it, since the page goes on drawing while a
 * busy runner takes a second to send the key, which counted sixty frames against a move that took
 * none.
 */
const MOVE_FRAMES = 30;

/**
 * How long a square's answer that is a move is polled for in the runner's time, a bound on a runner
 * that stops the page's process for a moment, not on the kit, which `MOVE_FRAMES` holds.
 */
const MOVE_POLLED = 5000;

declare global {
    interface Window {
        /** The browser's own frame request and its cancel, kept while a clock is put on the page. */
        ownFrames: Pick<Window, 'requestAnimationFrame' | 'cancelAnimationFrame'>;
        /** The page's frames since the square began counting. */
        drawnSince: number;
        /** The frame count when the square's act reached the page, or null before it did. */
        actedAt: number | null;
        /** The frames from the act to the last change of focus since, or null before one. */
        tookFrames: number | null;
        /** Notes that the act has reached the page, as a key, a press or a call, the first time. */
        acted: () => void;
        /** The counter's next frame, so counting again replaces it. */
        counting: number;
    }
}

/**
 * Counts the page's frames from now, from one counter however often it is asked, notes the count as
 * the act first reaches the page, and keeps the frames from the act at each change of focus after
 * it, in the page, in every frame of its origin and in every shadow root, since key and press
 * events cross out of shadow roots and focus moving within one does not. The act is noted once, so
 * a later event of the same act, such as the click a press makes as it lifts, cannot move the start
 * past frames a move was held for.
 */
const countFrames = (): void => {
    cancelAnimationFrame(window.counting);
    window.drawnSince = 0;
    window.actedAt = null;
    window.tookFrames = null;
    window.acted = () => {
        window.actedAt ??= window.drawnSince;
    };
    const tick = () => {
        window.drawnSince += 1;
        window.counting = requestAnimationFrame(tick);
    };
    window.counting = requestAnimationFrame(tick);
    const moved = () => {
        if (window.actedAt !== null) window.tookFrames = window.drawnSince - window.actedAt;
    };
    // Focus that moves within one shadow root reaches no further out than the root, and a frame
    // inside a shadow root is left out of its page's `frames`, so every root is walked, the closed
    // ones the grid page keeps included, and heard on its own.
    let closed: WeakMap<Element, ShadowRoot> | undefined;
    try {
        closed = (top as unknown as { closedRoots?: WeakMap<Element, ShadowRoot> }).closedRoots;
    } catch {
        closed = undefined;
    }
    const listen = (view: Window): void => {
        try {
            view.document.addEventListener('keydown', window.acted, true);
            view.document.addEventListener('pointerdown', window.acted, true);
            hear(view.document);
        } catch {
            // A frame of another origin keeps its document to itself, and its own frames still
            // follow.
            for (let index = 0; index < view.frames.length; index += 1) {
                const child = view.frames[index];
                if (child) listen(child);
            }
        }
    };
    const hear = (root: Document | ShadowRoot): void => {
        root.addEventListener('focusin', moved, true);
        root.addEventListener('focusout', moved, true);
        for (const element of Array.from(root.querySelectorAll('*'))) {
            const shadow = element.shadowRoot ?? closed?.get(element);
            if (shadow) hear(shadow);
            if (element.tagName === 'IFRAME') {
                const child = (element as HTMLIFrameElement).contentWindow;
                if (child) listen(child);
            }
        }
    };
    listen(window);
};

/**
 * The frames a move took: from the act to the last change of focus, or to now where focus moved
 * only inside a frame of another origin, which the page hears nothing of, counted from the start
 * where the act was a key or a press inside that frame.
 */
const framesMoved = (): number => window.tookFrames ?? window.drawnSince - (window.actedAt ?? 0);

/**
 * Passes only where the answer a move gave is still the answer once the page's clock has run past
 * the time a second move is watched for. The clock runs timers alone and draws nothing, so two of
 * the browser's frames follow, for an observer to report what a timer changed.
 */
const staysMoved = async (page: Page, read: () => Promise<string>, want: string): Promise<void> => {
    await page.clock.runFor(MOVE_WITHIN);
    await frames(page);
    expect(await read(), 'where focus stays after a move').toBe(want);
};

for (const [row, words, path] of ROWS) {
    test.describe(`with focus ${words}`, () => {
        test('can draw in the place once its frame has gone on, unless it gives the reason it cannot', async ({
            page,
        }) => {
            await open(page, row);
            await call(page, 'leave');
            expect(await call(page, 'draws'), UNDRAWN[row] ?? 'no reason given').toBe(
                UNDRAWN[row] === undefined
            );
        });

        // The first square a worker runs counts the worker's first page in a fresh browser in its
        // time, which in a WebKit shard on a Mac runner reads as several seconds where a square
        // takes under one. The page's build in the beforeAll is counted in no square's time.
        for (const column of COLUMNS.filter((each) => runs(each, row))) {
            const tag = QUARANTINED[row]?.[column.key];
            test(column.name, tag === undefined ? {} : { tag }, async ({ page, browserName }) => {
                const square: Square = { page, row, browserName, at: (name) => `${path}${name}` };
                const failing = FAILING[row]?.[column.key];
                const gives = inEngine(failing?.gives, browserName);
                if (failing && gives !== undefined)
                    test.info().annotations.push({ type: 'fails', description: failing.because });
                const want =
                    gives ??
                    inEngine(ANSWERS[row]?.[column.key], browserName) ??
                    column.expected(square);
                const read = () => (column.read ? column.read(square) : where(page));
                await clocked(page);
                await open(page, row);
                await column.start(square);
                await call(page, 'leave');
                const before = await read();
                await page.evaluate(countFrames);
                await column.act(square);
                // A move is polled for and held to the frames it took to land, as the page counted
                // them, and either way the answer is read again after time enough for a move that
                // lands late, so a second move away from it fails too.
                if (before !== want) {
                    await expect
                        .poll(read, {
                            message: 'where focus lands',
                            timeout: MOVE_POLLED,
                            intervals: [50, 100, 200],
                        })
                        .toBe(want);
                    expect(
                        await page.evaluate(framesMoved),
                        'frames before focus lands'
                    ).toBeLessThanOrEqual(MOVE_FRAMES);
                }
                await frames(page, 10);
                expect(await read(), 'where focus stays').toBe(want);
                // An answer that is that focus stays put holds for as long as a move is given, so a
                // move a timer holds past the frames fails too.
                if (before === want) {
                    await page.waitForTimeout(MOVE_WITHIN);
                    expect(await read(), 'where focus stays after a while').toBe(want);
                } else await staysMoved(page, read, want);
            });
        }
    });
}

for (const by of ['a timer', 'an observer a timer makes'] as const)
    test(`fails a second move half a second after the right one, by ${by}`, async ({
        page,
        browserName,
    }) => {
        const square: Square = { page, row: 'page', browserName, at: (name) => name };
        await clocked(page);
        await open(page, 'page');
        await call(page, 'cells', CELLS);
        await focusOn(square, 'one');
        await page.keyboard.press('ArrowRight');
        await expect.poll(() => where(page)).toBe('two');
        // The page has drawn the first move, as in a square, so no frame still to come
        // brings the observer's report early.
        await frames(page, 10);
        await page.evaluate(
            ([late, observed]) => {
                const { grid } = window as unknown as {
                    grid: { named: (n: string) => HTMLElement };
                };
                const move = () => {
                    grid.named('three').focus();
                };
                setTimeout(() => {
                    if (observed) new ResizeObserver(move).observe(grid.named('three'));
                    else move();
                }, late);
            },
            [MOVE_WITHIN / 2, by !== 'a timer'] as const
        );
        await expect(staysMoved(page, () => where(page), 'two')).rejects.toThrow(
            'where focus stays after a move'
        );
    });

/** The frames a test's own move is held for, more than a move may take. */
const HELD_FRAMES = 40;

test('counts a move held for its frames on a page with a clock that is slow to draw', async ({
    page,
    browserName,
}) => {
    const square: Square = { page, row: 'page', browserName, at: (name) => name };
    // A page that draws half as often, so a piece on the clock's stand-in for frames would move
    // before the frames drawn counted against it.
    await page.context().addInitScript(() => {
        const request = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (then) => request(() => request(then));
    });
    await clocked(page);
    await open(page, 'page');
    await call(page, 'cells', CELLS);
    await focusOn(square, 'one');
    await page.evaluate((held) => {
        const { grid } = window as unknown as { grid: { named: (n: string) => HTMLElement } };
        const hold = (left: number) => {
            if (left === 0) grid.named('three').focus();
            else
                requestAnimationFrame(() => {
                    hold(left - 1);
                });
        };
        grid.named('one').addEventListener('keydown', () => {
            hold(held);
        });
    }, HELD_FRAMES);
    await page.evaluate(countFrames);
    await page.keyboard.press('x');
    await expect.poll(() => where(page)).toBe('three');
    expect(await page.evaluate(framesMoved)).toBeGreaterThan(MOVE_FRAMES);
});

// The two places a frame and a shadow root nest in, each way round, where the page reaches a frame
// by `window.frames` in one and only through the shadow root in the other.
for (const row of ['shadow in frame', 'frame in shadow'] as const) {
    const path = ROWS.find(([name]) => name === row)?.[2] ?? '';
    test.describe(`the frames a move is held to, with focus ${row === 'shadow in frame' ? 'in an open shadow root inside a frame' : 'in a frame inside an open shadow root'}`, () => {
        const square = (page: Page, browserName: string): Square => ({
            page,
            row,
            browserName,
            at: (name) => `${path}${name}`,
        });

        test('are counted from the key as the page receives it, so a runner slow to send it adds none', async ({
            page,
            browserName,
        }) => {
            const place = square(page, browserName);
            await open(page, row);
            await call(page, 'cells', CELLS);
            await focusOn(place, 'one');
            await page.evaluate(countFrames);
            // The runner stands still for a second before it sends the key, as a busy CI runner
            // did, while the page goes on drawing.
            await page.waitForTimeout(1000);
            await page.keyboard.press('ArrowRight');
            await expect.poll(() => where(page)).toBe(place.at('two'));
            expect(await page.evaluate(framesMoved)).toBeLessThanOrEqual(MOVE_FRAMES);
        });

        test('still count the frames a move is held for after a key the runner was slow to send', async ({
            page,
            browserName,
        }) => {
            const place = square(page, browserName);
            await open(page, row);
            await call(page, 'cells', CELLS);
            await focusOn(place, 'one');
            // A key the cells leave alone, whose move is held for its frames.
            await page.evaluate((held) => {
                const grid = (window as unknown as { grid: { named: (n: string) => HTMLElement } })
                    .grid;
                const one = grid.named('one');
                one.addEventListener('keydown', () => {
                    const hold = (left: number) => {
                        if (left === 0) grid.named('three').focus();
                        else
                            requestAnimationFrame(() => {
                                hold(left - 1);
                            });
                    };
                    hold(held);
                });
            }, HELD_FRAMES);
            await page.evaluate(countFrames);
            await page.waitForTimeout(1000);
            await page.keyboard.press('x');
            await expect.poll(() => where(page)).toBe(place.at('three'));
            // Past the limit by the frames the move was held for, and short of the frames the
            // runner stood still for, which a count from before the key would add.
            const moved = await page.evaluate(framesMoved);
            expect(moved).toBeGreaterThan(MOVE_FRAMES);
            expect(moved).toBeLessThanOrEqual(HELD_FRAMES + 5);
        });
    });
}
