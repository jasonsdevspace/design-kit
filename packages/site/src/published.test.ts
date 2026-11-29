import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import site from '../package.json' with { type: 'json' };
import { type Named, type Refusal, textKey, walk } from './reach/walk.js';
import { ROUTES } from './routes.js';

/*
 * The site draws the kit a demo installs, the version npm publishes and the site pins exactly, as
 * ShelfLens pins it, so what a visitor sees is what a demo gets and the site's tests hold what
 * ships. Nothing in the site reaches the kit by any other name or path: not the package's own
 * name, which npm links to the workspace beside it, and not the workspace's files. A walk of what
 * the site reaches holds it to that, and a check of its text stays beside the walk as a floor.
 */

const SITE = new URL('../', import.meta.url);
const ROOT = new URL('../../../', import.meta.url);

/** The kit's own package name. */
const KIT_NAME = '@jasonsdevspace/design-kit';

/**
 * Every file the site is built, tested or audited from, leaving out what is built or installed,
 * this test and the walk's own modules, which read whatever path they are given and hold the paths
 * their tests refuse as text.
 */
const sources = [
    ...ROUTES.map(({ file }) => file),
    'vite.config.ts',
    ...['src', 'e2e', 'bench'].flatMap((folder) =>
        readdirSync(new URL(folder, SITE), { recursive: true })
            .map(String)
            .map((file) => `${folder}/${file}`)
    ),
].filter(
    (file) =>
        /\.([mc]?[tj]sx?|css|html)$/.test(file) &&
        !file.endsWith('published.test.ts') &&
        !file.startsWith('src/reach/')
);

/** The kit by its own name, or a path into its sources or its build, anywhere in the site's text. */
const OTHER_WAY = /@jasonsdevspace\/design-kit\/|design-kit\/(src|dist)\//;

/**
 * A path into the kit's workspace from a folder beside it, which the site may write only as a path
 * the walk follows and judges, never in a comment, a string it hands on or anywhere else.
 */
const WORKSPACE = /\.\.\/design-kit(?=['"/])/g;

/**
 * The paths the site's files build at run time, which the walk cannot work out, each named with
 * why it cannot reach the kit's workspace. The site's audit imports the repository's benchmark
 * scripts for the pages' record, so theirs are here too.
 */
const NAMED: readonly Named[] = [
    {
        file: 'packages/site/vite.config.ts',
        text: 'createRequire(import.meta.url).resolve(`design-kit-release/${name}`)',
        why: "A file of the pinned release by its name in the package, asked for only by the names of the release's sheets.",
    },
    {
        file: 'packages/site/vite.config.ts',
        text: 'new URL(value)',
        why: 'The origin the site is served from, read from the environment, which names no file.',
    },
    {
        file: 'packages/site/vite.config.ts',
        text: 'new URL(file, import.meta.url)',
        why: 'Each page of the routes, beside this file, each of which the walk starts from.',
    },
    {
        file: 'packages/site/src/code.test.ts',
        text: 'new URL(`behavior-${String(index)}.shown.tsx`, import.meta.url)',
        why: 'The name of a module the test hands the compiler from memory beside itself, never a file on disk.',
    },
    {
        file: 'packages/site/src/icon.test.ts',
        text: "readFileSync(file, 'utf8')",
        why: "One of the README's marks, each a URL named outright in MARKS, where the walk follows it.",
    },
    {
        file: 'packages/site/src/own-palette.test.ts',
        text: 'createRequire(import.meta.url).resolve(`design-kit-release/${name}`)',
        why: "A file of the pinned release by its name in the package, asked for only by the names of the release's sheets.",
    },
    {
        file: 'packages/site/e2e/site.spec.ts',
        text: "new URL(href ?? '', page.url())",
        why: "A link of the page under test, read against the page's own address, which names no file.",
    },
    {
        file: 'packages/site/e2e/site.spec.ts',
        text: 'new URL(href)',
        why: 'An address the page under test links to, which names no file.',
    },
    {
        file: 'packages/site/e2e/site.spec.ts',
        text: 'new URL(page.url())',
        why: 'The address of the page under test, which names no file.',
    },
    {
        file: 'packages/site/e2e/site.spec.ts',
        text: 'createRequire(import.meta.url).resolve(`design-kit-release/${name}`)',
        why: "A file of the pinned release by its name in the package, asked for only by the names of the release's sheets.",
    },
    {
        file: 'packages/site/bench/lighthouse.ts',
        text: 'new URL(each, DIST)',
        why: "A script or a sheet of the site's own build, which the audit weighs.",
    },
    {
        file: 'packages/site/bench/lighthouse.ts',
        text: 'new URL(file, DIST)',
        why: "A page of the site's own build, which the audit reads for what it downloads.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'new URL(`${name}.md`, BENCHMARKS)',
        why: "A record under docs/benchmarks by its name, as the audit writes the pages' record.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'new URL(`${name}.json`, BENCHMARKS)',
        why: 'The raw results beside a record under docs/benchmarks.',
    },
    {
        file: 'scripts/record.mjs',
        text: "mkdtempSync(join(tmpdir(), 'design-kit-pack-'))",
        why: "A scratch folder of the system's for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'readdirSync(into)',
        why: "That scratch folder, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'readFileSync(join(into, tarball))',
        why: "The tarball npm packed into scratch, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'mkdirSync(dirname(join(unpacked, path)), { recursive: true })',
        why: "The tarball's files laid out in scratch, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'writeFileSync(join(unpacked, path), content)',
        why: "The tarball's files laid out in scratch, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: "readFileSync(join(dist, name), 'utf8')",
        why: "A sheet of the tarball laid out in scratch, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: "import(pathToFileURL(join(dist, 'controls.js')).href)",
        why: "The controls of the tarball laid out in scratch, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/record.mjs',
        text: 'rmSync(into, { recursive: true, force: true })',
        why: "The scratch folder removed, for the package's record, which packs the kit with npm and reads what the tarball holds, as a page installs it.",
    },
    {
        file: 'scripts/summary.mjs',
        text: 'appendFileSync(file, markdown)',
        why: 'The step summary CI names in its environment.',
    },
    {
        file: 'scripts/summary.mjs',
        text: 'readFileSync(tarball)',
        why: "A tarball its caller packed, which the package's summary weighs.",
    },
    {
        file: 'scripts/summary.mjs',
        text: 'statSync(tarball)',
        why: "A tarball its caller packed, which the package's summary weighs.",
    },
    {
        file: 'scripts/summary.mjs',
        text: "readFileSync(first, 'utf8')",
        why: 'A test report named on the command line when the summary runs directly.',
    },
    {
        file: 'scripts/parts.mjs',
        text: "mkdtempSync(join(tmpdir(), 'design-kit-sent-'))",
        why: "A scratch folder of the system's for a bundle's entry, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "writeFileSync(entry, `export { ${names.join(', ')} } from ${JSON.stringify(module)};\\n`)",
        why: "A bundle's entry in that scratch folder, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: 'rmSync(entries, { recursive: true, force: true })',
        why: "That scratch folder removed, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "mkdtempSync(join(tmpdir(), 'design-kit-pages-'))",
        why: "A scratch folder of the system's for pages' entries, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "realpathSync(join(module, '..', '..'))",
        why: "The package folder its caller laid out, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "writeFileSync( page, names.length === 0 ? `import ${JSON.stringify(module)};\\n` : `export { ${names.join(', ')} } from ${JSON.stringify(module)};\\n` )",
        why: "A page's entry in that scratch folder, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "mkdtempSync(join(tmpdir(), 'design-kit-packaged-'))",
        why: "A scratch folder of the system's for the package laid out as npm ships it, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "mkdirSync(join(into, 'dist'))",
        why: "The build folder in that scratch folder, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "copyFileSync(join(folder, 'package.json'), join(into, 'package.json'))",
        why: "The manifest of the package folder its caller names, the kit's workspace, copied to scratch, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: 'readdirSync(sources)',
        why: "The sources of the package folder its caller names, the kit's workspace, compiled in scratch, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "readFileSync(join(sources, file), 'utf8')",
        why: "A source of the package folder its caller names, the kit's workspace, compiled in scratch, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: "writeFileSync(join(into, 'dist', file.replace(/\\.ts$/, '.js')), outputText)",
        why: "A compiled source written to scratch, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/parts.mjs',
        text: 'rmSync(into, { recursive: true, force: true })',
        why: "The scratch folder removed, for the package's record and the controls' budget, which the site's audit only imports through the record.",
    },
    {
        file: 'scripts/repository.mjs',
        text: 'statSync(path, { throwIfNoEntry: false })',
        why: "Each file git lists, for the repository's own checks, a module the audit's summary imports for isRunDirectly beside it.",
    },
    {
        file: 'scripts/repository.mjs',
        text: "readFileSync(path, 'utf8')",
        why: "Each file git lists, for the repository's own checks, a module the audit's summary imports for isRunDirectly beside it.",
    },
    {
        file: 'scripts/repository.mjs',
        text: 'realpathSync(process.argv[1])',
        why: 'The script Node was asked to run, to tell whether a script runs directly.',
    },
];

/** What the walk and the text check refuse from starts in the site, with the names given. */
const check = (
    starts: readonly string[],
    { named = NAMED, texts }: { named?: readonly Named[]; texts?: ReadonlyMap<string, string> } = {}
): { refused: Refusal[]; reached: readonly string[] } => {
    const files = starts.map((file) => fileURLToPath(new URL(file, SITE)));
    const walked = walk({
        root: fileURLToPath(ROOT),
        site: fileURLToPath(SITE),
        kit: KIT_NAME,
        starts: files,
        named,
        ...(texts ? { texts } : {}),
    });
    const floor = files.flatMap((path, index): Refusal[] => {
        const file = `packages/site/${starts[index] ?? ''}`;
        const text = texts?.get(path) ?? readFileSync(path, 'utf8');
        const spans = walked.followed.get(file) ?? [];
        const outside = [...text.matchAll(WORKSPACE)].filter(
            ({ index: at }) => !spans.some(([start, end]) => start <= at && at < end)
        );
        return [
            ...(OTHER_WAY.test(text)
                ? [{ file, at: '', why: 'its text names the kit another way' }]
                : []),
            ...outside.map(({ index: at }) => ({
                file,
                at: text.slice(at, at + 60),
                why: 'its text names the workspace outside a path the walk follows',
            })),
        ];
    });
    return { refused: [...walked.refused, ...floor], reached: walked.reached };
};

describe('the site', () => {
    it('pins the published kit to one exact version', () => {
        expect(site.dependencies['design-kit-release']).toMatch(
            /^npm:@jasonsdevspace\/design-kit@\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/
        );
    });

    it('installs that version from npm, not the workspace', () => {
        const lock = JSON.parse(readFileSync(new URL('package-lock.json', ROOT), 'utf8')) as {
            packages: Record<string, { resolved?: string; version?: string }>;
        };
        const installed = lock.packages['node_modules/design-kit-release'];
        const pinned = site.dependencies['design-kit-release'].split('@').pop();
        expect(installed?.version).toBe(pinned);
        expect(installed?.resolved).toBe(
            `https://registry.npmjs.org/@jasonsdevspace/design-kit/-/design-kit-${String(pinned)}.tgz`
        );
    });

    it('reaches the kit only through the pinned alias', () => {
        expect(sources).toContain('src/pages.tsx');
        const { refused, reached } = check(sources);
        expect(refused).toEqual([]);
        // The walk goes into the kit's workspace, through the examples the pages draw.
        expect(reached).toContain('packages/design-kit/examples/states.tsx');
    });

    it('lets a built path through only where it is named, and meets every name', () => {
        const keyOf = ({ file, text }: { file: string; text: string }) =>
            `${file} ${textKey(text)}`;
        const unnamed = check(sources, { named: [] }).refused.map(({ file, at }) =>
            keyOf({ file, text: at })
        );
        expect(unnamed.sort()).toEqual(NAMED.map(keyOf).sort());
        expect(NAMED.filter(({ why }) => why.trim() === '')).toEqual([]);
    });
});

/*
 * Main's check read the site's text alone, and let through a fixed list of the kit's modules by
 * name. The walk replaces the list, and every string that check refused is still refused, by the
 * text check that stays or by the walk, wherever the site writes it.
 */
describe('the check without a list of allowed modules', () => {
    /** What the check refuses of a file written into the site at a path, with no names. */
    const refusedOf = (file: string, text: string) =>
        check([file], {
            named: [],
            texts: new Map([[fileURLToPath(new URL(file, SITE)), text]]),
        }).refused;

    /** Each way a site's file could write a path, as the specifier it would write. */
    const WAYS: readonly (readonly [string, (path: string) => string])[] = [
        ['an import', (path) => `import '${path}';`],
        ['an export', (path) => `export * from '${path}';`],
        ['a dynamic import', (path) => `await import('${path}');`],
        ['a require', (path) => `require('${path}');`],
        ['a read by URL', (path) => `new URL('${path}', import.meta.url);`],
        ['a comment', (path) => `// '${path}'`],
        ['a string handed on', (path) => `export const at = { path: '${path}' };`],
    ];

    /** The kit's modules by the strings main's check refused, as its own test named them. */
    const REFUSED_ON_MAIN = ['examples/examples', 'examples/games', 'e2e/page', 'smoke/floor'];

    it.each(WAYS)('refuses, in %s, each module main refused by name', (_, write) => {
        for (const module of REFUSED_ON_MAIN)
            for (const [file, path] of [
                ['vite.config.ts', `../design-kit/${module}.js`],
                ['e2e/start.ts', `../../design-kit/${module}.js`],
            ] as const)
                expect(refusedOf(file, write(path)), `${file} ${path}`).not.toEqual([]);
    });

    it.each(WAYS)('refuses, in %s, the kit by its name, its sources and its build', (_, write) => {
        for (const path of [
            `${KIT_NAME}/react`,
            '../design-kit/src/react.js',
            '../design-kit/dist/react.js',
            '../design-kit',
            '../design-kit/',
            '../design-kit/package.json',
            '../design-kit/README.md',
        ])
            expect(refusedOf('vite.config.ts', write(path)), path).not.toEqual([]);
    });

    it('refuses a page or a sheet that names the workspace', () => {
        expect(
            refusedOf('start.html', '<link rel="stylesheet" href="../design-kit/src/tokens.css" />')
        ).not.toEqual([]);
        expect(
            refusedOf('src/start.css', "@import '../../design-kit/src/tokens.css';")
        ).not.toEqual([]);
        expect(
            refusedOf('src/start.css', "/* '../../design-kit/examples/states.js' */")
        ).not.toEqual([]);
    });

    it('lets through the modules main let through, by the paths the site writes', () => {
        for (const module of ['states', 'pieces', 'palette', 'format', 'elements', 'held'])
            expect(
                refusedOf('vite.config.ts', `import '../design-kit/examples/${module}.js';`),
                module
            ).toEqual([]);
        for (const module of ['hear', 'tabs'])
            expect(
                refusedOf('e2e/start.ts', `import '../../design-kit/e2e/${module}.js';`),
                module
            ).toEqual([]);
    });
});
