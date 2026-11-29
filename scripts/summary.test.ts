import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    filesOf,
    lighthouseSummary,
    packageSummary,
    packedOf,
    SHEET_ORDER,
    table,
    withoutComments,
    writeSummary,
} from './summary.mjs';

/*
 * What each check writes to its run's page: a table or a line a reviewer reads at a glance, never
 * the log, and nothing at all outside a run.
 */

const made: string[] = [];
afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('a summary', () => {
    it('lays out a table, keeping a cell with a bar in it whole', () => {
        expect(table(['Page', 'Result'], [['/a|b/', 'Pass']])).toBe(
            '| Page | Result |\n| --- | --- |\n| /a\\|b/ | Pass |\n'
        );
    });

    it('appends to the run summary, and writes nothing outside a run', () => {
        const dir = mkdtempSync(join(tmpdir(), 'summary-'));
        made.push(dir);
        const file = join(dir, 'summary.md');
        writeSummary('one\n', { GITHUB_STEP_SUMMARY: file });
        writeSummary('two\n', { GITHUB_STEP_SUMMARY: file });
        expect(readFileSync(file, 'utf8')).toBe('one\ntwo\n');
        expect(() => {
            writeSummary('nowhere\n', {});
        }).not.toThrow();
    });
});

describe('the Lighthouse summary', () => {
    const gates = { accessibility: 100, performance: 0.9, paint: 2500, shift: 0.1 };

    it('gives a row for each page against the gates, with what the audit found it missed', () => {
        const text = lighthouseSummary(
            [
                {
                    path: '/design-kit/',
                    accessibility: 100,
                    performance: 1,
                    paint: 910,
                    shift: 0,
                    missed: [],
                },
                {
                    path: '/design-kit/controls/',
                    accessibility: 96,
                    performance: 0.88,
                    paint: 2600,
                    shift: 0.12,
                    missed: ['accessibility 96', 'performance 88'],
                },
            ],
            gates
        );
        expect(text).toContain('### Lighthouse');
        expect(text).toContain('| /design-kit/ | 100 | 100 | 910 ms | 0.000 | Pass |');
        expect(text).toContain(
            '| /design-kit/controls/ | 96 | 88 | 2600 ms | 0.120 | Missed: accessibility 96, performance 88 |'
        );
        expect(text).toContain('accessibility 100, performance 90 or more');
    });
});

describe('the package summary', () => {
    it('gives what a page loads first, raw and gzipped, and every file folded away', () => {
        const text = packageSummary(
            {
                name: '@o/kit',
                version: '1.0.0',
                size: 20480,
                files: [
                    { path: 'dist/tokens.css', size: 4096, gzip: 1024 },
                    { path: 'dist/react.js', size: 8192, gzip: 2048 },
                    { path: 'dist/react.d.ts', size: 2048, gzip: 512 },
                    { path: 'README.md', size: 6144, gzip: 2560 },
                ],
            },
            (path) => /\.(css|js)$/.test(path)
        );
        expect(text).toContain('### Package size');
        expect(text).toContain('`@o/kit@1.0.0`, 20.0 KB packed.');
        expect(text).toContain('| dist/tokens.css | 4.0 KB | 1.0 KB |');
        expect(text).toContain('| dist/react.js | 8.0 KB | 2.0 KB |');
        expect(text).toMatch(/<details>\n<summary>Every file in the package<\/summary>/);
        expect(text.indexOf('README.md')).toBeGreaterThan(text.indexOf('<details>'));
    });
});

describe('a sheet without its comments', () => {
    it('loses every comment and blank line, and nothing else', () => {
        const sheet =
            '/*\n * The tokens.\n */\n\n@layer dk.tokens {\n    :where(:root) {\n' +
            '        /* Space. */\n        --dk-space-1: 0.25rem; /* a step */\n    }\n}\n';
        expect(withoutComments(sheet)).toBe(
            '@layer dk.tokens {\n    :where(:root) {\n        --dk-space-1: 0.25rem; \n    }\n}\n'
        );
    });

    it('is measured for each sheet of a packed tarball, and for no other file', () => {
        const dir = mkdtempSync(join(tmpdir(), 'packed-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', 'dist'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"@o/kit","version":"1.0.0"}');
        writeFileSync(
            join(dir, 'package', 'dist', 'tokens.css'),
            '/* A long comment, which a minifier drops. */\n'.repeat(40) + ':root { --a: 1; }\n'
        );
        writeFileSync(join(dir, 'package', 'dist', 'theme.js'), 'export const a = 1;\n');
        const tarball = join(dir, 'kit.tgz');
        // A package with some of the sheets and not the rest is a broken build, said rather than
        // measured.
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        expect(() => packedOf(tarball)).toThrow(/holds some of/);
        for (const name of ['base.css', 'components.css'])
            writeFileSync(join(dir, 'package', 'dist', name), ':root { --b: 1; }\n');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        const { files } = packedOf(tarball);
        const sheet = files.find((file) => file.path === 'dist/tokens.css');
        expect(sheet?.stripped).toBeLessThan(sheet?.gzip ?? 0);
        expect(files.find((file) => file.path === 'dist/theme.js')).not.toHaveProperty('stripped');
    });

    it('measures the sheets joined in the order a page loads them, as their budget does', () => {
        const dir = mkdtempSync(join(tmpdir(), 'packed-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', 'dist'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"@o/kit","version":"1.0.0"}');
        const sheet = (name: string) =>
            `/* The ${name}. */\n` + `:where(.dk-${name}) { color: var(--dk-fg); }\n`.repeat(20);
        for (const name of SHEET_ORDER)
            writeFileSync(join(dir, 'package', 'dist', name), sheet(name.replace('.css', '')));
        const tarball = join(dir, 'kit.tgz');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        const { files, sheets } = packedOf(tarball);
        const joined = SHEET_ORDER.map((name) => withoutComments(sheet(name.replace('.css', ''))));
        expect(sheets).toBe(gzipSync(joined.join('\n')).length);
        // Gzipped together they share what repeats, so they come to less than each on its own.
        const summed = files.reduce((sum, file) => sum + (file.stripped ?? 0), 0);
        expect(sheets ?? summed).toBeLessThan(summed);
    });
});

describe('a packed tarball', () => {
    it('is read file by file from its tar blocks, under the package folder', () => {
        const dir = mkdtempSync(join(tmpdir(), 'packed-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', 'dist'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"@o/kit","version":"1.0.0"}');
        writeFileSync(join(dir, 'package', 'dist', 'tokens.css'), ':root { --a: 1; }\n'.repeat(40));
        const tarball = join(dir, 'kit.tgz');
        execFileSync('tar', ['-czf', tarball, '-C', dir, 'package']);
        const files = filesOf(readFileSync(tarball));
        expect(files.map(({ path }) => path).sort()).toEqual(['dist/tokens.css', 'package.json']);
        expect(files.find(({ path }) => path === 'dist/tokens.css')?.bytes.length).toBe(
            ':root { --a: 1; }\n'.length * 40
        );
    });
});

describe('a summary that cannot be written', () => {
    it('is said in the log and never thrown, so it cannot fail the check it reports', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        try {
            expect(() => {
                writeSummary('text\n', { GITHUB_STEP_SUMMARY: '/nowhere/at/all/summary.md' });
            }).not.toThrow();
            expect(warn).toHaveBeenCalledWith(
                expect.stringContaining("The run's summary could not be written")
            );
        } finally {
            warn.mockRestore();
        }
    });
});

describe('an audit that stopped partway', () => {
    const gates = { accessibility: 100, performance: 0.9, paint: 2500, shift: 0.1 };

    it('still gives a page measured for accessibility alone', () => {
        const text = lighthouseSummary(
            [{ path: '/about/', accessibility: 100, missed: ['stopped before performance'] }],
            gates
        );
        expect(text).toContain(
            '| /about/ | 100 | Not measured | Not measured | Not measured | Missed: stopped before performance |'
        );
    });

    it('says it measured nothing, rather than giving an empty table', () => {
        expect(lighthouseSummary([], gates)).toBe(
            '### Lighthouse\n\nThe audit stopped before it measured a page.\n'
        );
    });
});

describe('a packed path too long for the tar header', () => {
    it('is read whole from the pax header before it', () => {
        const dir = mkdtempSync(join(tmpdir(), 'long-'));
        made.push(dir);
        const deep = join('package', 'dist', `${'a'.repeat(160)}`, 'file.css');
        mkdirSync(join(dir, deep, '..'), { recursive: true });
        writeFileSync(join(dir, 'package', 'package.json'), '{"name":"k","version":"1.0.0"}');
        writeFileSync(join(dir, deep), 'a { color: red; }');
        const tarball = join(dir, 'k.tgz');
        execFileSync('tar', ['--format=pax', '-czf', tarball, '-C', dir, 'package']);
        const paths = filesOf(readFileSync(tarball)).map(({ path }) => path);
        expect(paths).toContain(`dist/${'a'.repeat(160)}/file.css`);
    });
});

describe('a packed path written another way', () => {
    /**
     * A tarball of one file at `path` under `package/`, written in the first of `formats` the
     * machine's tar knows, since GNU tar and BSD tar name the GNU format differently.
     */
    const packed = (path: string, ...formats: string[]) => {
        const dir = mkdtempSync(join(tmpdir(), 'format-'));
        made.push(dir);
        mkdirSync(join(dir, 'package', path, '..'), { recursive: true });
        writeFileSync(join(dir, 'package', path), 'a { color: red; }');
        const tarball = join(dir, 'k.tgz');
        const written = formats.some((format) => {
            try {
                execFileSync('tar', [`--format=${format}`, '-czf', tarball, '-C', dir, 'package'], {
                    stdio: 'ignore',
                });
                return true;
            } catch {
                return false;
            }
        });
        if (!written) throw new Error(`tar knows none of ${formats.join(', ')}`);
        return filesOf(readFileSync(tarball)).map(({ path: found }) => found);
    };

    it('reads a long path from the long name entry GNU tar writes', () => {
        const long = `dist/${'b'.repeat(160)}/file.css`;
        expect(packed(long, 'gnu', 'gnutar')).toContain(long);
    });

    it('reads a pax path whole, a newline in it and all', () => {
        // Long enough that tar has to put it in a pax header.
        const path = `dist/${'c'.repeat(160)}/a\nb.css`;
        expect(packed(path, 'pax')).toContain(path);
    });
});
