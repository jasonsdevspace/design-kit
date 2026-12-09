import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/*
 * The release script, run against a stand-in for gh that keeps what it was
 * asked to create: the title it was given, and the notes, which are the
 * version's changelog entry with any lead paragraph above it, each paragraph
 * and list item joined into one line.
 */

const SCRIPT = join(import.meta.dirname, 'github-release.sh');

const CHANGELOG = `# Changelog

## 0.6.0

- **Faster.** It is faster.

## 0.5.0

- **Older.** Not this one.
`;

/** Runs the script in a folder of its own, and reads back what the stand-in gh was asked for. */
const release = (
    lead?: string,
    exists = false,
    title = 'ShelfLens engine 0.6.0',
    changelog = CHANGELOG
) => {
    const at = mkdtempSync(join(tmpdir(), 'github-release-'));
    try {
        writeFileSync(join(at, 'CHANGELOG.md'), changelog);
        // "release view" finds nothing, and "release create" keeps its arguments and its notes.
        const gh = join(at, 'gh');
        writeFileSync(
            gh,
            `#!/usr/bin/env bash
if [ "$2" = "view" ]; then exit ${exists ? 0 : 1}; fi
printf '%s\\n' "$@" > "${at}/args"
while [ $# -gt 0 ]; do
    if [ "$1" = "--notes-file" ]; then cp "$2" "${at}/notes"; fi
    shift
done
`
        );
        chmodSync(gh, 0o755);
        // The lead is only the one this call gives, never one the shell running the tests has set.
        const { NOTES_LEAD: _outside, ...env } = process.env;
        execFileSync('bash', [SCRIPT, 'engine-v0.6.0', '0.6.0', 'CHANGELOG.md', title], {
            cwd: at,
            env: {
                ...env,
                PATH: `${at}:${env['PATH'] ?? ''}`,
                GITHUB_STEP_SUMMARY: join(at, 'summary'),
                GITHUB_SERVER_URL: 'https://github.com',
                GITHUB_REPOSITORY: 'o/r',
                ...(lead === undefined ? {} : { NOTES_LEAD: lead }),
            },
        });
        const read = (name: string) =>
            existsSync(join(at, name)) ? readFileSync(join(at, name), 'utf8') : '';
        return { args: read('args').split('\n'), notes: read('notes'), summary: read('summary') };
    } finally {
        rmSync(at, { recursive: true, force: true });
    }
};

describe('the release on GitHub', () => {
    it('takes the title it is given, and the version entry alone as its notes', () => {
        const { args, notes } = release();
        expect(args.slice(0, 5)).toEqual([
            'release',
            'create',
            'engine-v0.6.0',
            '--title',
            'ShelfLens engine 0.6.0',
        ]);
        // The blank line before the next version's heading comes along, as it always has.
        expect(notes).toBe('- **Faster.** It is faster.\n\n');
    });

    it('puts a lead paragraph above the entry when it is given one', () => {
        const { notes } = release('Install with `npm install x@0.6.0`.');
        expect(notes).toBe(
            'Install with `npm install x@0.6.0`.\n\n- **Faster.** It is faster.\n\n'
        );
    });

    it("says on the run's page that it made the release, and links it", () => {
        expect(release().summary).toBe(
            '### Released on GitHub\n\n[ShelfLens engine 0.6.0](https://github.com/o/r/releases/tag/engine-v0.6.0), with the changelog entry as its notes.\n'
        );
    });

    it("leaves a release that exists alone, and says so on the run's page", () => {
        const { args, summary } = release(undefined, true);
        expect(args).toEqual(['']);
        expect(summary).toBe(
            '### On GitHub\n\n[ShelfLens engine 0.6.0](https://github.com/o/r/releases/tag/engine-v0.6.0) was already released, so it was left as it is.\n'
        );
    });

    it('draws each paragraph and list item as one line, as GitHub breaks every line', () => {
        const entry = [
            "An opening paragraph wrapped at the changelog's",
            'column, over three',
            'lines.',
            '',
            '### Added',
            '',
            '- **Wrapped.** A list item wrapped onto',
            '  an indented second line.',
            '  - A nested item, wrapped',
            '    under it.',
            '    1. A numbered item nested',
            '       deeper still.',
            '* A second item.',
            '',
            '```bash',
            'npm install x@0.6.0',
            '- not an item',
            '  nor a line to join',
            '```',
            '',
            '| A table | stays |',
            '| ------- | ----- |',
            '',
            '> A quote',
            '> stays.',
            '',
            '<!-- A comment',
            'stays. -->',
            '',
        ].join('\n');
        const { notes } = release(
            'The lead.',
            false,
            undefined,
            `# Changelog\n\n## 0.6.0\n\n${entry}\n## 0.5.0\n`
        );
        expect(notes).toBe(
            [
                'The lead.',
                '',
                "An opening paragraph wrapped at the changelog's column, over three lines.",
                '',
                '### Added',
                '',
                '- **Wrapped.** A list item wrapped onto an indented second line.',
                '  - A nested item, wrapped under it.',
                '    1. A numbered item nested deeper still.',
                '* A second item.',
                '',
                '```bash',
                'npm install x@0.6.0',
                '- not an item',
                '  nor a line to join',
                '```',
                '',
                '| A table | stays |',
                '| ------- | ----- |',
                '',
                '> A quote',
                '> stays.',
                '',
                '<!-- A comment',
                'stays. -->',
                '',
                '',
            ].join('\n')
        );
    });

    it('escapes the brackets of a title, so they cannot end the link to the release', () => {
        expect(release(undefined, false, 'Engine [beta] 0.6.0').summary).toContain(
            '[Engine \\[beta\\] 0.6.0](https://github.com/o/r/releases/tag/engine-v0.6.0)'
        );
    });
});

/*
 * The lead the kit's release workflow writes, read from release.yml and run by bash with the
 * package's name and a version, so the test holds the line the workflow sends.
 */
describe("the kit's release lead", () => {
    const workflow = readFileSync(
        join(import.meta.dirname, '..', '.github', 'workflows', 'release.yml'),
        'utf8'
    );
    // A command continued over several lines with a trailing backslash is joined into one.
    const line = workflow
        .replace(/\\\n\s*/g, ' ')
        .split('\n')
        .find((l) => l.includes('export NOTES_LEAD='));
    const lead = (): string => {
        if (line === undefined) throw new Error('release.yml exports no NOTES_LEAD');
        return execFileSync(
            'bash',
            [
                '-c',
                `package='@o/kit'; VERSION='1.2.3-rc.4'; ${line.trim()}; printf '%s' "$NOTES_LEAD"`,
            ],
            { encoding: 'utf8' }
        );
    };

    it("links the package's page on npm and the exact version to its own page there", () => {
        expect(lead()).toContain('[`@o/kit`](https://www.npmjs.com/package/@o/kit) on npm');
        expect(lead()).toContain(
            '[`@o/kit@1.2.3-rc.4`](https://www.npmjs.com/package/@o/kit/v/1.2.3-rc.4)'
        );
    });

    it('says the version installs once it is promoted', () => {
        expect(lead()).toContain('Once this version is promoted there');
    });
});
