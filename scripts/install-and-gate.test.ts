// @vitest-environment node
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

/*
 * Promises no workflow linter checks: the kit runs nothing of its own when it is installed, the
 * required Browser tests job waits on every job that runs browser tests, in each engine and over
 * the site, and fails when any of them did, so a browser job added to CI cannot pass a pull request
 * unseen, and the deploy puts only the commit at the head of main on Pages.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

interface Step {
    readonly id?: string;
    readonly name?: string;
    readonly if?: string;
    readonly uses?: string;
    readonly run?: string;
    readonly env?: Record<string, string>;
}

interface Job {
    readonly name?: string;
    readonly needs?: string | readonly string[];
    readonly if?: string;
    readonly uses?: string;
    readonly permissions?: Record<string, string>;
    readonly environment?: unknown;
    readonly outputs?: Record<string, string>;
    readonly steps?: readonly Step[];
}

interface Workflow {
    readonly on: Record<string, unknown>;
    readonly concurrency?: Record<string, unknown>;
    readonly jobs: Record<string, Job>;
}

/*
 * A job runs browser tests when a step runs Playwright, directly or through the e2e script, so a job
 * that names its engine through a matrix counts as well. A quarantine project's tests report and
 * never block, so a job that runs one is left out, whether its project is named outright or built
 * from a variable.
 */
const runsBlockingBrowserTests = ({ steps }: Job) =>
    (steps ?? []).some(({ run }) => /\b(?:playwright test|npm run e2e)\b/.test(run ?? '')) &&
    !(steps ?? []).some(({ run }) => /--project[ =]["']?[^\s"']*-quarantine\b/.test(run ?? ''));

const workflow = (name: string) => parse(read(`.github/workflows/${name}.yml`)) as Workflow;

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

    it('count a job as a browser job by what it runs, leaving out a quarantine project', () => {
        const job = (run: string): Job => ({ steps: [{ run }] });
        expect(
            runsBlockingBrowserTests(job('npm run e2e -- --project "${{ matrix.engine }}"'))
        ).toBe(true);
        expect(runsBlockingBrowserTests(job('npx playwright test --project webkit'))).toBe(true);
        expect(runsBlockingBrowserTests(job('npm run e2e -- --project webkit-quarantine'))).toBe(
            false
        );
        expect(runsBlockingBrowserTests(job('npm run e2e -- --project "$ENGINE-quarantine"'))).toBe(
            false
        );
        expect(runsBlockingBrowserTests(job('npm run build'))).toBe(false);
    });

    it("keep the required Browser tests as a gate on every engine's job and both site jobs", () => {
        const { jobs } = parse(read('.github/workflows/ci.yml')) as {
            jobs: Record<string, Job>;
        };
        const browserJobs = Object.entries(jobs)
            .filter(([, job]) => runsBlockingBrowserTests(job))
            .map(([id]) => id);
        const gate = jobs['browser'];
        expect(browserJobs).toContain('chromium');
        expect(browserJobs).toContain('webkit');
        expect(browserJobs).toContain('firefox');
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

describe('the deploy', () => {
    const { on, concurrency, jobs } = workflow('deploy');
    const gate = jobs['head'] ?? {};
    const deploy = jobs['deploy'] ?? {};
    const steps = deploy.steps ?? [];
    const IS_HEAD = "steps.head.outputs.head == 'true'";

    it('runs on a push to main, after the checks ci.yml runs when called, and ci.yml on no push', () => {
        expect(Object.keys(on)).toEqual(['push']);
        expect(on['push']).toEqual({ branches: ['main'] });
        expect(Object.keys(workflow('ci').on)).toEqual(['pull_request', 'workflow_call']);
        expect(jobs['checks']?.uses).toBe('$/.github/workflows/ci.yml');
    });

    it('runs one deploy at a time, never canceling one under way', () => {
        expect(concurrency).toEqual({
            group: 'deploy',
            'cancel-in-progress': false,
        });
    });

    it('deploys only the commit at the head of main, checked before the deploy job and again in it', () => {
        // A job of its own with no environment, so a commit left out records no deployment.
        expect(gate.name).toBe('Check the commit is the head of main');
        expect(gate.environment).toBeUndefined();
        expect(gate.permissions).toEqual({ contents: 'read' });
        expect(gate.needs).toBe('checks');
        expect(gate.outputs).toEqual({ head: '${{ steps.head.outputs.head }}' });
        const check = (gate.steps ?? []).find((step) => step.id === 'head');
        expect(check?.run).toContain('gh api "repos/$GITHUB_REPOSITORY/commits/main" -q .sha');
        expect(check?.run).toContain('echo "head=true" >> "$GITHUB_OUTPUT"');
        expect(check?.run).toContain('echo "head=false" >> "$GITHUB_OUTPUT"');
        expect(check?.run).toContain('::notice::');

        expect(deploy.needs).toEqual(['checks', 'site', 'head']);
        expect(deploy.if).toBe("needs.head.outputs.head == 'true'");
        expect(deploy.permissions).toEqual({
            contents: 'read',
            pages: 'write',
            'id-token': 'write',
        });
        // The same block again as the deploy job's first step, since "Re-run failed jobs" keeps
        // the check job's first output and a merge can land after that job has run. The two read
        // exactly alike, so they cannot drift apart, and every step after it waits on its output.
        const [first, ...later] = steps;
        expect(first?.id).toBe('head');
        expect(first?.name).toBe('Check the commit is still the head of main');
        expect(first?.run).toBe(check?.run);
        expect(first?.env).toEqual(check?.env);
        // A commit left out ends with a notice, not a failed run.
        for (const step of [check, first]) expect(step?.run).not.toMatch(/\bexit 1\b/);
        expect(later.map((step) => step.name)).toEqual([
            'Configure Pages',
            'Deploy to GitHub Pages',
            'Summarize the deploy',
        ]);
        for (const step of later) expect(step.if, step.name).toBe(IS_HEAD);
    });

    it('checks nothing out in the job that holds the token that deploys', () => {
        expect(steps.length).toBeGreaterThan(0);
        expect(steps.filter((step) => /^actions\/checkout@/.test(step.uses ?? ''))).toEqual([]);
    });
});
