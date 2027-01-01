import { gzipSync } from 'node:zlib';

/**
 * The bytes of script and of the site's own styles a page of the site may download, gzipped as
 * GitHub Pages sends them, which the audit holds every page to over the files the build wrote.
 *
 * A page past its budget gives the bytes back, or the owner raises the budget on the measured
 * figure, so no page grows past one without a decision. The figure is the larger of two, the site
 * built over the design-kit it pins and over the one on main, which the next pin brings. A budget
 * that moved by a rule with each change would not hold a page's growth.
 *
 * A page's script is every file its HTML loads or preloads, which is all it runs before it answers.
 * The theme script is inline in the page and is design-kit's to budget, so it is not counted here.
 *
 * A page's style budget holds the site's own part of its sheets: the shared sheet with design-kit's
 * three sheets cut out, gzipped on its own, and any other sheet the page links, all of which is the
 * site's. design-kit's part is held by record 13's limits on its sheets, in the design-kit pull
 * request that changes them, so it is not weighed a second time here. Cut out and gzipped alone,
 * the site's rules have nothing of design-kit's to compress against, so a change to design-kit's
 * sheets cannot move the figure. The audit still says the whole sheets' size.
 */

/** What a page may download of each kind, in bytes: its script, and the site's own styles. */
export interface Budget {
    readonly script: number;
    readonly style: number;
}

/** What a page downloads, in bytes: its budgeted kinds, and the whole of the sheets it links. */
export interface Sizes extends Budget {
    readonly sheets: number;
}

const KB = 1024;

/** The script every page loads, and all of it for a page with no second script. */
export const SCRIPT_BUDGET = 12.25 * KB;

/**
 * The script of the pages with live examples: every page's, and the code of the panels, the panel
 * under its button, the stepper, the dialog and the toast, which only those pages show.
 */
export const LIVE_SCRIPT_BUDGET = 19.25 * KB;

/**
 * The behavior page's script: every page's, the code of the examples it alone shows, and the kit's
 * form, busy button and focus requests, which only those examples use.
 */
export const BEHAVIOR_SCRIPT_BUDGET = 18.5 * KB;

/**
 * The app pieces page's script: every page's, the kit's remote screen, which only its live copy
 * there uses, and the listener that stops a press on its row that is off.
 */
export const APP_PIECES_SCRIPT_BUDGET = 14.25 * KB;

/** The site's own part of the sheet every page loads, with design-kit's sheets cut out. */
export const STYLE_BUDGET = 3.25 * KB;

/**
 * The own palette page's own styles: every page's, and the sheet that sets its palette and column,
 * which is the site's alone.
 */
export const OWN_PALETTE_STYLE_BUDGET = 3.5 * KB;

/** The pages whose budgets are their own, by the HTML file each is built from. */
const OWN: Readonly<Record<string, Partial<Budget>>> = {
    'app-pieces/index.html': { script: APP_PIECES_SCRIPT_BUDGET },
    'behavior/index.html': { script: BEHAVIOR_SCRIPT_BUDGET },
    'controls/index.html': { script: LIVE_SCRIPT_BUDGET },
    'layouts/index.html': { script: LIVE_SCRIPT_BUDGET },
    'together/index.html': { script: LIVE_SCRIPT_BUDGET },
    'own-palette/index.html': { style: OWN_PALETTE_STYLE_BUDGET },
};

/** The budget of the page built from an HTML file of the routes. */
export const budgetOf = (file: string): Budget => ({
    script: SCRIPT_BUDGET,
    style: STYLE_BUDGET,
    ...OWN[file],
});

/** The files a built page downloads at once, each named from the build's assets folder down. */
export interface Downloads {
    readonly scripts: readonly string[];
    readonly styles: readonly string[];
}

/** A tag's attributes by name, in lower case, whichever way each value is quoted. */
const attributesOf = (tag: string): ReadonlyMap<string, string> =>
    new Map(
        [...tag.matchAll(/\s([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g)].map(
            (match) => [(match[1] ?? '').toLowerCase(), match[2] ?? match[3] ?? match[4] ?? '']
        )
    );

/**
 * The file a script or a link tag has the page download and which kind it counts as, or nothing
 * for a script with no address, which is inline, and a link to anything but a sheet or a module.
 */
const namedBy = (
    tag: string,
    isScript: boolean
): { address: string; kind: 'script' | 'style' } | undefined => {
    const attributes = attributesOf(tag);
    const address = attributes.get(isScript ? 'src' : 'href');
    if (address === undefined) return undefined;
    if (isScript) return { address, kind: 'script' };
    const rel = (attributes.get('rel') ?? '').toLowerCase().split(/\s+/);
    if (rel.includes('modulepreload')) return { address, kind: 'script' };
    return rel.includes('stylesheet') ? { address, kind: 'style' } : undefined;
};

/**
 * The scripts and the sheets a built page's HTML names: each script it loads or preloads, and each
 * sheet it links, whatever the order of a tag's attributes and however each is quoted. Every one
 * is served from the build's assets folder under the site's base, so its address must start there,
 * and its path is read from the assets folder down. A file from another folder or another origin
 * is one the audit cannot measure, so it is refused by name, not left out of the sum. So is a
 * page that names a built script or sheet in any other way, by the built path or by the site's
 * origin and that path, which would be downloaded and not counted. An address on another origin
 * or under another folder is not the build's, so naming one in the page's text is left alone.
 *
 * @param html the built page
 * @param base the path the site is served under, such as `/`
 * @param origin the origin the build was written for, such as `https://design-kit.dev`
 */
export const downloadsOf = (html: string, base: string, origin: string): Downloads => {
    const scripts = new Set<string>();
    const styles = new Set<string>();
    const built = `${base}assets/`;
    for (const [tag, name = ''] of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
        const named = namedBy(tag, name.toLowerCase() === 'script');
        if (named === undefined) continue;
        const { address, kind } = named;
        if (!address.startsWith(built)) throw new Error(`${address} is not among the built assets`);
        (kind === 'script' ? scripts : styles).add(address.slice(base.length));
    }
    // Every built script and sheet the page names anywhere, each of which must have been counted.
    for (const [address] of html.matchAll(/[^\s"'<>=()]+\.(?:js|css)(?![\w.-])/g)) {
        const path = address.startsWith(`${origin}${built}`)
            ? address.slice(origin.length)
            : address;
        if (!path.startsWith(built)) continue;
        const file = path.slice(base.length);
        if (!scripts.has(file) && !styles.has(file)) {
            throw new Error(`${path} is named in the page and not counted`);
        }
    }
    return { scripts: [...scripts], styles: [...styles] };
};

/** A size in kilobytes, to a hundredth, as the gate's misses and the audit's log write it. */
export const kb = (bytes: number) => `${(bytes / KB).toFixed(2)} KB`;

/** The size of a text or a file's bytes gzipped by zlib at its default level, as a server sends it. */
export const gzipped = (bytes: string | Uint8Array): number => gzipSync(bytes).length;

/**
 * Why a page's sheets could not be cut, with what was observed and the causes that lead there.
 *
 * @param found how many times design-kit's text was found in the page's sheets
 */
const notCut = (found: number) =>
    `design-kit's three sheets, built alone, were found ${String(found)} times in the sheets the ` +
    'page links, not whole exactly once. The causes that lead here: site.css importing only some ' +
    "of them, a rule of the site's in one of design-kit's dk layers, which Lightning CSS merges " +
    "into design-kit's block, design-kit's sheets imported by two of the page's sheets, a target " +
    'or CSS options that differ between the two builds, or a minifier that joins the sheets ' +
    'differently in the two builds';

/**
 * The site's own text of each sheet a page links: the sheet that holds design-kit's text with that
 * text cut out, the parts before and after it joined, and every other sheet whole. design-kit's
 * text must be found whole exactly once among the sheets, or the page is refused with the reason.
 * Text found twice is refused too, since the page would then download design-kit's sheets twice.
 *
 * @param sheets the text of each sheet the page links
 * @param kit design-kit's three sheets as the site's build writes them alone, with no final newline
 */
export const ownStyles = (sheets: readonly string[], kit: string): readonly string[] => {
    // Text that is empty is found everywhere, so it is taken for text not found at all.
    const found = sheets.flatMap((text, sheet) => {
        const at: { sheet: number; index: number }[] = [];
        let index = kit === '' ? -1 : text.indexOf(kit);
        while (index !== -1) {
            at.push({ sheet, index });
            index = text.indexOf(kit, index + kit.length);
        }
        return at;
    });
    const [only] = found;
    if (found.length !== 1 || only === undefined) throw new Error(notCut(found.length));
    return sheets.map((text, sheet) =>
        sheet === only.sheet
            ? text.slice(0, only.index) + text.slice(only.index + kit.length)
            : text
    );
};

/**
 * The bytes of a page's sheets, gzipped: the whole of them, each sheet on its own, and the site's
 * own part, each sheet's own text on its own.
 *
 * @param sheets the text of each sheet the page links
 * @param kit design-kit's three sheets as the site's build writes them alone, with no final newline
 */
export const sheetSizes = (
    sheets: readonly string[],
    kit: string
): Pick<Sizes, 'sheets' | 'style'> => {
    // A page that links no sheet has nothing to cut, and the budget's check names it.
    if (sheets.length === 0) return { sheets: 0, style: 0 };
    const sum = (texts: readonly string[]) =>
        texts.reduce((total, text) => total + gzipped(text), 0);
    return { sheets: sum(sheets), style: sum(ownStyles(sheets, kit)) };
};

/**
 * What a page's bytes miss of its budget, each in a few words, or nothing when both fit. A kind
 * with no bytes at all is a miss too, since every page loads a script and a sheet, and a page the
 * reader found none on would otherwise pass unmeasured. A size that rounds to its budget is said in
 * the bytes it is over, so a miss never reads as a size past itself.
 */
export const pastBudget = (sizes: Budget, budget: Budget): readonly string[] =>
    (
        [
            ['script', 'script', sizes.script, budget.script],
            ["the site's own sheets", 'sheets', sizes.style, budget.style],
        ] as const
    ).flatMap(([kind, none, size, most]) => {
        if (size === 0) return [`no ${none} found to measure`];
        if (size <= most) return [];
        const over = Math.ceil(size - most);
        const by =
            kb(size) === kb(most) ? `${String(over)} ${over === 1 ? 'byte' : 'bytes'}` : kb(size);
        return [`${kind} ${by} past ${kb(most)}`];
    });

/** A page as the gate weighed it: its sizes, where they could be measured, and what it missed. */
export interface Weighed {
    readonly sizes?: Sizes;
    readonly missed: readonly string[];
}

/**
 * A page weighed against its budget. A page whose downloads cannot be read is a miss that says
 * why, not an error, so the audit carries on to the other pages and its summary lists this one.
 *
 * @param measure reads the page's sizes, and throws where it cannot
 */
export const weighed = (measure: () => Sizes, budget: Budget): Weighed => {
    try {
        const sizes = measure();
        return { sizes, missed: pastBudget(sizes, budget) };
    } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        return { missed: [`downloads not measured, ${why}`] };
    }
};

/**
 * A page's line in the audit's log: its script and the site's own styles, each with its budget,
 * and the whole of its sheets between them, or what stopped them being measured.
 *
 * @param path the page's address on the site, such as `/tokens/`
 */
export const downloadsLine = (path: string, budget: Budget, { sizes, missed }: Weighed): string =>
    sizes === undefined
        ? `${path} downloads: ${missed.join(', ')}`
        : `${path} downloads: script ${kb(sizes.script)} of ${kb(budget.script)}, ` +
          `sheets ${kb(sizes.sheets)}, the site's own ${kb(sizes.style)} of ${kb(budget.style)}`;
