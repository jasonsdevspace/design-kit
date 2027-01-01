import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    type Browser,
    type BrowserContext,
    type BrowserType,
    type Clock,
    expect,
    type Frame,
    type Locator,
    type Page,
    type PlaywrightWorkerOptions,
    test,
} from '@playwright/test';
import ts from 'typescript';

import { contrast as ratio } from '../examples/palette.js';
import { SHEETS } from '../scripts/source-sheets.mjs';
import type { Followed } from './follow.js';
import type { Unheard } from './hear.js';

export { follow, type Followed, type Following, following, mark } from './follow.js';
export { hear, type Hearing, hearing, type Reason, type Unheard } from './hear.js';
export { forceColors, sideways } from './reflow.js';

/*
 * What every spec that draws the kit in a browser needs: the sheets as the build ships them, a page
 * written into the browser with them, and the reads of what the browser drew. One copy, so a width
 * or a theme added here reaches every spec.
 */

/** The origin the specs that load a module serve their page from, so it has storage of its own. */
export const ORIGIN = 'https://kit.test';

/** Where a still clock starts, a fixed moment, so every run reads the same time. */
const CLOCK_START = Date.UTC(2026, 0, 1);

/**
 * Where a still clock stops, a day after it starts. The clock runs from the moment it is put on
 * and can only be stopped at a time it has not yet passed, so the stop lies further ahead than any
 * test runs, and however slow a runner is between the two calls the stop is still to come.
 */
export const CLOCK_STOP = CLOCK_START + 24 * 60 * 60 * 1000;

/**
 * Puts a stand-in clock on a page or a context and stops it, so time moves only by the test's own
 * steps. An installed clock left running keeps pace with real time between steps as well, and on a
 * slow runner that real time can fire a timer before the step that expects it to be still waiting.
 * It is called before the page it holds loads, or followed by a reload, since the stop a day ahead
 * fires at once every timer a page already running has set to come due within that day. A page
 * loaded after it takes the stopped time and fires nothing.
 */
export const stillClock = async (clock: Pick<Clock, 'install' | 'pauseAt'>): Promise<void> => {
    await clock.install({ time: CLOCK_START });
    await clock.pauseAt(CLOCK_STOP);
};

/**
 * Waits the frames given, in the page, as `frames` runs it and as a page's own script does where
 * it waits for frames itself, so both wait the same way.
 */
export const framesIn = (count: number): Promise<void> =>
    new Promise<void>((done) => {
        const next = (left: number) => {
            if (left <= 0) done();
            else
                requestAnimationFrame(() => {
                    next(left - 1);
                });
        };
        next(count);
    });

/**
 * Waits two frames, or the frames given, so a request's own frame has come and gone, and a draw
 * the page asked for and the microtasks after it are done. A page on a still clock steps its
 * frames by the clock instead.
 */
export const frames = (page: Page | Frame, count = 2): Promise<void> =>
    page.evaluate(framesIn, count);

/**
 * Waits past the moment a kept part lands, a task after the second frame after the change, with a
 * frame and a task to spare, on the page's own frames rather than a fixed time.
 */
export const pastLanding = (page: Page): Promise<void> =>
    page.evaluate(
        () =>
            new Promise<void>((resolve) => {
                const frame = (then: () => void) => requestAnimationFrame(() => then());
                frame(() => {
                    frame(() => {
                        frame(() => {
                            setTimeout(() => {
                                setTimeout(resolve);
                            });
                        });
                    });
                });
            })
    );

/** The words of each waiting line the reference writes in a first HTML, in order. */
export const WAITING_LINES = [
    'Preparing the store.',
    'A first visit takes longer, while the store is set up in this browser.',
    'This is taking longer than it should. Reload the page to try again.',
] as const;

/**
 * A script of the page's own after the statuses that holds every line's wait still where it starts,
 * before the page's first frame, so no wait can end before a test reads it.
 */
export const STILL = '<script>for (const wait of document.getAnimations()) wait.pause();</script>';

/**
 * Holds every line's wait still at the time given, in milliseconds from when the page drew it. Each
 * line's wait is an animation that started as the page drew the statuses, so one time for all of
 * them is the page at that moment.
 */
export const at = (page: Page, time: number) =>
    page.evaluate((now) => {
        for (const animation of document.getAnimations()) {
            animation.pause();
            animation.currentTime = now;
        }
    }, time);

/** The aria snapshot of each status, in order, which reads the words a reader would. */
export const snapshots = (page: Page): Promise<string[]> =>
    page
        .locator('.dk-waiting')
        .all()
        .then((statuses) => Promise.all(statuses.map((status) => status.ariaSnapshot())));

/** What each status holds as the aria snapshot reads it, words or none. */
export const heldBy = (count: number): string[] =>
    WAITING_LINES.map((line, index) =>
        index < count ? `- status:\n  - paragraph: ${line}` : '- status'
    );

/**
 * The words each status holds in Chromium's own accessibility tree, read over the DevTools
 * protocol, in the order the tree has them: the text of every node under a status that the tree
 * does not ignore.
 */
export const treeWords = async (page: Page): Promise<string[]> => {
    const session = await page.context().newCDPSession(page);
    try {
        const { nodes } = await session.send('Accessibility.getFullAXTree');
        const byId = new Map(nodes.map((node) => [node.nodeId, node]));
        const textUnder = (id: string): string[] => {
            const node = byId.get(id);
            if (node === undefined) return [];
            const own =
                !node.ignored && node.role?.value === 'StaticText'
                    ? [String(node.name?.value ?? '')]
                    : [];
            return [...own, ...(node.childIds ?? []).flatMap(textUnder)];
        };
        return nodes
            .filter((node) => !node.ignored && node.role?.value === 'status')
            .map((node) => textUnder(node.nodeId).join(''));
    } finally {
        await session.detach();
    }
};

/** What each status holds in Chromium's tree, its line's words or nothing. */
export const wordsBy = (count: number): string[] =>
    WAITING_LINES.map((line, index) => (index < count ? line : ''));

/** The record `follow` keeps under the name given, `followed` where none is given. */
export const followedIn = (page: Page, into = 'followed'): Promise<Followed[]> =>
    page.evaluate((name) => (window as unknown as Record<string, Followed[]>)[name] ?? [], into);

/**
 * The record as lines, one an entry, its time, then where focus moved or the mark's name.
 */
const printed = (record: readonly Followed[]): string =>
    record
        .map((entry) =>
            'mark' in entry
                ? `${entry.at.toFixed(1)} mark ${entry.mark}`
                : `${entry.at.toFixed(1)} focus ${entry.focus}`
        )
        .join('\n');

/** The places focus moved to after the mark named, none where the mark is not in the record. */
const movesAfter = (record: readonly Followed[], after: string): string[] => {
    const marked = record.findIndex((entry) => 'mark' in entry && entry.mark === after);
    return marked === -1
        ? []
        : record.slice(marked + 1).flatMap((entry) => ('focus' in entry ? [entry.focus] : []));
};

/**
 * Passes only where focus moved exactly once after the mark named, to the id named, and is there
 * still, read into open shadow roots and frames of the page's own origin. It waits for a first
 * move after the mark, then past the moment a kept part lands, so a second move the kit schedules
 * is in the record before it is read. A move a page's own timer makes later is not waited for. Its
 * failure says what went wrong and prints the whole record.
 */
export const movedOnce = async (
    page: Page,
    { to, after, into = 'followed' }: { to: string; after: string; into?: string }
): Promise<void> => {
    const fail = (what: string, record: readonly Followed[]): never => {
        throw new Error(`${what}\nThe record under ${into}:\n${printed(record)}`);
    };
    try {
        await expect
            .poll(async () => movesAfter(await followedIn(page, into), after).length)
            .toBeGreaterThan(0);
    } catch {
        // The poll's own message is fixed as it starts, so the failure is said again with the
        // record as it stands now.
        fail(`Focus did not move after the mark ${after}.`, await followedIn(page, into));
    }
    await pastLanding(page);
    const record = await followedIn(page, into);
    const marks = record.filter((entry) => 'mark' in entry && entry.mark === after).length;
    if (marks !== 1) fail(`The mark ${after} is in the record ${String(marks)} times.`, record);
    const moves = movesAfter(record, after);
    if (moves.length !== 1 || moves[0] !== to)
        fail(
            `Focus moved to ${moves.join(', ')} after the mark ${after}, not once to ${to}.`,
            record
        );
    const active = await page.evaluate(() => {
        let element = document.activeElement;
        for (;;) {
            const inner =
                element?.shadowRoot?.activeElement ??
                (element?.localName === 'iframe'
                    ? (element as HTMLIFrameElement).contentDocument?.activeElement
                    : null);
            if (!inner) break;
            element = inner;
        }
        return !element || element.id === '' ? (element?.localName ?? '') : element.id;
    });
    if (active !== to)
        fail(`Focus moved to ${to} after the mark ${after}, then to ${active}.`, record);
};

/**
 * Waits two of the page's frames, or until its clock is seen standing still, when no frame comes
 * until the test steps it, or until `FRAMES_FOR` has passed in real time, as for a page out of
 * sight, which draws no frame while its clock runs. A clock stands still where the page's time
 * reads the same across a pause, which a page on a running clock never does.
 */
/** How long, in milliseconds of real time, a judged write waits for the frames that read it. */
const FRAMES_FOR = 5000;

const framesOrStill = async (page: Page | Frame): Promise<void> => {
    const drawn = frames(page);
    // Once a still clock is seen the wait for frames is left behind, and the page may close first.
    drawn.catch(() => undefined);
    let waiting = true;
    const still = async () => {
        const now = () => page.evaluate(() => performance.now());
        const deadline = Date.now() + FRAMES_FOR;
        let before = await now();
        while (waiting && Date.now() < deadline) {
            await new Promise((done) => setTimeout(done, 50));
            const after = await now();
            if (after === before) return;
            before = after;
        }
    };
    try {
        await Promise.race([drawn, still()]);
    } finally {
        waiting = false;
    }
};

/**
 * Passes only where every set of words a judging `hear` kept under the name given was written where
 * a screen reader could hear it. Each write is judged in the animation frame after it, so where any
 * wait to be judged this waits two frames first, and fails where any still wait, as on a still
 * clock the test has not stepped past a frame, so words never judged never pass. Its failure names
 * each write's words and the reasons it went unheard, or the error a read threw, and it fails where
 * no record is kept under the name, or one kept without `judge`, so a record that judges nothing
 * never passes.
 */
export const heardWhereWritten = async (page: Page | Frame, into = 'heard'): Promise<void> => {
    const read = () =>
        page.evaluate((name) => {
            const kept = window as unknown as Record<string, unknown>;
            const judging = kept[`${name}Judging`] as { count: number } | undefined;
            return {
                kept: name in kept,
                unheard: kept[`${name}Unheard`] as Unheard[] | undefined,
                waiting: judging?.count ?? 0,
            };
        }, into);
    let record = await read();
    if (!record.kept) throw new Error(`No hear keeps a record under ${into}.`);
    if (!record.unheard)
        throw new Error(`The hear under ${into} keeps no judgment, since it was not given judge.`);
    if (record.waiting > 0) {
        await framesOrStill(page);
        record = await read();
    }
    if (record.waiting > 0)
        throw new Error(
            `Words under ${into} still wait to be judged, step the clock past a frame.`
        );
    const unheard = record.unheard ?? [];
    if (unheard.length > 0)
        throw new Error(
            `Words under ${into} were written where a screen reader cannot hear them:\n` +
                unheard
                    .map(
                        ({ words, reasons, unread }) =>
                            `${JSON.stringify(words)}: ` +
                            (unread === undefined ? reasons.join(', ') : `not read, ${unread}`)
                    )
                    .join('\n')
        );
};

/** A module of the kit's, as a browser loads it, built from the source with its imports kept. */
export const js = (file: string): string =>
    ts.transpileModule(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
    }).outputText;

/**
 * Every module of the controls, the entry and each internal module it gathers, as a browser loads
 * them, by the path the entry imports them from, so a module added to the controls is served too.
 * Read by the pattern `packagedOf` in the repository's scripts lays the package out by.
 */
const MODULES: Readonly<Record<string, readonly [string, string]>> = Object.fromEntries(
    readdirSync(new URL('../src/', import.meta.url))
        .filter((file) => /^[^.]+\.ts$/.test(file))
        .map((file) => [`/${file.replace(/\.ts$/, '.js')}`, [js(file), 'text/javascript'] as const])
);

/**
 * The sheets as the build ships them, written once for each worker from the source as it stands, and
 * never read from `dist`, which can hold an older build. The build runs in a process of its own,
 * since Vite sets `NODE_ENV` as it starts, which would change how a spec's own page is bundled.
 */
const SHIPPED: ReadonlyMap<string, string> = (() => {
    const into = mkdtempSync(join(tmpdir(), 'design-kit-sheets-'));
    try {
        execFileSync(process.execPath, [
            fileURLToPath(new URL('../scripts/sheets.mjs', import.meta.url)),
            into,
        ]);
        return new Map(SHEETS.map((name) => [name, readFileSync(join(into, name), 'utf8')]));
    } finally {
        rmSync(into, { recursive: true, force: true });
    }
})();

/** A sheet of the kit's, as the build ships it. */
export const sheet = (name: string): string => {
    const text = SHIPPED.get(name);
    if (text === undefined) throw new Error(`The build writes no sheet named ${name}`);
    return text;
};

/** The kit's sheets, in the order a page loads them. */
export const KIT = SHEETS.map(sheet).join('\n');

/**
 * A page written into the browser at the width and height given, in the theme given, with the
 * kit's sheets and any rules of the page's own after them, and the title and body given.
 */
export const writePage = async (
    page: Page,
    {
        width = 1280,
        height = 900,
        theme = 'light',
        title,
        body,
        css = '',
    }: {
        readonly width?: number;
        readonly height?: number;
        readonly theme?: 'light' | 'dark';
        readonly title: string;
        readonly body: string;
        readonly css?: string;
    }
): Promise<void> => {
    await page.setViewportSize({ width, height });
    await page.setContent(
        `<!doctype html><html lang="en" data-theme="${theme}"><head><title>${title}</title>` +
            `<style>${KIT}${css}</style></head><body>${body}</body></html>`
    );
};

/**
 * How a button fills what holds it and sets its words: its width beside the content width of its
 * parent, its height, how many lines its words take, and how far the middle of the farthest line
 * sits from the middle of the button's content box.
 */
export const filling = (locator: Locator) =>
    locator.evaluate((button) => {
        const frame = button.getBoundingClientRect();
        const own = getComputedStyle(button);
        const parent = button.parentElement ?? button;
        const around = getComputedStyle(parent);
        const inner =
            parent.getBoundingClientRect().width -
            Number.parseFloat(around.paddingLeft) -
            Number.parseFloat(around.paddingRight) -
            Number.parseFloat(around.borderLeftWidth) -
            Number.parseFloat(around.borderRightWidth);
        const start =
            frame.left +
            Number.parseFloat(own.borderLeftWidth) +
            Number.parseFloat(own.paddingLeft);
        const end =
            frame.right -
            Number.parseFloat(own.borderRightWidth) -
            Number.parseFloat(own.paddingRight);
        const middle = (start + end) / 2;
        const range = document.createRange();
        range.selectNodeContents(button);
        const lines = [...range.getClientRects()].filter(({ width }) => width > 0);
        return {
            width: frame.width,
            inner,
            height: frame.height,
            lines: new Set(lines.map(({ top }) => Math.round(top))).size,
            off: Math.max(
                0,
                ...lines.map(({ left, right }) => Math.abs((left + right) / 2 - middle))
            ),
        };
    });

/**
 * A page that loads the kit's controls, served on the test origin from memory, so a module script
 * runs and the page has storage of its own: the kit's sheets and any rules of the page's own after
 * them, the controls as a module, and the page's own script, if it has one, after the body. Given a
 * page, it goes to it, so the viewport and any stand-in clock are set first. Given a browser
 * context, it serves every tab the context opens, each going to the origin itself. It serves the
 * test origin unless given another, as a server of a test's own that the page shares.
 */
export const servePage = async (
    target: Page | BrowserContext,
    {
        title,
        body,
        script,
        head = '',
        css = '',
        theme,
        dir,
        headers,
        origin = ORIGIN,
    }: {
        readonly title: string;
        readonly body: string;
        readonly script?: string | undefined;
        readonly head?: string;
        readonly css?: string;
        readonly theme?: 'light' | 'dark';
        readonly dir?: 'ltr' | 'rtl';
        readonly headers?: Readonly<Record<string, string>>;
        readonly origin?: string;
    }
): Promise<void> => {
    const files: Readonly<Record<string, readonly [string, string]>> = {
        '/kit.css': [`${KIT}${css}`, 'text/css'],
        ...MODULES,
        ...(script === undefined ? {} : { '/page.js': [script, 'text/javascript'] as const }),
    };
    const html =
        `<!doctype html><html lang="en"${dir ? ` dir="${dir}"` : ''}` +
        `${theme ? ` data-theme="${theme}"` : ''}><head><title>${title}</title>${head}` +
        `<link rel="stylesheet" href="/kit.css"></head><body>${body}` +
        (script === undefined ? '' : '<script type="module" src="/page.js"></script>') +
        '</body></html>';
    await target.route(`${origin}/**`, (route) => {
        const path = new URL(route.request().url()).pathname;
        const [served, contentType] = files[path] ?? [html, 'text/html'];
        return route.fulfill({ body: served, contentType, ...(headers ? { headers } : {}) });
    });
    if ('goto' in target) await target.goto(`${origin}/`);
};

/**
 * The page with `dk-site-header-fold` on each of its site headers, so a check of the pages behind
 * their button under 20rem runs again where the class alone folds the header. A page with no header to mark
 * throws, so a case never passes on the header without the class.
 */
export const folding = (body: string): string => {
    const folded = body.replaceAll(
        'class="dk-site-header"',
        'class="dk-site-header dk-site-header-fold"'
    );
    if (folded === body) throw new Error('expected a site header to mark');
    return folded;
};

/** What a page holds for one case, with the theme and direction its root takes, or none. */
interface Case {
    readonly body: string;
    readonly theme?: 'light' | 'dark';
    readonly dir?: 'ltr' | 'rtl';
}

/**
 * Writes a case into a page already open, in place of the case before it. The body is written anew,
 * so focus, an open dialog, a frame's scroll and any mark a case left on a piece go with the old
 * one. The root's theme and direction are set again, or cleared where the case names none, and the
 * page goes back to its top. The sheets, the width and the text size stay as the test set them. The
 * pointer stays too, so this is for a test that never moves it, since moving it waits for a frame,
 * which can take longer than writing the whole page.
 */
export const writeCase = (page: Page, { body, theme, dir }: Case): Promise<void> =>
    page.evaluate(
        ([written, wanted, way]) => {
            const root = document.documentElement;
            document.body.innerHTML = written;
            if (wanted) root.setAttribute('data-theme', wanted);
            else root.removeAttribute('data-theme');
            if (way) root.setAttribute('dir', way);
            else root.removeAttribute('dir');
            window.scrollTo(0, 0);
        },
        [body, theme, dir] as const
    );

/** Writes a case into a page already open, as above, and puts the pointer back in its corner. */
export const drawCase = async (page: Page, drawn: Case): Promise<void> => {
    await writeCase(page, drawn);
    await page.mouse.move(0, 0);
};

/**
 * Runs one of the cases that share a page, as a step by its name. A case that throws, as a check of
 * focus does, fails the test by that name and lets the cases after it run, so one failure hides no
 * other.
 */
export const softly = async (name: string, run: () => Promise<void>): Promise<void> => {
    try {
        await test.step(name, run);
    } catch (error) {
        // The stack names the line in the case that failed, which this line would hide.
        expect
            .soft(error instanceof Error ? error.stack : error, `${name}, run to its end`)
            .toBeUndefined();
    }
};

/** The computed values of the properties named, on the element the locator finds. */
export const style = (locator: Locator, ...names: string[]): Promise<Record<string, string>> =>
    locator.evaluate(
        (element, wanted) =>
            Object.fromEntries(
                wanted.map((name) => [name, getComputedStyle(element).getPropertyValue(name)])
            ),
        names
    );

/** Where the element the locator finds is drawn, or a failure that names it. */
export const box = async (
    locator: Locator,
    what = 'the element'
): Promise<{ x: number; y: number; width: number; height: number }> => {
    const drawn = await locator.boundingBox();
    if (!drawn) throw new Error(`expected ${what} to be drawn`);
    return drawn;
};

/**
 * How tall the element the locator finds is drawn, to the pixel, or nothing where it is not
 * drawn.
 */
export const height = async (locator: Locator): Promise<number> =>
    Math.round((await locator.boundingBox())?.height ?? 0);

/**
 * Where a collapsed theme switch's button and its open list are drawn on the page, beside anything
 * else the test names, wherever focus has scrolled it, and how far the middle of the word seen on
 * the button sits sideways from the button's middle. The word is read from the text not hidden from
 * a screen reader, so it reads alike whether the button holds one word or every choice's.
 */
export const switchPlaces = (group: Locator, others: readonly string[] = []) =>
    group.evaluate((element, selectors) => {
        const place = (part: Element | null) => {
            if (!part) throw new Error('expected the part to be drawn');
            const { x, y, width, height } = part.getBoundingClientRect();
            return { x: x + scrollX, y: y + scrollY, width, height };
        };
        const button = element.querySelector('.dk-theme-switch-button');
        const seen = document.createTreeWalker(button ?? element, NodeFilter.SHOW_TEXT);
        const words: DOMRect[] = [];
        for (let text = seen.nextNode(); text; text = seen.nextNode()) {
            if (text.parentElement?.closest('[aria-hidden="true"]')) continue;
            const range = document.createRange();
            range.selectNodeContents(text);
            words.push(range.getBoundingClientRect());
        }
        const word = words.find(({ width }) => width > 0);
        if (!button || !word) throw new Error('expected the button to show a word');
        const drawn = button.getBoundingClientRect();
        return {
            button: place(button),
            list: place(element.querySelector('.dk-theme-switch-choices')),
            others: selectors.map((selector) => place(document.querySelector(selector))),
            off: Math.abs(word.left + word.width / 2 - (drawn.left + drawn.width / 2)),
        };
    }, others);

/**
 * What a phone held on its side keeps at each edge, in pixels, and the rule that sets them as the
 * safe area tokens, one copy for every spec that draws a piece clear of them.
 */
export const SIDES = { left: 47, right: 47, bottom: 21 } as const;
export const SIDES_CSS = `:root { --dk-safe-left: ${String(SIDES.left)}px; --dk-safe-right: ${String(SIDES.right)}px; --dk-safe-bottom: ${String(SIDES.bottom)}px; }`;

/** The theme set on the root, or null where none is. */
export const themeOf = (page: Page): Promise<string | null> =>
    page.evaluate(() => document.documentElement.getAttribute('data-theme'));

/** The Tab key, which Safari on a Mac keeps for fields unless Option is held. */
export const tabKey = (browserName: string): string =>
    browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';

/** The red, green, blue and alpha of a color the browser resolved to rgb or to srgb. */
export const channels = (color: string): readonly [number, number, number, number] => {
    const [red = 0, green = 0, blue = 0, alpha = 1] = (
        color.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []
    ).map(Number);
    if (color.startsWith('rgb')) return [red, green, blue, alpha];
    if (color.startsWith('color(srgb ')) return [red * 255, green * 255, blue * 255, alpha];
    throw new Error(`expected a color in rgb or srgb, got ${color}`);
};

/**
 * The contrast between a color the browser resolved and the ground it sits on, by the measure the
 * tokens use. A translucent color is weighed over its ground, since what shows is the two mixed, so
 * a color drawn at a tenth of its strength measures as faint as it looks. The ground must be
 * opaque, as `groundOf` gives it, since a translucent ground is only known over what shows through.
 */
export const contrast = (first: string, second: string): number => {
    const top = channels(first);
    const ground = channels(second);
    if (ground[3] < 1)
        throw new Error(`expected an opaque ground, got ${second}: measure it with groundOf`);
    const hex = (color: readonly number[]) =>
        `#${color
            .slice(0, 3)
            .map((part) => Math.round(part).toString(16).padStart(2, '0'))
            .join('')}`;
    const mixed = top
        .slice(0, 3)
        .map((part, at) => part * top[3] + (ground[at] ?? 0) * (1 - top[3]));
    return ratio(hex(mixed), hex(ground));
};

/**
 * The ground the element the locator finds is drawn on: the backgrounds of it and of what holds it,
 * laid one over another from the root's up, so a translucent one is weighed over what shows
 * through it, or a failure where nothing under it is opaque.
 */
export const groundOf = async (locator: Locator): Promise<string> => {
    const layers = await locator.evaluate((element) => {
        const found: string[] = [];
        for (let at: Element | null = element; at; at = at.parentElement)
            found.push(getComputedStyle(at).backgroundColor);
        return found.reverse();
    });
    const from = layers.findLastIndex((layer) => channels(layer)[3] === 1);
    if (from < 0)
        throw new Error(`expected an opaque ground under the element, got ${layers.join(', ')}`);
    let ground = channels(layers[from] ?? '').slice(0, 3);
    for (const layer of layers.slice(from + 1)) {
        const [red, green, blue, alpha] = channels(layer);
        ground = [red, green, blue].map(
            (part, at) => part * alpha + (ground[at] ?? 0) * (1 - alpha)
        );
    }
    return `rgb(${ground.map((part) => String(Math.round(part))).join(', ')})`;
};

/** A color as the page resolves it, a system color or a token, from an element asked to take it. */
export const colorOf = (page: Page, name: string): Promise<string> =>
    page.evaluate((color) => {
        const probe = document.createElement('span');
        probe.style.color = color;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).color;
        probe.remove();
        return resolved;
    }, name);

/** A shadow as the page resolves it, a token's included, from an element asked to cast it. */
export const shadowOf = (page: Page, value: string): Promise<string> =>
    page.evaluate((shadow) => {
        const probe = document.createElement('span');
        probe.style.boxShadow = shadow;
        document.body.append(probe);
        const resolved = getComputedStyle(probe).boxShadow;
        probe.remove();
        return resolved;
    }, value);

/**
 * Holds a theme switch's collapsed button, attached and closed, to the quiet look at rest, a 1px
 * edge in the control's color on no ground with no shadow, then presses it and holds it to the
 * pressed look while its list is open, the accent edge doubled by an inset shadow on the highlight.
 * Each is read until it holds, so a theme the attach drew settles first.
 */
export const quietThenPressed = async (button: Locator, where: string): Promise<void> => {
    const page = button.page();
    await expect(button, where).toHaveAttribute('aria-expanded', 'false');
    await expect(button, where).toHaveCSS('border-top-width', '1px');
    await expect(button, where).toHaveCSS(
        'border-top-color',
        await colorOf(page, 'var(--dk-control)')
    );
    await expect(button, where).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(button, where).toHaveCSS('box-shadow', 'none');
    await button.click();
    await expect(button, where).toHaveAttribute('aria-expanded', 'true');
    await expect(button, where).toHaveCSS(
        'border-top-color',
        await colorOf(page, 'var(--dk-accent)')
    );
    await expect(button, where).toHaveCSS(
        'background-color',
        await colorOf(page, 'var(--dk-highlight)')
    );
    await expect(button, where).toHaveCSS(
        'box-shadow',
        await shadowOf(page, 'inset 0 0 0 1px var(--dk-accent)')
    );
};

/**
 * A length as the page resolves it, a token's or a sum of them, in pixels, from an element asked to
 * stand that far in, so a test compares with what a token draws rather than a figure copied from
 * it. A token the page does not declare fails rather than resolving to nothing.
 */
export const lengthOf = (page: Page, value: string): Promise<number> =>
    page.evaluate((length) => {
        const root = getComputedStyle(document.documentElement);
        for (const [, name = ''] of length.matchAll(/var\((--[\w-]+)/g)) {
            const raw = root.getPropertyValue(name).trim();
            if (!raw) throw new Error(`expected ${name} declared on the root`);
            // A color or a keyword would come back as no length at all, so it is refused.
            if (!raw.includes('var(') && !CSS.supports('width', raw))
                throw new Error(`expected ${name} to be a length, got ${raw}`);
        }
        const probe = document.createElement('div');
        probe.style.marginLeft = length;
        if (!probe.style.marginLeft) throw new Error(`expected a length, got ${length}`);
        document.body.append(probe);
        const resolved = Number.parseFloat(getComputedStyle(probe).marginLeft);
        probe.remove();
        return resolved;
    }, value);

/**
 * Brings focus to the element as the keyboard does, by leaving it backward and coming back, so the
 * browser draws the ring it keeps for keyboard focus, which focus from a script may not show.
 */
export const ringByKeyboard = async (locator: Locator, browserName: string): Promise<void> => {
    const keys = locator.page().keyboard;
    await locator.focus();
    await keys.press(`Shift+${tabKey(browserName)}`);
    await keys.press(tabKey(browserName));
    await expect(locator).toBeFocused();
};

/**
 * A length the browser reports, in pixels, for a check within a twentieth of a pixel, since Firefox
 * rounds a computed length to a sixty-fourth of a pixel where the others keep the figure written.
 */
export const pixels = (length: string | undefined): number => Number.parseFloat(length ?? '');

/** Whether a picture holds a pixel that is not wholly transparent, read through a canvas. */
const anyOpaque = (page: Page, shot: Buffer): Promise<boolean> =>
    page.evaluate(async (data) => {
        const bytes = Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0));
        const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        context?.drawImage(image, 0, 0);
        const drawn = context?.getImageData(0, 0, image.width, image.height).data ?? [];
        for (let at = 3; at < drawn.length; at += 4) if (drawn[at]) return true;
        return false;
    }, shot.toString('base64'));

/**
 * A screenshot of the page, or of the element the locator finds, for a test that reads what the
 * browser drew. On a Mac, WebKit draws a screenshot through its GPU process, and where that process
 * stalls long enough for WebKit to replace it, as on a starved runner, the screenshot comes back
 * wholly transparent, with no error. Every page under test paints an opaque ground, so a picture
 * with no opaque pixel is never a picture of the page: it is taken once more, from the new process,
 * and a second one as empty fails as an empty screenshot rather than as what the test reads.
 */
export const capture = async (
    target: Page | Locator,
    options: {
        readonly clip?: {
            readonly x: number;
            readonly y: number;
            readonly width: number;
            readonly height: number;
        };
        readonly scale?: 'css' | 'device';
    } = {}
): Promise<Buffer> => {
    const page = 'goto' in target ? target : target.page();
    const take = () =>
        'goto' in target
            ? target.screenshot({ ...options })
            : target.screenshot({ ...(options.scale && { scale: options.scale }) });
    const first = await take();
    if (await anyOpaque(page, first)) return first;
    const second = await take();
    if (await anyOpaque(page, second)) return second;
    throw new Error('the screenshot came back empty');
};

/**
 * How much of the width an element's words take is covered by the longest unbroken run of pixels
 * in a color other than the element's own fill, the color most of the element is drawn in, read
 * from screenshots through a canvas. Words drawn on the fill break every row into short strokes,
 * and a backplate a browser paints behind them runs the whole width, a check on what shows where a
 * computed style cannot tell. The box holds the words alone, not an icon beside them, and inside the
 * element.
 */
export const backplateUnderWords = async (locator: Locator): Promise<number> => {
    const page = locator.page();
    await locator.scrollIntoViewIfNeeded();
    const whole = (await capture(locator)).toString('base64');
    const words = await locator.evaluate((element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const rects: DOMRect[] = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.textContent?.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            rects.push(range.getBoundingClientRect());
        }
        // Within the element's own box, which a line of words can run past on some fonts.
        const own = element.getBoundingClientRect();
        const left = Math.max(own.left, Math.min(...rects.map((rect) => rect.left)));
        const top = Math.max(own.top, Math.min(...rects.map((rect) => rect.top)));
        const right = Math.min(own.right, Math.max(...rects.map((rect) => rect.right)));
        const bottom = Math.min(own.bottom, Math.max(...rects.map((rect) => rect.bottom)));
        return { x: left, y: top, width: right - left, height: bottom - top };
    });
    const under = (await capture(page, { clip: words })).toString('base64');
    return page.evaluate(
        async ([shotOfWhole = '', shotUnder = '']) => {
            const read = async (data: string) => {
                const image = new Image();
                image.src = `data:image/png;base64,${data}`;
                await image.decode();
                const canvas = document.createElement('canvas');
                canvas.width = image.width;
                canvas.height = image.height;
                const context = canvas.getContext('2d');
                context?.drawImage(image, 0, 0);
                const drawn = context?.getImageData(0, 0, image.width, image.height).data;
                return {
                    width: image.width,
                    pixels: drawn ? [...new Uint32Array(drawn.buffer)] : [],
                };
            };
            const counts = new Map<number, number>();
            for (const pixel of (await read(shotOfWhole)).pixels)
                counts.set(pixel, (counts.get(pixel) ?? 0) + 1);
            const fill = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
            // A shade off the fill still counts as it, since two screenshots can differ by one.
            const channels = (pixel: number) => [
                pixel & 255,
                (pixel >> 8) & 255,
                (pixel >> 16) & 255,
            ];
            const filled = channels(fill ?? 0);
            const near = (pixel: number) =>
                channels(pixel).reduce(
                    (sum, value, at) => sum + Math.abs(value - (filled[at] ?? 0)),
                    0
                ) < 24;
            const { width, pixels } = await read(shotUnder);
            let longest = 0;
            for (let row = 0; row * width < pixels.length; row += 1) {
                let run = 0;
                for (let column = 0; column < width; column += 1) {
                    run = near(pixels[row * width + column] ?? 0) ? 0 : run + 1;
                    longest = Math.max(longest, run);
                }
            }
            return longest / width;
        },
        [whole, under] as const
    );
};

/**
 * Waits for what the element given plays as it arrives to end, such as a toast's rise or a sheet's,
 * so it is measured where it comes to rest. It waits on the element's own animations alone, so one
 * elsewhere on the page that never ends, such as a table's scroll shade, does not hold it up.
 */
export const settle = (locator: Locator): Promise<unknown> =>
    locator.evaluate((element) =>
        Promise.all(element.getAnimations().map((animation) => animation.finished))
    );

/**
 * Presses a button as a visitor does: by pointer, or in WebKit, where Safari gives a pressed button
 * no focus, by Enter on it, so a test of where focus stays tests the piece and not the browser.
 */
export const press = async (button: Locator, browserName: string): Promise<void> => {
    if (browserName === 'webkit') {
        await button.focus();
        await button.press('Enter');
    } else {
        await button.click();
    }
};

/** The kit's sheets as a browser without :has() reads them, a selector naming it left unknown. */
export const KIT_WITHOUT_HAS = KIT.replaceAll(':has(', ':-dk-unknown(');

/**
 * Swaps the kit's sheets on the page for the same sheets as a browser without :has() reads them,
 * which drops a rule naming it outside a forgiving list. The kit is found linked as /kit.css, as
 * `servePage` serves it, or opening a style element, as `writePage` writes it, and only the kit's
 * part is swapped, so the page's own rules after it stay. It fails where the page holds the kit
 * some other way, where the kit names no :has(), and unless the kit's part of the sheet the page
 * then reads, counted from that sheet's own rules, keeps none naming :has(), so a test without
 * :has() never runs on the sheets it meant to take away.
 */
export const withoutHas = async (page: Page): Promise<void> => {
    await page.evaluate(
        async ([kit, unknown]) => {
            /** The style rules in a list that pass the test, at any depth of nesting. */
            const counted = (rules: CSSRuleList, passes: (selector: string) => boolean): number =>
                [...rules].reduce(
                    (sum, rule) =>
                        sum +
                        (rule instanceof CSSStyleRule && passes(rule.selectorText) ? 1 : 0) +
                        ('cssRules' in rule ? counted(rule.cssRules as CSSRuleList, passes) : 0),
                    0
                );
            const naming = (selector: string) => selector.includes(':has(');
            const rulesOf = (text: string): CSSRuleList => {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(text);
                return sheet.cssRules;
            };
            const link = document.querySelector('link[href="/kit.css"]');
            const written = [...document.querySelectorAll('style')].find((style) =>
                style.textContent.startsWith(kit)
            );
            const holder = link ?? written;
            if (!holder) throw new Error('expected the kit linked as /kit.css or in a style');
            const held = link ? await (await fetch('/kit.css')).text() : holder.textContent;
            if (!held.startsWith(kit)) throw new Error('expected the sheet to open with the kit');
            if (counted(rulesOf(kit), naming) === 0)
                throw new Error('expected the kit to name :has(), so the swap takes a rule away');
            const own = rulesOf(held.slice(kit.length));
            const swapped = document.createElement('style');
            swapped.textContent = unknown + held.slice(kit.length);
            holder.replaceWith(swapped);
            if (!swapped.sheet || holder.isConnected)
                throw new Error('expected the swapped sheet read in place of the kit');
            // The kit's part of the sheet the page reads, its rules less the page's own. A rule in
            // a forgiving list stays with its unknown selector dropped, so the count of rules can
            // hold, but none may still name :has().
            const left = counted(swapped.sheet.cssRules, naming) - counted(own, naming);
            if (left !== 0)
                throw new Error(
                    `expected no rule of the kit's naming :has(), found ${String(left)}`
                );
        },
        [KIT, KIT_WITHOUT_HAS] as const
    );
    await frames(page);
};

/**
 * The preferences Mozilla's own tests of the pointer query set, which give Firefox a thumb for its
 * pointer, coarse and unable to rest over anything, and no other pointer. Mozilla's bug 2042906
 * would bring these capabilities under fingerprinting protection, where the touch screen each
 * context takes would be the one route to a coarse pointer left.
 */
const THUMB_PREFS = { 'ui.primaryPointerCapabilities': 1, 'ui.allPointerCapabilities': 1 };

/** What opens pages under a thumb: the worker's browser and what a Firefox of its own needs. */
export type Thumbing = Pick<
    PlaywrightWorkerOptions,
    'browserName' | 'launchOptions' | 'headless' | 'channel'
> & {
    readonly browser: Pick<Browser, 'newContext'>;
    readonly firefox: Pick<BrowserType, 'launch'>;
};

/**
 * Opens pages whose pointer is a thumb, and closes them. Chromium and WebKit take a touch screen and
 * a phone's settings in the worker's browser. Firefox takes no phone's settings, so a Firefox of its
 * own, launched with the project's launch options and the pointer preferences, takes a thumb for
 * its pointer, and each context a touch screen too, each enough for the pointer query, so either
 * holds if the other changes. In Firefox 159 the pressing thumb test still finds a coarse pointer
 * with the preferences taken out and with the touch screen taken out, and a fine one with both
 * taken out. It is launched once however many pages open at once, for these pages
 * alone, since every other test in the project's Firefox expects a fine pointer. A context takes
 * every setting it is not given from the test's own, a describe's `test.use` included, as Playwright
 * fills them in for a browser the test launched too.
 */
export const thumbs = ({
    browser,
    browserName,
    launchOptions,
    headless,
    channel,
    firefox,
}: Thumbing): { readonly open: () => Promise<Page>; readonly close: () => Promise<void> } => {
    let launching: Promise<Browser> | undefined;
    const contexts: Promise<BrowserContext>[] = [];
    const contextOf = async (): Promise<BrowserContext> => {
        if (browserName !== 'firefox')
            return browser.newContext({ hasTouch: true, isMobile: true });
        launching ??= firefox.launch({
            ...launchOptions,
            headless,
            ...(channel === undefined ? {} : { channel }),
            // The project's preferences are kept, since a launch's own replace them whole.
            firefoxUserPrefs: { ...launchOptions.firefoxUserPrefs, ...THUMB_PREFS },
        });
        return (await launching).newContext({ hasTouch: true });
    };
    return {
        open: async () => {
            // Held before it is waited on, so a close while it opens still finds it.
            const context = contextOf();
            contexts.push(context);
            return (await context).newPage();
        },
        close: async () => {
            const failed: unknown[] = [];
            try {
                const opened = await Promise.allSettled(contexts);
                // Every close is waited on, so one that fails skips none of the others.
                const closed = await Promise.allSettled(
                    opened.flatMap((each) =>
                        each.status === 'fulfilled' ? [each.value.close()] : []
                    )
                );
                for (const each of closed) if (each.status === 'rejected') failed.push(each.reason);
            } finally {
                // A teardown waits out a Firefox still launching, so the browser it starts closes.
                const launched = await launching?.catch(() => undefined);
                await launched?.close();
            }
            if (failed.length > 0)
                throw new AggregateError(failed, 'A context under a thumb did not close');
        },
    };
};

/** Why a test that launches Firefox under a thumb skips a suite that connects to a browser. */
export const LAUNCHED_HERE =
    'Firefox under a thumb is launched here, and this suite connects to a browser elsewhere';

/**
 * The tests that open a page whose pointer is a thumb, by the `thumb` fixture, which closes every
 * page it opened, and the Firefox it launched, as the test is torn down, a test that times out
 * included. Firefox under a thumb is launched on this machine, so a suite that connects to a
 * browser elsewhere skips these tests in Firefox.
 */
export const thumbTest = test.extend<{ thumb: () => Promise<Page> }>({
    thumb: async (
        { browser, browserName, launchOptions, headless, channel, connectOptions, playwright },
        use,
        testInfo
    ) => {
        testInfo.skip(browserName === 'firefox' && connectOptions !== undefined, LAUNCHED_HERE);
        const opened = thumbs({
            browser,
            browserName,
            launchOptions,
            headless,
            channel,
            firefox: playwright.firefox,
        });
        try {
            await use(opened.open);
        } finally {
            await opened.close();
        }
    },
});
