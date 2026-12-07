/**
 * Text set into a page's head or the sitemap, with what HTML and XML read as markup written as
 * character references, so it reads as text inside an element or a quoted attribute.
 */
export const escaped = (text: string) =>
    text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll("'", '&#39;')
        .replaceAll('"', '&quot;');
