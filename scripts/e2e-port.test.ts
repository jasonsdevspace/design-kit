// @vitest-environment node
import { createServer, type Server } from 'node:net';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIRST_PORT, freePort, LAST_PORT, PREVIEW_HOST } from './e2e-free-port.mjs';

/*
 * The web server, the address the tests open and the origin the site's policy is written for must
 * move together, since a policy written for another port refuses the site's scripts, and a run
 * with no port named must stay on the one CI uses.
 */
const configWith = async (port: string | undefined) => {
    vi.resetModules();
    if (port === undefined) vi.stubEnv('E2E_PORT', undefined);
    else vi.stubEnv('E2E_PORT', port);
    const { default: config } = await import('../playwright.config.js');
    const server = [config.webServer ?? []].flat()[0];
    return {
        command: server?.command,
        url: server?.url,
        origin: server?.env?.['SITE_ORIGIN'],
        base: config.use?.baseURL,
    };
};

/** Holds a port on the host the preview binds, as a preview in another worktree does. */
const hold = (port: number): Promise<Server> =>
    new Promise((resolve, reject) => {
        const server = createServer();
        server.once('error', reject);
        server.listen(port, PREVIEW_HOST, () => {
            resolve(server);
        });
    });

const release = (server: Server): Promise<void> =>
    new Promise((resolve) => {
        server.close(() => {
            resolve();
        });
    });

describe('the port of the browser tests', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it.each([
        ['the port E2E_PORT names', '4321', 4321],
        ['the lowest port a run may name', '1024', 1024],
        ['the highest port there is', '65535', 65535],
        ['4180 with no port named', undefined, 4180],
        ['4180 where E2E_PORT is empty', '', 4180],
    ])('is %s, for the server, the base address and the policy', async (_, named, port) => {
        const origin = `http://localhost:${String(port)}`;
        const config = await configWith(named);
        expect(config.command).toContain(`--port ${String(port)} --strictPort`);
        expect(config).toMatchObject({ url: `${origin}/`, origin, base: origin });
    });

    // A mistyped port must stop the run, since a fall back to 4180 would stop another worktree's
    // run, and a port no server can take fails later with an error that never names the variable.
    it.each([
        ['a word', 'free'],
        ['a number with a letter after it', '4190x'],
        ['a fraction', '4190.5'],
        ['a port only root may take', '80'],
        ['a port past the last one', '70000'],
        ['a number in another notation', '0x1000'],
        ['a number with a space around it', ' 4190'],
    ])('is refused where E2E_PORT is %s, in an error that names it', async (_, named) => {
        await expect(configWith(named)).rejects.toThrow(`E2E_PORT`);
        await expect(configWith(named)).rejects.toThrow(JSON.stringify(named));
    });
});

describe('the port the script picks', () => {
    it('lies in a range below the ports the system hands out, clear of the fixed ones', () => {
        // 4180 is the port of a plain run and 4181 the Lighthouse run's. Linux hands out ports
        // from 32768 and macOS from 49152, and a port from there can go to any process between
        // the check and the preview's start.
        expect(FIRST_PORT).toBeGreaterThan(4181);
        expect(LAST_PORT).toBeGreaterThanOrEqual(FIRST_PORT);
        expect(LAST_PORT).toBeLessThan(32768);
    });

    it('is the first one free on the host the preview binds, past any that is held', async () => {
        const first = await freePort();
        expect(first).toBeGreaterThanOrEqual(FIRST_PORT);
        expect(first).toBeLessThanOrEqual(LAST_PORT);
        // Holding it here also shows the port can be listened on, on the preview's host.
        const held = await hold(first);
        try {
            expect(await freePort(first)).toBeGreaterThan(first);
        } finally {
            await release(held);
        }
    });

    it('is refused, with the range named, where every port in the range is held', async () => {
        const first = await freePort();
        const held = await hold(first);
        try {
            await expect(freePort(first, first)).rejects.toThrow(
                `No port from ${String(first)} to ${String(first)} is free`
            );
        } finally {
            await release(held);
        }
    });
});
