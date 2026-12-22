// @vitest-environment node
import { createServer } from 'node:net';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { freePort } from './e2e-free-port.mjs';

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

describe('the port of the browser tests', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it.each([
        ['the port E2E_PORT names', '4321', 4321],
        ['4180 with no port named', undefined, 4180],
        ['4180 where E2E_PORT is empty', '', 4180],
        ['4180 where E2E_PORT is not a number', 'free', 4180],
    ])('is %s, for the server, the base address and the policy', async (_, named, port) => {
        const origin = `http://localhost:${String(port)}`;
        const config = await configWith(named);
        expect(config.command).toContain(`--port ${String(port)} --strictPort`);
        expect(config).toMatchObject({ url: `${origin}/`, origin, base: origin });
    });

    it('is free to listen on when the script picks it', async () => {
        const port = await freePort();
        const server = createServer();
        await new Promise<void>((resolve, reject) => {
            server.once('error', reject);
            server.listen(port, resolve);
        });
        await new Promise((resolve) => server.close(resolve));
        expect(port).toBeGreaterThan(1023);
    });
});
