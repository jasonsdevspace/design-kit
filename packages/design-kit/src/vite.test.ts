import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build, type IndexHtmlTransformHook } from 'vite';
import { afterEach, describe, expect, it } from 'vitest';

import { sourceSheet } from '../scripts/source-sheets.mjs';
import { themeScript } from './theme.js';
import {
    browserFloor,
    lightningcssFloor,
    THEME_PLACEHOLDER,
    themeScriptHash,
    themeScriptPlugin,
} from './vite.js';

/** The folders a test made, taken away once it ends, whether or not it passed. */
const folders: string[] = [];

/** A folder of the test's own, so two runs at once never write to the same file. */
const folder = (): string => {
    const made = mkdtempSync(join(tmpdir(), 'floor-'));
    folders.push(made);
    return made;
};

afterEach(() => {
    for (const made of folders.splice(0)) rmSync(made, { recursive: true, force: true });
});

/** The plugin's page transform, called as Vite calls it. */
const transform = (html: string): string => {
    const hook = themeScriptPlugin().transformIndexHtml;
    const handler = (
        typeof hook === 'object' && 'handler' in hook ? hook.handler : hook
    ) as IndexHtmlTransformHook;
    return handler.call({} as never, html, { path: '/', filename: 'index.html' }) as string;
};

const PAGE = `<!doctype html><html><head>${THEME_PLACEHOLDER}</head><body></body></html>`;

describe('the theme script plugin', () => {
    it('puts the script inline where the page says', () => {
        const page = transform(PAGE);
        expect(page).toContain(`<head><script>${themeScript}</script></head>`);
        expect(page).not.toContain(THEME_PLACEHOLDER);
    });

    it('refuses a page with no place for the script, rather than leave it to flash', () => {
        expect(() => transform('<!doctype html><html><head></head></html>')).toThrow(
            THEME_PLACEHOLDER
        );
    });

    it('refuses a page that asks for the script more than once', () => {
        expect(() => transform(PAGE.replace('</head>', `${THEME_PLACEHOLDER}</head>`))).toThrow(
            'more than once'
        );
    });

    it("gives the hash a page's policy names the script by", () => {
        const page = transform(PAGE);
        // The plugin writes the element itself, so its text is what sits between the tags it wrote.
        const inline = page.slice(
            page.indexOf('<script>') + '<script>'.length,
            page.indexOf('</script>')
        );
        const hash = `'sha256-${createHash('sha256').update(inline).digest('base64')}'`;
        expect(themeScriptHash).toBe(hash);
    });
});

describe('the browser floor', () => {
    /**
     * The floor a README states, each browser by its name in lower case and its version, read from
     * the sentence that sets it. A name with no version of its own takes the next one, as in
     * "Chrome and Edge 123".
     */
    const stated = (readme: URL) => {
        const text = readFileSync(readme, 'utf8');
        const sentence = /sets the floor: (.+?)\.(?:\s|$)/s
            .exec(text)?.[1]
            ?.replaceAll(/\s+/g, ' ');
        if (sentence === undefined) throw new Error(`${readme.pathname} states no browser floor`);
        const floor: string[] = [];
        let waiting: string[] = [];
        for (const [, name = '', version] of sentence.matchAll(
            /([A-Z][a-z]+)(?: (\d+(?:\.\d+)?))?/g
        )) {
            waiting.push(name.toLowerCase());
            if (version === undefined) continue;
            floor.push(...waiting.map((each) => `${each}${version}`));
            waiting = [];
        }
        if (waiting.length > 0) throw new Error(`no version for ${waiting.join(', ')}`);
        return floor;
    };

    const README = new URL('../README.md', import.meta.url);
    const ROOT_README = new URL('../../../README.md', import.meta.url);
    const ACCESSIBILITY = new URL('../../../docs/ACCESSIBILITY.md', import.meta.url);
    const EXPLAINER = new URL('../../site/src/explainer.tsx', import.meta.url);

    it("is the floor the package's README, the repository's README, the accessibility statement and the site's explainer state", () => {
        expect(browserFloor()).toEqual(stated(README));
        expect(browserFloor()).toEqual(stated(ROOT_README));
        expect(browserFloor()).toEqual(stated(ACCESSIBILITY));
        expect(browserFloor()).toEqual(stated(EXPLAINER));
    });

    it('reads a version for each browser the sentence names, and every browser it names', () => {
        const at = pathToFileURL(join(folder(), 'readme.md'));
        writeFileSync(
            at,
            'This sets the floor: Chrome 123, Edge 124, Firefox 120, Safari 17.5 and Opera 109. More.'
        );
        expect(stated(at)).toEqual([
            'chrome123',
            'edge124',
            'firefox120',
            'safari17.5',
            'opera109',
        ]);
    });

    it('gives each page an array of its own, which a page may change without changing another', () => {
        const mine = browserFloor();
        mine.push('es2022');
        expect(browserFloor()).not.toContain('es2022');
    });

    it('gives the same floor in the form Lightning CSS reads, a version packed in each number', () => {
        const packed = (version: string) => {
            const [major = 0, minor = 0] = version.split('.').map(Number);
            return (major << 16) | (minor << 8);
        };
        const expected = Object.fromEntries(
            browserFloor().map((target) => {
                const [, name = '', version = ''] = /^([a-z]+)(.+)$/.exec(target) ?? [];
                return [name, packed(version)];
            })
        );
        expect(lightningcssFloor()).toEqual(expected);
    });

    /** A page's sheet as Vite builds it, with the floor taken from the kit as the README shows. */
    const built = async (
        transformer: 'postcss' | 'lightningcss',
        css = ':root { --ground: light-dark(#ffffff, #121212); }',
        floor = true
    ) => {
        const root = folder();
        writeFileSync(join(root, 'index.html'), '<link rel="stylesheet" href="./page.css">');
        writeFileSync(join(root, 'page.css'), css);
        await build({
            root,
            logLevel: 'silent',
            configFile: false,
            css:
                transformer === 'lightningcss'
                    ? {
                          transformer,
                          ...(floor ? { lightningcss: { targets: lightningcssFloor() } } : {}),
                      }
                    : { transformer },
            build: { ...(floor ? { target: browserFloor() } : {}), outDir: 'dist' },
        });
        const assets = join(root, 'dist', 'assets');
        const sheet = readdirSync(assets).find((file) => file.endsWith('.css')) ?? '';
        return readFileSync(join(assets, sheet), 'utf8');
    };

    it.each(['postcss', 'lightningcss'] as const)(
        'keeps each light-dark() as written in a build with the %s transformer',
        async (transformer) => {
            expect(await built(transformer)).toContain('light-dark(#fff,#121212)');
        },
        30_000
    );

    /** design-kit's sheets as Vite builds them, at the floor or with Vite's own lower target. */
    const sheetsBuilt = async (transformer: 'postcss' | 'lightningcss', floor: boolean, own = '') =>
        built(
            transformer,
            [...['tokens', 'base'].map((name) => sourceSheet(`${name}.css`)), own].join('\n'),
            floor
        );

    it.each(['postcss', 'lightningcss'] as const)(
        "keeps the page's scheme for what opens from a dark part in a build with the %s transformer",
        async (transformer) => {
            const css = await sheetsBuilt(transformer, true);
            // The part takes its scheme from a name that holds dark.
            expect(css).toMatch(/:where\(\.dk-look-dark\)\{[^}]*--_dk-dark:\s*dark/);
            expect(css).toMatch(/:where\(\.dk-look-dark\)\{[^}]*color-scheme:var\(--_dk-dark\)/);
            expect(css).toContain('color-scheme:var(--_dk-opens)');
            expect(css).not.toContain('--lightningcss-light');
        },
        30_000
    );

    it("keeps the page's colors in a build aimed below the floor, whose switches need the root's plain scheme", async () => {
        const css = await sheetsBuilt('postcss', false);
        // The switches each color is rewritten into, set on the root for each theme.
        expect(css).toMatch(/var\(--lightningcss-light,\s*#fff\)/);
        for (const root of [':root', ':root[data-theme=light]', ':root[data-theme=dark]']) {
            const rules = css.split(`:where(${root}){`).slice(1);
            expect(
                rules.some((rule) => rule.split('}')[0]?.includes('--lightningcss-light:')),
                root
            ).toBe(true);
        }
    }, 30_000);

    it.each(['postcss', 'lightningcss'] as const)(
        "leaves a dark part's ground to the page's theme, as its text is, in a build aimed below the floor with the %s transformer",
        async (transformer) => {
            const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
            const [, section = ''] = reference.split('#### A dark part of a page\n');
            const [, own = ''] = /```css\n([\s\S]*?)```/.exec(section) ?? [];
            const css = await sheetsBuilt(transformer, false, own);
            // The ground the reference sets is rewritten into the switches the part inherits.
            expect(css).toMatch(/\.masthead\{--dk-ground:\s*var\(--lightningcss-light/);
            const part = css.split(':where(.dk-look-dark){').slice(1);
            expect(part).not.toEqual([]);
            for (const rule of part) expect(rule.split('}')[0]).not.toContain('--lightningcss-');
        },
        30_000
    );
});

/*
 * The hash a page names in its policy changes with the script's text, so the script's hash is held
 * to a committed file, and at a bump the changelog's entry for the new version has to say whether
 * it changed from the released one, which the site's pinned release carries. Between releases the
 * script may change with the file, and the bump says so when it comes.
 */
describe('the hash on record', () => {
    const at = (path: string) => new URL(path, import.meta.url);
    const released = createRequire(import.meta.url)('design-kit-release/package.json') as {
        version: string;
    };
    const releasedHash = (
        createRequire(import.meta.url)('design-kit-release/vite') as { themeScriptHash: string }
    ).themeScriptHash;

    it('is the committed hash, so a change to the script moves the file with it', () => {
        expect(readFileSync(at('./theme-script.sha256'), 'utf8').trim()).toBe(themeScriptHash);
    });

    it("is named by the changelog's entry for a new version, as changed or the same", () => {
        const { version } = JSON.parse(readFileSync(at('../package.json'), 'utf8')) as {
            version: string;
        };
        // Until the bump, the released version is this one, and its entry already stands.
        if (version === released.version) return;
        const changelog = readFileSync(at('../CHANGELOG.md'), 'utf8');
        const start = changelog.indexOf(`## ${version}\n`);
        expect(start, `an entry for ${version}`).toBeGreaterThan(-1);
        const rest = changelog.slice(start + version.length + 4);
        const end = rest.indexOf('\n## ');
        const entry = end === -1 ? rest : rest.slice(0, end);
        expect(entry).toContain('`themeScriptHash`');
        if (themeScriptHash === releasedHash)
            expect(entry).toContain('`themeScriptHash` is the same');
        else expect(entry).toContain('`themeScriptHash` changed');
    });
});
