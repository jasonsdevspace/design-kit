import { execFileSync } from 'node:child_process';

import { pullRequestFrom } from './kept-focus-record.ts';

/**
 * The open pull request of the branch this run is on, from `gh`, or an error that stops the run and
 * says which command to run again.
 */
export const pullRequestOf = (command: string): number => {
    let output: string;
    try {
        output = execFileSync('gh', ['pr', 'view', '--json', 'number,state'], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'pipe'],
        });
    } catch (error) {
        return pullRequestFrom({ error, command });
    }
    return pullRequestFrom({ output, command });
};
