import { withGuidepup } from '@guidepup/playwright';
import { defineConfig, devices } from '@playwright/test';

/*
 * The kit's focus and status pages heard in VoiceOver on a Mac runner, through Guidepup, by the
 * VoiceOver workflow alone. Guidepup takes over VoiceOver on the machine it runs on, and
 * `withGuidepup` runs one test at a time in a headed browser, so the folder sits outside the specs
 * the repository's own config matches and its spec skips itself off a CI runner. WebKit stands in
 * for Safari, the browser VoiceOver is walked with on a Mac. A failure is kept, never retried, so
 * the job's record of runs shows each one.
 */
export default defineConfig(
    withGuidepup({
        testDir: '.',
        testMatch: '*.spec.ts',
        forbidOnly: true,
        retries: 0,
        // VoiceOver starts inside each test, and reaching the page's content through its item
        // chooser takes a while on a runner, so each test has the time Guidepup's own examples give.
        timeout: 5 * 60_000,
        reporter: [
            ['list'],
            ['github'],
            ['html', { open: 'never', outputFolder: '../../../playwright-report' }],
        ],
        use: { trace: 'retain-on-failure' },
        projects: [{ name: 'voiceover', use: { ...devices['Desktop Safari'] } }],
    })
);
