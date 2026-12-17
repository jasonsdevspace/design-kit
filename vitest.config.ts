import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        // The kept-focus model test collects between its runs, which needs `gc` on the global.
        execArgv: ['--expose-gc'],
        include: [
            'packages/*/src/**/*.test.{ts,tsx}',
            'packages/*/examples/*.test.{ts,tsx}',
            'packages/*/smoke/*.test.ts',
            'scripts/*.test.ts',
        ],
    },
});
