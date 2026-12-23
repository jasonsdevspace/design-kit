import { escaped } from './escaped.js';
import { SITE_ORIGIN } from './policy.js';
import { NOT_FOUND, ROUTES } from './routes.js';

/**
 * The address of each page in the routes on the deployed site, in their order. The build writes the
 * sitemap from this list, so a page added to the routes is in the sitemap without being listed twice.
 * The page for an address the site does not have is left out, since it is no place to send a reader.
 */
export const PAGE_ADDRESSES = ROUTES.filter(({ path }) => path !== NOT_FOUND).map(
    ({ path }) => new URL(path, SITE_ORIGIN).href
);

/** The sitemap's own address, which robots.txt names. */
export const SITEMAP = new URL('/sitemap.xml', SITE_ORIGIN).href;

/** A sitemap that lists each address given, in the order given, each written as XML text. */
export const sitemapXml = (addresses: readonly string[]): string => {
    const entries = addresses
        .map((address) => `    <url>\n        <loc>${escaped(address)}</loc>\n    </url>`)
        .join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
};

/** A robots.txt that lets every crawler read every page and names the sitemap. */
export const robotsTxt = (sitemap: string): string =>
    `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`;
