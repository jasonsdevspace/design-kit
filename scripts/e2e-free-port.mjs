/**
 * Runs the browser tests on a port nothing else holds, so a run in one worktree does not stop a
 * run in another. The port is picked here, once, and handed to Playwright in `E2E_PORT`, since the
 * Playwright config is read again in each worker and a port picked there would differ in each.
 * Whatever follows the script's name goes to `playwright test` as it does after `npm run e2e --`.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';

import { isRunDirectly } from './repository.mjs';

/**
 * The range the port comes from. It starts past 4180, the port of a plain run, and 4181, the
 * Lighthouse run's, and ends far below the ports the system hands out to any process that asks for
 * one, from 32768 on Linux and 49152 on macOS. The site is built between the check here and the
 * preview's start, and a port from the system's range could go to another process in that time.
 */
export const FIRST_PORT = 4190;
export const LAST_PORT = 4289;

/** The host `vite preview` binds when none is named, so the check listens where the preview will. */
export const PREVIEW_HOST = 'localhost';

/**
 * Whether a port can be listened on, on the preview's host.
 *
 * @param {number} port
 * @returns {Promise<boolean>}
 */
const isFree = (port) =>
    new Promise((resolve, reject) => {
        const server = createServer();
        server.once('error', (error) => {
            if ('code' in error && error.code === 'EADDRINUSE') resolve(false);
            else reject(error);
        });
        server.listen(port, PREVIEW_HOST, () => {
            server.close(() => {
                resolve(true);
            });
        });
    });

/**
 * The first port of the range that nothing holds on the preview's host, counting up from the
 * first. The preview starts with `--strictPort`, so where another process takes the port after
 * this check the run stops with the port named and never moves to another.
 *
 * @param {number} [first]
 * @param {number} [last]
 * @returns {Promise<number>}
 */
export const freePort = async (first = FIRST_PORT, last = LAST_PORT) => {
    for (let port = first; port <= last; port += 1) {
        if (await isFree(port)) return port;
    }
    throw new Error(`No port from ${String(first)} to ${String(last)} is free.`);
};

if (isRunDirectly(import.meta.url)) {
    const port = await freePort();
    console.log(`The browser tests' web server takes port ${String(port)}.`);
    // Playwright's own command line, started with this Node and no `npx` between, so a signal sent
    // from here reaches Playwright itself.
    const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
    const run = spawn(process.execPath, [cli, 'test', ...process.argv.slice(2)], {
        stdio: 'inherit',
        env: { ...process.env, E2E_PORT: String(port) },
    });
    // The terminal sends an interrupt to the run as well, so this only waits for the run to end.
    process.on('SIGINT', () => undefined);
    // Playwright stops its workers and its web server on an interrupt and on no other signal, and
    // it starts the web server in a process group of its own. So a request to end is passed on as
    // an interrupt, since passed on as it came it would end Playwright and leave the preview up.
    process.on('SIGTERM', () => run.kill('SIGINT'));
    run.on('exit', (code) => {
        process.exitCode = code ?? 1;
    });
}
