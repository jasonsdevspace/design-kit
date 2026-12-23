import { describe, expect, it } from 'vitest';

import { NOT_FOUND, ROUTES } from './routes.js';
import { PAGE_ADDRESSES, robotsTxt, SITEMAP, sitemapXml } from './sitemap.js';

/*
 * The sitemap and robots.txt the build writes at the site's root. The browser tests read both from
 * the built site, and these hold what they are written from.
 */

const locs = (xml: string) => [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);

describe('the sitemap', () => {
    it('lists each route once, at its address on design-kit.dev, but the page for an address the site does not have', () => {
        // One page is left out and no more, and it is the one GitHub Pages serves for the rest.
        expect(ROUTES.map(({ path }) => path)).toContain(NOT_FOUND);
        expect(PAGE_ADDRESSES).toHaveLength(ROUTES.length - 1);
        expect(new Set(PAGE_ADDRESSES).size).toBe(ROUTES.length - 1);
        expect(PAGE_ADDRESSES[0]).toBe('https://design-kit.dev/');
        for (const address of PAGE_ADDRESSES) {
            expect(address).toMatch(/^https:\/\/design-kit\.dev\/([a-z-]+\/)?$/);
        }
    });

    it('is the sitemap protocol, with an entry for each address and nothing else', () => {
        const xml = sitemapXml(['https://example.test/', 'https://example.test/a/']);
        expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n/);
        expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
        expect(locs(xml)).toEqual(['https://example.test/', 'https://example.test/a/']);
    });

    it('writes each address as XML text, its characters that are markup escaped', () => {
        const xml = sitemapXml(['https://example.test/?a=1&b=<2>\'"']);
        expect(locs(xml)).toEqual(['https://example.test/?a=1&amp;b=&lt;2&gt;&#39;&quot;']);
    });
});

describe('robots.txt', () => {
    it('lets every crawler read every page and names the sitemap on design-kit.dev', () => {
        expect(SITEMAP).toBe('https://design-kit.dev/sitemap.xml');
        expect(robotsTxt(SITEMAP)).toBe(
            'User-agent: *\nAllow: /\n\nSitemap: https://design-kit.dev/sitemap.xml\n'
        );
    });
});
