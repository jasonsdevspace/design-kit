import { afterEach, describe, expect, it, vi } from 'vitest';

/*
 * How many workers a run takes with no flag. Each runner's own default follows the machine's cores,
 * which on a developer's machine is enough to bring it down, and CI's jobs are set for that default.
 */
const configsIn = async (ci: string | undefined) => {
    vi.resetModules();
    vi.stubEnv('CI', ci);
    const { default: browser } = await import('../playwright.config.js');
    const { default: unit } = await import('../vitest.config.js');
    return { browser: browser.workers, unit: unit.test?.maxWorkers };
};

describe('the workers of a run with no flag', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it("takes two on a developer's machine, in the browser tests and the unit tests", async () => {
        expect(await configsIn(undefined)).toEqual({ browser: 2, unit: 2 });
    });

    it("leaves each runner's own default in CI", async () => {
        expect(await configsIn('true')).toEqual({ browser: undefined, unit: undefined });
    });
});
