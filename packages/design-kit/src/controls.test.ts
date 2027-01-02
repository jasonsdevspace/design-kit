import { getEventListeners } from 'node:events';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { describe, expect, it, vi } from 'vitest';

import * as controls from './controls.js';

/*
 * The controls as a page's bundler takes them: a module that only gathers the others and runs
 * nothing when it is imported, so it loads in Node and in a page that never attaches a control.
 * Its budget is held beside the sheets' in the repository's own tests, which measure it as a page's
 * bundler sends it.
 */

/** The modules that hold a hook, which the markup components never import. */
const HOOK_MODULE = /(?:-hooks?|^after-commit|^hook-ref|^hooks)\.tsx$/;

/**
 * The hook modules a markup module imports, each a module of its own that one client component
 * alone reaches: the callout's hold, since when React draws is a React concern, and the slider's
 * commit, since React gives no event for the native `change` a slider applies its setting on.
 */
const MARKUP_HOOK_EDGES = new Set([
    'live-callout.tsx imports ./hold-hook.js',
    'slider-field.tsx imports ./commit-hook.js',
]);

/** The modules that only gather others, the hooks' and the whole React entry's. */
const BARRELS = new Set(['hooks.tsx', 'react.tsx']);

/** The package's React modules, each a `.tsx` file that is not a test. */
const reactModules = (): string[] =>
    readdirSync(new URL('.', import.meta.url)).filter(
        (file) => file.endsWith('.tsx') && !/\.test(ing)?\.tsx$/.test(file)
    );

/** Each module of the kit's own a file imports or exports from, and whether only types are taken. */
const importsOf = (file: string): { path: string; typeOnly: boolean }[] =>
    [
        ...readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').matchAll(
            /^(import|export)(\s+type)?\b([^;]*?)['"](\.\/[\w-]+\.js)['"]/gms
        ),
    ].map(([, , whole, names = '', path = '']) => {
        const inBraces = /\{([^}]*)\}/.exec(names)?.[1];
        const typeOnly =
            whole !== undefined ||
            (inBraces
                ?.split(',')
                .map((name) => name.trim())
                .filter((name) => name !== '')
                .every((name) => name.startsWith('type ')) ??
                false);
        return { path, typeOnly };
    });

/** Each name a file imports from React as a value, not a type, or `*` for the whole module. */
const reactValuesOf = (file: string): string[] =>
    [
        ...readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').matchAll(
            /^import(\s+type)?\s+([^;]*?)\s+from\s+['"]react['"]/gms
        ),
    ].flatMap(([, whole, names = '']) => {
        if (whole !== undefined) return [];
        const inBraces = /^\{([^}]*)\}$/.exec(names.trim())?.[1];
        if (inBraces === undefined) return ['*'];
        return inBraces
            .split(',')
            .map((name) => name.trim())
            .filter((name) => name !== '' && !name.startsWith('type '));
    });

/**
 * A status line as attaching reads it before a message is said, by its role alone, so an object
 * with a role stands in.
 */
const line = (): HTMLElement =>
    ({ getAttribute: () => 'log', hasAttribute: () => false }) as unknown as HTMLElement;

describe('the controls', () => {
    it('load in plain Node without reaching for the browser', async () => {
        const controls = await import('./controls.js');
        // Only functions, which run nothing until a page calls one. Which functions is held in
        // smoke/exports.mjs, which the package's test compares with this module.
        expect(Object.keys(controls).length).toBeGreaterThan(0);
        for (const value of Object.values(controls)) expect(typeof value).toBe('function');
    });

    // Each hook imports the modules of the controls it uses directly, never the entry, which
    // gathers every part, so a page sends only what its hooks reach, and a hook that never asks
    // for arrival focus never reaches the presses. Each module is one file, which the entry and the
    // hooks both import, so a page holds one copy of the state however it reaches it. Every React
    // module is read: the hooks and the barrels may import each other and any module of the
    // package but the entry and the build's plugin.
    it('reach the controls from the React modules by each module itself, so a page holds one copy of the state', () => {
        const imported = new Set(
            reactModules().flatMap((file) => importsOf(file).map(({ path }) => path))
        );
        expect(imported).toContain('./request.js');
        const modules = readdirSync(new URL('.', import.meta.url))
            .filter((file) => /^[^.]+\.tsx?$/.test(file))
            .map((file) => `./${file.replace(/\.tsx?$/, '.js')}`);
        expect(modules).toEqual(expect.arrayContaining(['./status.js', './status-hooks.js']));
        expect(
            [...imported].filter(
                (path) => ['./controls.js', './vite.js'].includes(path) || !modules.includes(path)
            )
        ).toEqual([]);
    });

    // Only the arrival hook, and the barrels that gather it, import the presses or the module that
    // reads them, so a page that keeps any other hook never adds their listeners.
    it('reach the presses from the React modules only through the arrival hook', () => {
        const reached = reactModules()
            .filter((file) => file !== 'arrival-hook.tsx' && !BARRELS.has(file))
            .flatMap((file) =>
                importsOf(file)
                    .filter(({ path }) => ['./presses.js', './arrival.js'].includes(path))
                    .map(({ path }) => `${file} imports ${path}`)
            );
        expect(importsOf('arrival-hook.tsx').map(({ path }) => path)).toEqual(
            expect.arrayContaining(['./presses.js', './arrival.js'])
        );
        expect(reached).toEqual([]);
    });

    // A markup component draws markup alone, so a module of components imports only other
    // modules of components, their shared parts and the theme's choices, and a type from anywhere,
    // never a hook's module, which would bring its effects into markup a server draws. The two
    // exceptions are the callout's hold, whose module imports React and the wait alone, and the
    // slider's commit, whose module imports React alone.
    it('keep the modules of markup components to markup, never a hook but the callout hold and the slider commit', () => {
        const markup = reactModules().filter(
            (file) => !HOOK_MODULE.test(file) && !BARRELS.has(file)
        );
        expect(markup).toEqual(
            expect.arrayContaining([
                'react-parts.tsx',
                'stepper-field.tsx',
                'live-callout.tsx',
                'slider-field.tsx',
            ])
        );
        const allowed = new Set([
            ...markup.map((file) => `./${file.replace(/\.tsx$/, '.js')}`),
            './theme.js',
        ]);
        const reached = markup.flatMap((file) =>
            importsOf(file)
                .filter(({ path, typeOnly }) => !typeOnly && !allowed.has(path))
                .map(({ path }) => `${file} imports ${path}`)
        );
        expect(reached).toEqual([...MARKUP_HOOK_EDGES]);
        expect(importsOf('hold-hook.tsx')).toEqual([{ path: './put-in.js', typeOnly: false }]);
        expect(reactValuesOf('hold-hook.tsx').every((name) => name.startsWith('use'))).toBe(true);
        expect(importsOf('commit-hook.tsx')).toEqual([]);
        expect(reactValuesOf('commit-hook.tsx').length).toBeGreaterThan(0);
        expect(reactValuesOf('commit-hook.tsx').every((name) => name.startsWith('use'))).toBe(true);
    });

    // A markup module renders in a server component, so all it takes from React, besides types,
    // is what React's server build exports, which holds `useId` and `useMemo` but no state and no
    // effect.
    it('keep the modules of markup components to what React exports on a server', () => {
        const require = createRequire(import.meta.url);
        const server = Object.keys(
            require(
                require
                    .resolve('react/package.json')
                    .replace(/package\.json$/, 'react.react-server.js')
            ) as object
        );
        expect(server).toContain('useId');
        expect(server).not.toContain('useState');
        const markup = reactModules().filter(
            (file) => !HOOK_MODULE.test(file) && !BARRELS.has(file)
        );
        expect(markup.flatMap(reactValuesOf)).toContain('useId');
        const beyond = markup.flatMap((file) =>
            reactValuesOf(file)
                .filter((name) => !server.includes(name))
                .map((name) => `${file} imports ${name}`)
        );
        expect(beyond).toEqual([]);
    });

    it('returns the function a status line was first attached with when it is attached again', async () => {
        const { attachStatus } = await import('./controls.js');
        const kept = line();
        const say = attachStatus(kept);
        expect(attachStatus(kept)).toBe(say);
        expect(attachStatus(line())).not.toBe(say);
    });

    it('takes down the old attach of a line let go of and attached afresh', async () => {
        const { attachStatus } = await import('./controls.js');
        const { releaseLine } = await import('./line.js');
        // Letting a line go clears its timers, which Node keeps on the global object.
        vi.stubGlobal('window', globalThis);
        try {
            const kept = line();
            const page = new AbortController();
            const first = attachStatus(kept, { signal: page.signal });
            expect(getEventListeners(page.signal, 'abort')).toHaveLength(1);
            // As a toast's teardown lets its own line go and a later attach takes it.
            releaseLine(kept);
            const again = attachStatus(kept);
            expect(again).not.toBe(first);
            // The old attach is taken down, so the page's signal holds nothing of it, and its
            // abort leaves the newer attach in place.
            expect(getEventListeners(page.signal, 'abort')).toHaveLength(0);
            page.abort();
            expect(attachStatus(kept)).toBe(again);
        } finally {
            vi.unstubAllGlobals();
        }
    });

    /*
     * Every attach that needs a part, each given markup without it and a signal already aborted.
     * An attach reads only what it asks its element for, so a plain object stands in for each.
     */
    const nothing = { closest: () => null, matches: () => false, querySelector: () => null };
    const missing: readonly (readonly [string, (signal: AbortSignal) => unknown, string])[] = [
        [
            'a toast with no message',
            (signal) => controls.attachToast(nothing as unknown as HTMLElement, { signal }),
            'a toast needs its message',
        ],
        [
            'a stepper with no value',
            (signal) => controls.attachStepper(nothing as unknown as HTMLElement, { signal }),
            'a stepper needs its value',
        ],
        [
            'a stepper with no buttons whose value can be changed',
            (signal) => {
                const field = {
                    ...nothing,
                    querySelector: (part: string) =>
                        part === '.dk-stepper-value' ? { readOnly: false } : null,
                };
                return controls.attachStepper(field as unknown as HTMLElement, { signal });
            },
            'a stepper needs its two buttons, or a read-only value',
        ],
        [
            "a panel's button with no aria-controls",
            (signal) => {
                const button = { getAttribute: () => null };
                return controls.attachPanel(button as unknown as HTMLButtonElement, { signal });
            },
            "a panel's button needs aria-controls",
        ],
        [
            'a table with no frame',
            (signal) => controls.attachTable(nothing as unknown as HTMLElement, { signal }),
            'a table needs its frame',
        ],
        [
            "a page's contents with no nav",
            (signal) => controls.attachContents(nothing as unknown as HTMLElement, { signal }),
            'a contents list needs its nav',
        ],
        [
            'a remote screen with no screen',
            (signal) => controls.attachRemoteScreen(nothing as unknown as HTMLElement, { signal }),
            'a remote screen needs its .dk-remote-screen',
        ],
        [
            'a remote screen with no button in its strip',
            (signal) => {
                const remote = {
                    ...nothing,
                    querySelector: (part: string) =>
                        part === ':scope > .dk-remote-screen' ? {} : null,
                };
                return controls.attachRemoteScreen(remote as unknown as HTMLElement, { signal });
            },
            'a remote screen needs a .dk-button in its .dk-remote-strip',
        ],
        [
            'a pinned site header a query did not find',
            (signal) =>
                controls.attachSiteHeader(null as unknown as HTMLElement, {
                    signal,
                }),
            'a pinned site header needs its header',
        ],
    ];

    it.each(missing)(
        'refuses %s even when given a signal already aborted',
        (_markup, attach, error) => {
            expect(() => attach(AbortSignal.abort())).toThrow(error);
        }
    );

    /**
     * The opening words of the one error `pageWindow` throws, for a page it is not given. The
     * function attaches nothing and takes no signal, so no case above reaches it, and
     * `page-window.test.ts` holds its throw instead.
     */
    const PAGE_WINDOW_THROWN = 'no page ';

    it('throws only errors whose words a case above holds to a signal already aborted', async () => {
        const { readdirSync, readFileSync } = await import('node:fs');
        const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
        // Every module of the source but the build's plugin, so an internal module the entry does
        // not name, as the marks, is read too, by the pattern the package's layout reads them by.
        const parts = readdirSync(new URL('./', import.meta.url))
            .filter((file) => /^[^.]+\.ts$/.test(file) && file !== 'vite.ts')
            .map((file) => `./${file}`);
        expect(parts).toEqual(expect.arrayContaining(['./stepper.ts', './marks.ts']));
        const source = parts.map(read).join('\n');
        // The modules' code without their comments, which speak of what throws.
        const code = source
            .split('\n')
            .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
            .join('\n');
        // Each error thrown, of any kind, by the words it opens with, up to a part it names.
        const thrown = [...code.matchAll(/\bthrow new \w*Error\(\s*[`'"](.*?)[`'"]\s*\)/g)].map(
            ([, words]) => (words ?? '').replace(/\$\{.*$/, '')
        );
        // Every throw is one of those, so none in another form goes unread.
        expect(thrown).toHaveLength(code.match(/\bthrow\b/g)?.length ?? 0);
        expect(thrown.length).toBeGreaterThan(0);
        // The cases above find each thrown under a signal already aborted, which holds each to
        // being told before the signal is read, so an attach that gains a throw gains a case.
        for (const words of thrown) {
            expect(words.trim()).not.toBe('');
            if (words === PAGE_WINDOW_THROWN) continue;
            expect(missing.some(([, , error]) => error.startsWith(words))).toBe(true);
        }
    });
});
