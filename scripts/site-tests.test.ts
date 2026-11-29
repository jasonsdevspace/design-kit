// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { reachedOutsideSite } from './reach.js';
import { changedFiles, isSiteInput, runsSiteTests } from './site-tests.mjs';

/*
 * The Chromium shards run the site's tests against the release the site pins only where a change
 * could alter what they find: on a push, which main and a release's tag are, and on a pull request
 * that touches what the site reads. A pull request whose changed files cannot be read runs them,
 * so a failure to read never hides one. What the site reads is held to its imports, as
 * scripts/reach.ts walks them.
 */
describe('the site tests against the pinned release', () => {
    it('run on a push, a release and a call from one, whatever changed', () => {
        for (const event of ['push', 'workflow_call', 'workflow_dispatch'])
            expect(runsSiteTests(event, ['packages/design-kit/e2e/toast.spec.tsx'])).toBe(true);
    });

    it('run on a pull request that touches what the site reads', () => {
        for (const file of [
            'packages/site/src/pages.tsx',
            'packages/site/package.json',
            'packages/design-kit/src/toast.ts',
            'packages/design-kit/examples/pieces.tsx',
            'packages/design-kit/e2e/hear.ts',
            'packages/design-kit/e2e/tabs.ts',
            'scripts/reach.ts',
            '.github/readme/mark-light.svg',
            'package-lock.json',
            'package.json',
            '.nvmrc',
            'tsconfig.json',
            'playwright.config.ts',
            '.github/workflows/ci.yml',
        ])
            expect(
                runsSiteTests('pull_request', ['packages/design-kit/e2e/toast.spec.tsx', file]),
                file
            ).toBe(true);
    });

    it('stay off on a pull request that touches nothing the site reads', () => {
        expect(
            runsSiteTests('pull_request', [
                'packages/design-kit/e2e/toast.spec.tsx',
                'packages/design-kit/e2e/engines.ts',
                'packages/design-kit/REFERENCE.md',
                'docs/decisions/0019-a-closing-panel-hands-focus-back-only-where-the-visitors-place-was-in-it.md',
                '.github/workflows/message.yml',
                'packages/sites/notes.md',
                'docs/package-lock.json',
            ])
        ).toBe(false);
    });

    it('read a file moved out of the site under both its paths, so the move runs them', () => {
        const repo = mkdtempSync(join(tmpdir(), 'site-tests-'));
        try {
            const git = (...args: string[]) =>
                execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
                    cwd: repo,
                    stdio: 'ignore',
                });
            git('init', '-q');
            mkdirSync(join(repo, 'packages/site/src'), { recursive: true });
            writeFileSync(join(repo, 'packages/site/src/a.ts'), 'export const a = 1;\n'.repeat(20));
            git('add', '.');
            git('commit', '-q', '-m', 'one');
            mkdirSync(join(repo, 'docs'));
            git('mv', 'packages/site/src/a.ts', 'docs/a.ts');
            git('commit', '-q', '-m', 'two');
            const changed = changedFiles(repo);
            expect(changed?.sort()).toEqual(['docs/a.ts', 'packages/site/src/a.ts']);
            expect(runsSiteTests('pull_request', changed)).toBe(true);
        } finally {
            rmSync(repo, { recursive: true, force: true });
        }
    });

    it('run on a pull request whose changed files could not be read', () => {
        expect(runsSiteTests('pull_request', null)).toBe(true);
        expect(runsSiteTests('pull_request', [])).toBe(true);
    });
});

describe('what the site reads', () => {
    it('reaches files outside the site', () => {
        expect(reachedOutsideSite().outside).toContain('packages/design-kit/src/react.tsx');
    });

    it('is named in full among the inputs the decision counts', () => {
        expect(reachedOutsideSite().outside.filter((file) => !isSiteInput(file))).toEqual([]);
    });

    it('is followed through every relative path it names', () => {
        expect(reachedOutsideSite().unresolved).toEqual([]);
    });
});
