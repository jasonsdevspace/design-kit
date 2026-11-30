/**
 * Whether a script in this folder was run directly rather than imported, so a script can export
 * what its tests read and still run when started with node.
 */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Whether a script was run directly rather than imported, compared by real
 * path so a checkout reached through a symlink still runs.
 *
 * @param {string} scriptUrl the script's `import.meta.url`
 * @returns {boolean}
 */
export const isRunDirectly = (scriptUrl) =>
    process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(scriptUrl);
