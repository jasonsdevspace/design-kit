/**
 * Runs the browser tests on a port nothing else holds, so a run in one worktree does not stop a
 * run in another. The port is picked here, once, and handed to Playwright in `E2E_PORT`, since the
 * Playwright config is read again in each worker and a port picked there would differ in each.
 * Whatever follows the script's name goes to `playwright test` as it does after `npm run e2e --`.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

import { isRunDirectly } from './repository.mjs';

/**
 * A port the system reports free, found by listening on port 0 with no host named, so the port
 * is free in both address families, whichever one the preview takes for localhost.
 *
 * @returns {Promise<number>}
 */
export const freePort = () =>
    new Promise((resolve, reject) => {
        const server = createServer();
        server.once('error', reject);
        server.listen(0, () => {
            const address = server.address();
            server.close(() => {
                if (address !== null && typeof address === 'object') resolve(address.port);
                else reject(new Error('The system gave no port.'));
            });
        });
    });

if (isRunDirectly(import.meta.url)) {
    const port = await freePort();
    console.log(`The browser tests' web server takes port ${String(port)}.`);
    const run = spawn('npx', ['--no-install', 'playwright', 'test', ...process.argv.slice(2)], {
        stdio: 'inherit',
        env: { ...process.env, E2E_PORT: String(port) },
    });
    // The terminal sends an interrupt to the run as well, so this waits for the run to stop its
    // web server and end, and passes on only a signal the run would not get by itself.
    process.on('SIGINT', () => undefined);
    process.on('SIGTERM', () => run.kill('SIGTERM'));
    run.on('exit', (code) => {
        process.exitCode = code ?? 1;
    });
}
