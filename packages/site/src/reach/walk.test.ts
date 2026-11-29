import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { type Named, walk } from './walk.js';

/*
 * Each form the walk reads, written into a repository laid out as this one is, with the kit's
 * workspace beside the site, the kit's package linked to it as npm links a workspace, and the
 * release installed from npm. Every fixture that reaches the kit other than through the release
 * must be refused, and each says why, so a fixture refused for the wrong reason fails too.
 */

const KIT_NAME = '@jasonsdevspace/design-kit';

/** The reasons the walk gives, by what each refusal means here. */
const OWN = "it lands in the kit's own files";
const WORKSPACE = "it reads the kit's workspace rather than the release";
const ITSELF = "it lands on the kit's workspace itself";
const BUILT = 'it builds a path at run time';
const PLACE = 'it reads a path the walk cannot place';
const PACKAGE = "it names the kit's package, which links to its workspace";

let root = '';

/** Writes a file of the fixture repository, its folders with it. */
const put = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
};

/** Links a path of the fixture repository to a target, written relative to the link. */
const link = (file: string, target: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    symlinkSync(target, join(root, file));
};

beforeAll(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'site-reach-')));
    put('package.json', JSON.stringify({ name: 'repo', workspaces: ['packages/*'] }));
    put('packages/design-kit/package.json', JSON.stringify({ name: KIT_NAME, files: ['dist'] }));
    put(
        'packages/design-kit/tsconfig.build.json',
        // A comment, as a settings file may hold.
        '{ /* the build */ "compilerOptions": { "rootDir": "src", "outDir": "dist" } }'
    );
    put('packages/design-kit/src/react.tsx', 'export const Button = 1;\n');
    put('packages/design-kit/src/tokens.css', ':root { --dk-bg: white; }\n');
    put('packages/design-kit/dist/react.js', 'export const Button = 1;\n');
    put('packages/design-kit/README.md', '# The kit\n');
    put('packages/design-kit/examples/clean.ts', 'export const clean = 1;\n');
    put(
        'packages/design-kit/examples/typed.ts',
        "import type { Button } from '../src/react.js';\nexport type Typed = typeof Button;\n"
    );
    put(
        'packages/design-kit/examples/runs.ts',
        "import { Button } from '../src/react.js';\nexport const runs = Button;\n"
    );
    put(
        'packages/design-kit/examples/reads.ts',
        "import { readFileSync } from 'node:fs';\n" +
            "export const reads = readFileSync(new URL('../README.md', import.meta.url), 'utf8');\n"
    );
    put(
        'packages/design-kit/examples/onward.ts',
        "export { runs } from './runs.js';\nexport { clean } from './clean.js';\n"
    );
    put('packages/site/package.json', JSON.stringify({ name: 'site' }));
    put('packages/site/src/site.css', "@import 'design-kit-release/tokens.css';\n");
    put(
        'packages/site/src/script.ts',
        "import { Button } from 'design-kit-release/react';\nvoid Button;\n"
    );
    put('packages/site/src/kit.css', "@import '../../design-kit/src/tokens.css';\n");
    put(
        'node_modules/design-kit-release/package.json',
        JSON.stringify({ name: KIT_NAME, version: '1.0.0' })
    );
    put('node_modules/design-kit-release/dist/react.js', 'export const Button = 1;\n');
    link('node_modules/@jasonsdevspace/design-kit', '../../packages/design-kit');
    link('node_modules/linked-release', '../packages/design-kit');
    link('packages/site/src/linked', '../../design-kit/src');
    link('packages/site/src/tokens-link.css', '../../design-kit/src/tokens.css');
    link('packages/site/src/nowhere', '../../design-kit/gone');
    link('packages/site/src/linked-start.ts', '../../design-kit/src/react.tsx');
});

afterAll(() => {
    rmSync(root, { recursive: true, force: true });
});

/** What the walk refuses from a start written at a path in the fixture repository, with why. */
const refusedFrom = (file: string, text: string, named: readonly Named[] = []) =>
    walk({
        root,
        site: join(root, 'packages/site'),
        kit: KIT_NAME,
        starts: [join(root, file)],
        named,
        texts: new Map([[join(root, file), text]]),
    }).refused.map(({ why }) => why);

/** What the walk refuses from a module in the site's sources. */
const fromModule = (text: string, named: readonly Named[] = []) =>
    refusedFrom('packages/site/src/start.ts', text, named);

describe('the walk of what the site reaches', () => {
    describe('reads every way a module names another', () => {
        it.each([
            ['an import', "import { Button } from '../../design-kit/src/react.js';"],
            ['an import for its effects', "import '../../design-kit/src/react.js';"],
            ['an export from a module', "export { Button } from '../../design-kit/src/react.js';"],
            ['an export of everything', "export * from '../../design-kit/src/react.js';"],
            ['a dynamic import', "await import('../../design-kit/src/react.js');"],
            ['a dynamic import of a template', 'await import(`../../design-kit/src/react.js`);'],
            ['a require', "require('../../design-kit/src/react.js');"],
            ['a require by a key', "globalThis['require']('../../design-kit/src/react.js');"],
            [
                'a createRequire',
                "import { createRequire } from 'node:module';\n" +
                    "createRequire(import.meta.url)('../../design-kit/src/react.js');",
            ],
            [
                "a createRequire's resolve",
                "import { createRequire as make } from 'node:module';\n" +
                    "make(import.meta.url).resolve('../../design-kit/src/react.js');",
            ],
            [
                'a createRequire from a namespace',
                "import * as module from 'node:module';\n" +
                    "module.createRequire(import.meta.filename)('../../design-kit/src/react.js');",
            ],
            ['a require.resolve', "require.resolve('../../design-kit/src/react.js');"],
            ['an import.meta.resolve', "import.meta.resolve('../../design-kit/src/react.js');"],
            [
                'an import equal to a require',
                "import kit = require('../../design-kit/src/react.js');",
            ],
            ['a read by URL', "new URL('../../design-kit/src/tokens.css', import.meta.url);"],
            [
                'a URL by globalThis',
                "new globalThis.URL('../../design-kit/src/tokens.css', import.meta.url);",
            ],
            ['a URL parsed', "URL.parse('../../design-kit/src/tokens.css', import.meta.url);"],
            [
                'a URL from a URL kept in a name',
                "const KIT = new URL('../../design-kit/', import.meta.url);\n" +
                    "export const tokens = new URL('src/tokens.css', KIT);",
            ],
            [
                'a JSON import',
                "import kit from '../../design-kit/package.json' with { type: 'json' };\nvoid kit;",
            ],
        ])('refuses %s that reaches the kit', (_, text) => {
            expect(fromModule(text)).toContain(OWN);
        });

        it('erases an import or an export of types alone', () => {
            expect(
                fromModule(
                    "import type { Button } from '../../design-kit/src/react.js';\n" +
                        "export type { Button as Kept } from '../../design-kit/src/react.js';\n" +
                        "import type kit = require('../../design-kit/src/react.js');\n" +
                        "export type Loaded = typeof import('../../design-kit/src/react.js');\n"
                )
            ).toEqual([]);
        });

        it('keeps an import whose names are each a type, which still runs the module', () => {
            expect(
                fromModule("import { type Button } from '../../design-kit/src/react.js';")
            ).toContain(OWN);
        });

        it('finds a load only in a call or a new, never in a name in a type, a parameter or a key', () => {
            expect(
                fromModule(
                    'const wait = new Promise<void>((resolve) => { resolve(); });\n' +
                        'let at: URL | undefined;\n' +
                        'const keys = { resolve: 1, require: 2, URL: 3 };\n' +
                        'void wait; void at; void keys;\n'
                )
            ).toEqual([]);
        });

        it('lets through the release by its alias, from a module and a sheet', () => {
            expect(
                fromModule(
                    "import { Button } from 'design-kit-release/react';\n" +
                        "import { createRequire } from 'node:module';\n" +
                        "createRequire(import.meta.url).resolve('design-kit-release/package.json');\n" +
                        "import { readFileSync } from 'node:fs';\n" +
                        "readFileSync(new URL('site.css', import.meta.url), 'utf8');\n" +
                        'void Button;\n'
                )
            ).toEqual([]);
        });
    });

    describe('refuses a path built at run time unless it is named', () => {
        it.each([
            ['a template', 'await import(`../../design-kit/src/${process.argv[2]}.js`);'],
            ['a sum', "require('../../design-kit/src/' + process.argv[2]);"],
            ['a name', 'const at = process.argv[2];\nawait import(at);'],
            ['a URL from a name', 'new URL(process.argv[2], import.meta.url);'],
            [
                'a createRequire from a base it cannot place',
                "import { createRequire } from 'node:module';\n" +
                    "createRequire(process.argv[2]).resolve('x');",
            ],
        ])('as %s', (_, text) => {
            expect(fromModule(text).length).toBeGreaterThan(0);
            expect(fromModule(text).every((why) => why === BUILT || why.includes('require'))).toBe(
                true
            );
        });

        it('reads through the file module with a path it cannot place', () => {
            expect(
                fromModule(
                    "import { readFileSync } from 'node:fs';\nreadFileSync(process.argv[2]);"
                )
            ).toEqual([PLACE]);
        });

        it('lets a built path through by its file and text, and refuses a name it never meets', () => {
            const text = 'await import(`./${process.argv[2]}.js`);';
            const named = {
                file: 'packages/site/src/start.ts',
                text: 'import(`./${process.argv[2]}.js`)',
                why: 'a test',
            };
            expect(fromModule(text, [named])).toEqual([]);
            expect(fromModule('export {};', [named])).toEqual([
                'it is named but the walk never meets it',
            ]);
        });

        it('reads a name for its text without the spaces and the trailing commas a formatter moves', () => {
            const text = 'await import(\n    `./${process.argv[2]}.js`,\n);';
            const named = {
                file: 'packages/site/src/start.ts',
                text: 'import(`./${process.argv[2]}.js`)',
                why: 'a test',
            };
            expect(fromModule(text, [named])).toEqual([]);
        });
    });

    describe('follows a start that names a package as Node and a URL each would', () => {
        it("refuses the kit's own package name, which npm links to the workspace", () => {
            expect(fromModule(`import { Button } from '${KIT_NAME}/react';`)).toEqual([PACKAGE]);
            expect(fromModule(`import '${KIT_NAME}';`)).toEqual([PACKAGE]);
        });

        it('refuses another name that links to the workspace', () => {
            expect(fromModule("import 'linked-release/react';")).toEqual([PACKAGE]);
        });

        it('reads a package-like start of a URL against the module, where it can reach the kit', () => {
            expect(
                refusedFrom(
                    'packages/start.ts',
                    "new URL('design-kit/src/tokens.css', import.meta.url);"
                )
            ).toEqual([OWN]);
            expect(refusedFrom('packages/start.ts', "import 'design-kit/src/react.js';")).toEqual([
                'it names a package that is not installed',
            ]);
        });

        it('refuses a package it cannot find, or a subpath of its own imports', () => {
            expect(fromModule("import 'not-installed';")).toEqual([
                'it names a package that is not installed',
            ]);
            expect(fromModule("import '#kit';")).toEqual([
                "it names a subpath of the package's own imports",
            ]);
        });
    });

    describe('reads a file: start as the path it names', () => {
        it.each([
            ['an import', (at: string) => `import '${at}/src/react.tsx';`],
            ['a URL with no base', (at: string) => `new URL('${at}/src/tokens.css');`],
            [
                'a URL with a base',
                (at: string) => `new URL('${at}/src/tokens.css', import.meta.url);`,
            ],
            [
                'a read',
                (at: string) =>
                    `import { readFileSync } from 'node:fs';\nreadFileSync('${at.slice('file://'.length)}/src/tokens.css');`,
            ],
        ])('in %s', (_, text) => {
            expect(fromModule(text(`file://${root}/packages/design-kit`))).toEqual([OWN]);
        });
    });

    describe('resolves a start ending in . or .. a folder higher than its last slash', () => {
        it.each([
            ['an import of the kit by its folder', "import '../../design-kit/src/..';", ITSELF],
            ['a URL', "new URL('../../design-kit/examples/..', import.meta.url);", ITSELF],
            [
                'a URL to a folder with its slash',
                "new URL('../../design-kit/examples/../', import.meta.url);",
                ITSELF,
            ],
            ['a require', "require('../../design-kit/src/react.tsx/..');", OWN],
            [
                'an import of a folder in the workspace',
                "import('../../design-kit/examples/.');",
                WORKSPACE,
            ],
            [
                'a URL with the dots escaped',
                "new URL('%2e%2e/%2E%2E/design-kit/src/tokens.css', import.meta.url);",
                OWN,
            ],
            [
                'a URL of a folder that holds the kit',
                "new URL('../..', import.meta.url);",
                "it lands on a folder that holds the kit's workspace",
            ],
        ])('in %s', (_, text, why) => {
            expect(fromModule(text)).toEqual([why]);
        });
    });

    describe('follows links', () => {
        it('in a folder of the path', () => {
            expect(fromModule("import { Button } from './linked/react.js';")).toEqual([OWN]);
            expect(fromModule("new URL('./linked/tokens.css', import.meta.url);")).toEqual([OWN]);
        });

        it('to a file, from a sheet', () => {
            expect(
                refusedFrom('packages/site/src/start.css', "@import './tokens-link.css';")
            ).toEqual([OWN]);
        });

        it('and refuses one that leads nowhere', () => {
            expect(fromModule("new URL('./nowhere/x.css', import.meta.url);")).toEqual([
                'it reaches through a link that leads nowhere',
            ]);
        });
    });

    describe('reads through the file module with paths from join and resolve', () => {
        it.each([
            [
                'join',
                "readFileSync(join(import.meta.dirname, '../../design-kit/src/tokens.css'));",
                OWN,
            ],
            ['resolve', "readdirSync(resolve(import.meta.dirname, '../../design-kit'));", ITSELF],
            [
                'a path from a URL',
                "readFileSync(fileURLToPath(new URL('.', import.meta.url)) + '../../design-kit/src/tokens.css');",
                OWN,
            ],
            [
                'a link and then .., which the file system takes after the link',
                "readFileSync(import.meta.dirname + '/linked/../src/react.tsx');",
                OWN,
            ],
            [
                'a file of the workspace the kit does not build',
                "readFileSync(join(import.meta.dirname, '../../design-kit/README.md'));",
                WORKSPACE,
            ],
            [
                'the promises of the module',
                "fs.promises.readFile(join(import.meta.dirname, '../../design-kit/README.md'));",
                WORKSPACE,
            ],
            [
                'a copy, which takes two paths',
                "fs.cpSync(join(import.meta.dirname, 'x'), join(import.meta.dirname, '../../design-kit/src/x'));",
                OWN,
            ],
            [
                'a relative path, read from wherever the process runs',
                "readFileSync('packages/design-kit/README.md');",
                PLACE,
            ],
            [
                'a resolve from a relative start',
                "readFileSync(resolve('packages/design-kit/README.md'));",
                PLACE,
            ],
        ])('by %s', (_, call, why) => {
            expect(
                fromModule(
                    "import * as fs from 'node:fs';\n" +
                        "import { readFileSync, readdirSync } from 'node:fs';\n" +
                        "import { join, resolve } from 'node:path';\n" +
                        "import { fileURLToPath } from 'node:url';\n" +
                        call
                )
            ).toEqual([why]);
        });

        it('refuses a reader passed on, where the walk cannot see what it reads', () => {
            expect(
                fromModule(
                    "import { readFileSync } from 'node:fs';\nexport const read = ['a'].map(readFileSync);"
                )
            ).toEqual(['it passes on a loader the walk cannot follow']);
        });
    });

    describe("follows the kit's other modules on", () => {
        it('lets through one that takes nothing of the kit, or only its types', () => {
            expect(
                fromModule(
                    "import { clean } from '../../design-kit/examples/clean.js';\n" +
                        "import type { Typed } from '../../design-kit/examples/typed.js';\n" +
                        "import '../../design-kit/examples/typed.js';\nvoid clean;\n"
                )
            ).toEqual([]);
        });

        it('refuses one that runs the kit, or reads the workspace, or leads to one that does', () => {
            expect(fromModule("import '../../design-kit/examples/runs.js';")).toEqual([OWN]);
            expect(fromModule("import '../../design-kit/examples/reads.js';")).toEqual([WORKSPACE]);
            expect(fromModule("import '../../design-kit/examples/onward.js';")).toEqual([OWN]);
        });

        it('refuses a file of the workspace read as text, by a query', () => {
            expect(
                fromModule("import text from '../../design-kit/examples/clean.ts?raw';\nvoid text;")
            ).toEqual([WORKSPACE]);
        });
    });

    describe('refuses a loader it cannot see used', () => {
        it.each([
            [
                'a name declared again, which could be another binding',
                "import { pathToFileURL } from 'node:url';\n" +
                    "const KIT = new URL('./safe/', import.meta.url);\n" +
                    'export const at = () => {\n' +
                    "    const KIT = pathToFileURL(process.cwd() + '/packages/design-kit/');\n" +
                    "    return new URL('src/tokens.css', KIT);\n" +
                    '};',
                BUILT,
            ],
            [
                'a require maker taken out by name',
                "const { createRequire: make } = await import('node:module');\nvoid make;",
                'it passes on a loader the walk cannot follow',
            ],
            [
                'a file function taken out by name',
                "import * as fs from 'node:fs';\nconst { readFileSync } = fs;\nvoid readFileSync;",
                'it passes on a loader the walk cannot follow',
            ],
            [
                'the URL kept in a name',
                "const U = URL;\nnew U('../../design-kit/src/tokens.css', import.meta.url);",
                'it passes on a loader the walk cannot follow',
            ],
            [
                'the file module loaded at run time',
                "await import('node:fs');",
                'it loads the file module by a name the walk cannot follow',
            ],
            [
                "Node's own module required",
                "require('node:module');",
                'it loads the file module by a name the walk cannot follow',
            ],
            [
                'the file module asked of the process',
                "process.getBuiltinModule('node:fs');",
                'it loads the file module by a name the walk cannot follow',
            ],
            [
                'a worker of a URL',
                "new Worker(new URL('../../design-kit/src/react.tsx', import.meta.url));",
                OWN,
            ],
            [
                'a worker of a path read from the process',
                "new Worker('../../design-kit/src/react.tsx');",
                'it runs a module from a path the walk cannot place',
            ],
        ])('such as %s', (_, text, why) => {
            expect(fromModule(text)).toContain(why);
        });

        it('lets a URL be compared or asked of, which loads nothing', () => {
            expect(
                fromModule(
                    'export const isUrl = (at: unknown) => at instanceof URL && URL.canParse(String(at));'
                )
            ).toEqual([]);
        });
    });

    it('refuses a start of the site linked to a file of the kit, which Node runs from the kit', () => {
        const start = join(root, 'packages/site/src/linked-start.ts');
        const { refused } = walk({
            root,
            site: join(root, 'packages/site'),
            kit: KIT_NAME,
            starts: [start],
        });
        expect(refused.map(({ why }) => why)).toEqual([OWN]);
    });

    describe('refuses what it cannot follow', () => {
        it.each([
            [
                'a glob',
                "import.meta.glob('../../design-kit/src/*.tsx');",
                'it uses a part of import.meta the walk does not know',
            ],
            [
                'a require kept for later',
                "import { createRequire } from 'node:module';\nconst load = createRequire(import.meta.url);\nload('x');",
                'it makes a require the walk cannot follow',
            ],
            [
                'a module it cannot find',
                "import './missing.js';",
                'it names a module the walk cannot find',
            ],
            ['code built from text', 'eval("import(\'x\')");', 'it runs code the walk cannot read'],
            [
                'code built by Function',
                'new Function("return import(\'x\')");',
                'it builds code the walk cannot read',
            ],
            ['a module it cannot parse', 'import { from;', 'the walk cannot parse it'],
            [
                'a data: module',
                "import 'data:text/javascript,export default 1';",
                'it names a data: URL the walk cannot follow',
            ],
        ])('such as %s', (_, text, why) => {
            expect(fromModule(text)).toContain(why);
        });
    });

    describe("reads a sheet's @import and url()", () => {
        it.each([
            ['an @import of a string', "@import '../../design-kit/src/tokens.css';", OWN],
            [
                'an @import of a url()',
                '@import url("../../design-kit/src/tokens.css") layer(kit);',
                OWN,
            ],
            ['an @import of a bare url()', '@import url(../../design-kit/src/tokens.css);', OWN],
            ['a url()', '.a { background: url(../../design-kit/src/mark.svg); }', OWN],
            [
                'an image-set()',
                ".a { background: image-set('../../design-kit/src/a.png' 1x); }",
                OWN,
            ],
            ['the kit by its package name', `@import '${KIT_NAME}/tokens.css';`, PACKAGE],
            ['a sheet that imports the kit', "@import './kit.css';", OWN],
            ['a sheet linked to the kit', "@import './tokens-link.css';", OWN],
            ['an @import it cannot read', '@import theme;', 'an @import the walk cannot read'],
            [
                'an at-rule with an escape',
                "@\\69mport '../../design-kit/src/tokens.css';",
                'an at-rule the walk cannot read',
            ],
            [
                'a url() with an escape',
                '.a { background: u\\72l(../../design-kit/src/mark.svg); }',
                'a function the walk cannot read',
            ],
        ])('refuses %s that reaches the kit', (_, text, why) => {
            expect(refusedFrom('packages/site/src/start.css', text)).toEqual([why]);
        });

        it('lets through the release and what a comment holds', () => {
            expect(
                refusedFrom(
                    'packages/site/src/start.css',
                    "/* @import '../../design-kit/src/tokens.css'; */\n@import 'design-kit-release/tokens.css';\n" +
                        ".a { background: url('data:image/svg+xml,<svg/>'); content: 'url(../../design-kit/src/x)'; }\n"
                )
            ).toEqual([]);
        });
    });

    describe("reads a page's script and link tags", () => {
        /** What the walk refuses from a page at the site's folder, a folder down. */
        const fromPage = (body: string) =>
            refusedFrom(
                'packages/site/page/index.html',
                `<!doctype html>\n<html><head>${body}</head></html>\n`
            );

        it.each([
            [
                'a script',
                '<script type="module" src="../../design-kit/src/react.tsx"></script>',
                OWN,
            ],
            [
                'a script from the site',
                '<script type="module" src="/../design-kit/src/react.tsx"></script>',
                OWN,
            ],
            ['a sheet', '<link rel="stylesheet" href="../../design-kit/src/tokens.css" />', OWN],
            [
                'a sheet by an absolute path',
                `<link rel="stylesheet" href="/@fs${'ROOT'}/packages/design-kit/src/tokens.css" />`,
                OWN,
            ],
            ['a sheet that imports the kit', '<link rel="stylesheet" href="/src/kit.css" />', OWN],
            [
                'a module preloaded',
                '<link rel="modulepreload" href="../../design-kit/src/react.tsx" />',
                OWN,
            ],
            [
                'a script in the page',
                '<script type="module">import "../../design-kit/src/react.js";</script>',
                OWN,
            ],
            [
                'a sheet in the page',
                "<style>@import '../../design-kit/src/tokens.css';</style>",
                OWN,
            ],
            [
                'a style attribute',
                '<div style="background: url(../../design-kit/src/mark.svg)"></div>',
                OWN,
            ],
            [
                'a path written as references',
                '<img src="&#46;&#46;/&#x2e;&#x2E;/design-kit/src/mark.svg" />',
                OWN,
            ],
            [
                'a picture by srcset',
                '<img srcset="a.png 1x, ../../design-kit/src/mark.svg 2x" />',
                OWN,
            ],
            [
                'a second src, which the walk reads as well as the first',
                '<script type="module" src="/src/script.ts" src="../../design-kit/src/react.tsx"></script>',
                OWN,
            ],
            [
                'a frame with markup of its own',
                '<iframe srcdoc="<p>x</p>"></iframe>',
                'a frame whose markup the walk does not read',
            ],
            ['a base', '<base href="/" />', 'a base the walk does not follow'],
            [
                'an import map',
                '<script type="importmap">{}</script>',
                'an import map the walk does not follow',
            ],
            ['a tag it cannot read', '<img src="a.png" / alt="b" />', 'a tag the walk cannot read'],
            [
                'a reference it does not know',
                '<img src="&dot;&dot;/x.svg" />',
                'a character reference in it the walk cannot read',
            ],
        ])('refuses %s', (_, body, why) => {
            expect(fromPage(body.replace('ROOT', root))).toEqual([why]);
        });

        it("lets through the site's own sheet and script and what a comment holds", () => {
            expect(
                fromPage(
                    '<link rel="stylesheet" href="/src/site.css" />\n' +
                        '<script type="module" src="/src/script.ts"></script>\n' +
                        '<!-- <script src="../../design-kit/src/react.tsx"></script> -->\n' +
                        '<meta http-equiv="Content-Security-Policy" content="<!-- policy -->" />'
                )
            ).toEqual([]);
        });
    });
});
