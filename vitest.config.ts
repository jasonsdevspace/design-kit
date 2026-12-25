import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        // The kept-focus model test collects between its runs, which needs `gc` on the global.
        execArgv: ['--expose-gc'],
        // Two workers on a developer's machine, as the browser tests take, so a plain run leaves
        // room for whatever else is running. A `--maxWorkers` flag still wins.
        ...(process.env['CI'] ? {} : { maxWorkers: 2 }),
        include: [
            'packages/*/src/**/*.test.{ts,tsx}',
            'packages/*/examples/*.test.{ts,tsx}',
            'packages/*/smoke/*.test.ts',
            'scripts/*.test.ts',
        ],
    },
});
