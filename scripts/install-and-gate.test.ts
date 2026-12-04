// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/*
 * Two promises no workflow linter checks: the kit runs nothing of its own when it is installed, and
 * the required Browser tests job waits on every Chromium and site job and fails when any of them
 * did, so a browser job added to CI cannot pass a pull request unseen.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

interface Job {
    readonly needs?: readonly string[];
    readonly if?: string;
    readonly steps?: readonly { readonly run?: string; readonly env?: Record<string, string> }[];
}

describe('the kit and CI', () => {
    it('publish a kit that runs no script of its own when it is installed', () => {
        const manifest = JSON.parse(read('packages/design-kit/package.json')) as {
            scripts?: Record<string, string>;
        };
        expect(
            Object.keys(manifest.scripts ?? {}).filter((name) =>
                /^(?:pre|post)?install$/.test(name)
            )
        ).toEqual([]);
    });

    it('keep the required Browser tests as a gate on every Chromium and site job', () => {
        const { jobs } = parse(read('.github/workflows/ci.yml')) as {
            jobs: Record<string, Job>;
        };
        const browserJobs = Object.entries(jobs)
            .filter(([, job]) =>
                (job.steps ?? []).some(({ run }) =>
                    /--project chromium|playwright test packages\/site/.test(run ?? '')
                )
            )
            .map(([id]) => id);
        const gate = jobs['browser'];
        expect(browserJobs).toContain('chromium');
        expect(browserJobs).toContain('site-kit');
        expect(browserJobs).toContain('site');
        expect([...(gate?.needs ?? [])].sort()).toEqual(browserJobs.sort());
        // Without it a failed job skips the gate, and GitHub counts a skipped required check as
        // passed.
        expect(gate?.if).toBe('always()');
        expect(gate?.steps?.[0]?.env?.['RESULTS']).toBe("${{ join(needs.*.result, ' ') }}");
        expect(gate?.steps?.[0]?.run).toMatch(/\[ "\$result" = success \] \|\| exit 1/);
    });
});
