import { describe, expect, it } from 'vitest';

import {
    keptFocusMarkdown,
    type KeptRecord,
    pullRequestFrom,
} from '../packages/design-kit/bench/kept-focus-record.js';

/*
 * The kept focus record is written from its raw results, and a recording run names the pull
 * request its branch is squashed into, so a run on a branch with none records nothing.
 */

const SUMMARY = { median: 0.01, quartiles: [0, 0.02], interval: [0, 0.02] } as const;
const TAKEN = { kit: 0.1, forced: 0, task: 1, deliveries: 0 };

const RECORD: KeptRecord = {
    recorded: {
        date: '2026-12-16',
        commit: 'abc1234',
        machine: 'Apple M2 Max, 12 cores',
        node: 'v24.22.2',
    },
    chromium: '159.0.8154.6',
    against: 'def5678',
    pullRequest: 1401,
    scenes: [
        {
            scene: 'C',
            name: 'C, no kept part',
            ...SUMMARY,
            raw: SUMMARY,
            unforced: SUMMARY,
            verdict: 'under',
            deliveries: { main: '0', change: '0' },
            expected: true,
            main: [TAKEN],
            change: [TAKEN],
        },
    ],
};

describe('the kept focus record', () => {
    const page = keptFocusMarkdown(RECORD);

    it("says the run compares a change's branch with main", () => {
        expect(page.split('\n')[2]).toBe(
            "Run `npm run bench:kept` on a change's branch to compare that branch with `origin/main`. The raw results are in [kept-focus.json](kept-focus.json)."
        );
    });

    it('names the commit, its pull request and the commit of main it ran against', () => {
        expect(page).toContain(
            'Measured in Chromium 159.0.8154.6 at `abc1234` in [#1401](https://github.com/jasonsdevspace/design-kit/pull/1401), against `origin/main` at `def5678`.'
        );
    });

    it('gives no commit for each scene, since every scene ran at the one recorded', () => {
        const head = page.split('\n').find((line) => line.startsWith('| Scene | '));
        expect(head).toBeDefined();
        expect(head).not.toContain('Commit');
        expect(head).not.toContain('Pull request');
    });
});

describe("the branch's pull request", () => {
    it('is the number gh gives for an open pull request', () => {
        expect(pullRequestFrom({ output: '{"number":1401,"state":"OPEN"}\n' })).toBe(1401);
    });

    it('stops the run where the pull request gh finds is merged or closed', () => {
        // With no open pull request, gh gives the branch's latest merged or closed one, which
        // may not hold the commit measured.
        for (const state of ['MERGED', 'CLOSED'])
            expect(() =>
                pullRequestFrom({ output: `{"number":1345,"state":"${state}"}\n` })
            ).toThrow(
                new RegExp(`#1345 is ${state}, not open, so open the draft pull request first`)
            );
    });

    it('stops the run where gh finds no pull request for the branch', () => {
        const error = Object.assign(new Error('Command failed: gh pr view'), {
            stderr: 'no pull requests found for branch "bench-records-1371"\n',
        });
        expect(() => pullRequestFrom({ error })).toThrow(/open the draft pull request/);
    });

    it('stops the run where gh gives anything but a number', () => {
        for (const output of ['', 'null\n', '{"number":null,"state":"OPEN"}\n'])
            expect(() => pullRequestFrom({ output })).toThrow(/open the draft pull request/);
    });
});
