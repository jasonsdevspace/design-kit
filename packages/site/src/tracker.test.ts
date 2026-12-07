import { afterEach, describe, expect, it, vi } from 'vitest';

const { init } = vi.hoisted(() => ({ init: vi.fn() }));
vi.mock('@plausible-analytics/tracker', () => ({ init }));

const { startTracker, withoutQueries } = await import('./tracker.js');

/*
 * What the tracker is started with and what each page view sends, with the tracker itself
 * replaced, so nothing here reaches Plausible.
 */

afterEach(() => {
    init.mockClear();
});

describe('starting the tracker', () => {
    it('counts each page it starts on once, under the site, with no link out, download or form', () => {
        startTracker();
        expect(init).toHaveBeenCalledExactlyOnceWith({
            domain: 'design-kit.dev',
            transformRequest: withoutQueries,
            autoCapturePageviews: true,
            outboundLinks: false,
            fileDownloads: false,
            formSubmissions: false,
            bindToWindow: false,
            logging: false,
        });
    });
});

describe('what a page view sends', () => {
    it('sends the page and the page before it by their paths, with no query or fragment', () => {
        const sent = withoutQueries({
            n: 'pageview',
            u: 'https://design-kit.dev/controls/?q=stepper&open=1#controls-stepper',
            d: 'design-kit.dev',
            r: 'https://design-kit.dev/?q=stepper#top',
        });
        expect(sent).toEqual({
            n: 'pageview',
            u: 'https://design-kit.dev/controls/',
            d: 'design-kit.dev',
            r: 'https://design-kit.dev/',
        });
        expect(JSON.stringify(sent)).not.toContain('stepper');
    });

    it('keeps the tags a shared link carries, and nothing else of its query', () => {
        const sent = withoutQueries({
            n: 'pageview',
            u: 'https://design-kit.dev/?q=jacket&utm_source=newsletter&ref=readme&utm_campaign=fall#top',
            d: 'design-kit.dev',
        });
        expect(sent?.u).toBe(
            'https://design-kit.dev/?utm_source=newsletter&utm_campaign=fall&ref=readme'
        );
    });

    it('keeps a visit that came from nowhere as one', () => {
        expect(
            withoutQueries({ n: 'pageview', u: 'https://design-kit.dev/', d: 'x', r: null })
        ).toMatchObject({ r: null });
    });

    it('keeps a referrer that is no web address without its query, and sends none that is no address', () => {
        const from = (r: string) =>
            withoutQueries({ n: 'pageview', u: 'https://design-kit.dev/', d: 'x', r })?.r;
        expect(from('android-app://com.google.android.gm/')).toBe(
            'android-app://com.google.android.gm/'
        );
        expect(from('android-app://com.example/?q=jacket#top')).toBe('android-app://com.example/');
        expect(from('not an address')).toBeNull();
    });

    it('sends nothing for a page whose own address cannot be read', () => {
        expect(withoutQueries({ n: 'pageview', u: 'not an address', d: 'x' })).toBeNull();
    });
});
