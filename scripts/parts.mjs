/**
 * The controls as a site's bundler sends them, for the tests of the controls in parts: what a page
 * that imports some functions or none is sent, built from the package laid out as npm ships it and
 * minified as a site's production build minifies it.
 */
import {
    copyFileSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    realpathSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

/**
 * The build options under which Vite minifies a site's production bundle, for a build of the
 * package's modules as a library, so the code read is the code a page sends. A production
 * build minifies with Oxc by default, and for a site's pages hands the bundler `minify: true` with
 * every comment dropped. For a library in ES modules it minifies without printing the code tight
 * and keeps the annotations for a site's bundler to read, which is not what a page sends, so the
 * output takes the site's options.
 */
const MINIFIED = {
    minify: /** @type {const} */ ('oxc'),
    rolldownOptions: {
        output: { minify: true, comments: { annotation: false, jsdoc: false, legal: false } },
    },
};

/**
 * The code a page's bundler sends for the functions named from the module given, minified as a
 * site's production build minifies it.
 *
 * @param {string} module
 * @param {readonly string[]} names
 */
export const bundledOf = async (module, names) => {
    const { build } = await import('vite');
    const entries = mkdtempSync(join(tmpdir(), 'design-kit-sent-'));
    try {
        const entry = join(entries, 'entry.js');
        writeFileSync(entry, `export { ${names.join(', ')} } from ${JSON.stringify(module)};\n`);
        const output = await build({
            configFile: false,
            logLevel: 'silent',
            build: {
                ...MINIFIED,
                write: false,
                lib: { entry, formats: ['es'], fileName: 'controls' },
            },
        });
        return (Array.isArray(output) ? output : [output])
            .flatMap((result) => ('output' in result ? result.output : []))
            .map((file) => (file.type === 'chunk' ? file.code : ''))
            .join('\n');
    } finally {
        rmSync(entries, { recursive: true, force: true });
    }
};

/**
 * What a site's bundler sends each of its pages, where each page imports the functions named from
 * the module given and the pages are built together, as a site with a page that attaches only a
 * form beside a page that attaches only a table builds them. Code that two pages import goes into a
 * chunk they share, and a module only one page imports stays out of the other's chunks. For each
 * page it gives the modules of the package folder that its entry chunk and the chunks that entry
 * imports hold, by their paths in that folder, and their code, minified as a site's production
 * build minifies it, and each of those chunks by its file, with the modules of the folder it holds.
 *
 * @param {string} module the module's path inside a folder laid out as `packagedOf` lays it out
 * @param {readonly (readonly string[])[]} pages the names each page imports, none for a bare import
 * @returns {Promise<{ modules: string[], code: string, chunks: { file: string, entry: boolean, modules: string[] }[] }[]>}
 */
export const chunksOf = async (module, pages) => {
    const { build } = await import('vite');
    const entries = mkdtempSync(join(tmpdir(), 'design-kit-pages-'));
    // The package folder, whose `dist` holds the module, as the bundler names it, past links.
    const folder = realpathSync(join(module, '..', '..'));
    try {
        /** @type {Record<string, string>} */
        const entry = {};
        pages.forEach((names, at) => {
            const page = join(entries, `page${String(at)}.js`);
            writeFileSync(
                page,
                names.length === 0
                    ? `import ${JSON.stringify(module)};\n`
                    : `export { ${names.join(', ')} } from ${JSON.stringify(module)};\n`
            );
            entry[`page${String(at)}`] = page;
        });
        const output = await build({
            configFile: false,
            logLevel: 'silent',
            build: { ...MINIFIED, write: false, lib: { entry, formats: ['es'] } },
        });
        const chunks = (Array.isArray(output) ? output : [output])
            .flatMap((result) => ('output' in result ? result.output : []))
            .filter((file) => file.type === 'chunk');
        const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
        return pages.map((_, at) => {
            const first = chunks.find(
                (chunk) => chunk.isEntry && chunk.name === `page${String(at)}`
            );
            if (!first) throw new Error(`expected a chunk for page ${String(at)}`);
            // The entry chunk and every chunk it imports, and those they import in turn.
            const reached = new Set([first]);
            for (const chunk of reached)
                for (const name of chunk.imports) {
                    const imported = byFile.get(name);
                    if (imported) reached.add(imported);
                }
            /** @param {readonly string[]} ids */
            const inFolder = (ids) =>
                ids
                    .filter((id) => id.startsWith(folder))
                    .map((id) => relative(folder, id).split(sep).join('/'));
            const modules = inFolder([...reached].flatMap((chunk) => chunk.moduleIds));
            return {
                modules: [...new Set(modules)].sort(),
                code: [...reached].map((chunk) => chunk.code).join('\n'),
                chunks: [...reached].map((chunk) => ({
                    file: chunk.fileName,
                    entry: chunk.isEntry,
                    modules: inFolder(chunk.moduleIds),
                })),
            };
        });
    } finally {
        rmSync(entries, { recursive: true, force: true });
    }
};

/**
 * The package's modules laid out as npm ships them, compiled from the sources in the package
 * folder given into a `dist` folder beside its manifest, in a folder of its own that the caller
 * removes. A bundler reads the manifest's `sideEffects` there as it does in a page's install, so
 * a page that imports the controls bare is built with the listeners the module adds as it
 * loads. Built from the sources, which the manifest's `sideEffects` does not name, a bundler
 * would drop those listeners.
 *
 * @param {string} folder
 * @returns {Promise<string>} the folder the package is laid out in
 */
export const packagedOf = async (folder) => {
    const { default: ts } = await import('typescript');
    const { config } = ts.readConfigFile(join(folder, 'tsconfig.build.json'), ts.sys.readFile);
    const { options } = ts.parseJsonConfigFileContent(config, ts.sys, folder);
    const into = mkdtempSync(join(tmpdir(), 'design-kit-packaged-'));
    try {
        mkdirSync(join(into, 'dist'));
        copyFileSync(join(folder, 'package.json'), join(into, 'package.json'));
        const sources = join(folder, 'src');
        for (const file of readdirSync(sources).filter((name) => /^[^.]+\.ts$/.test(name))) {
            const { outputText } = ts.transpileModule(readFileSync(join(sources, file), 'utf8'), {
                compilerOptions: { ...options, declaration: false },
                fileName: file,
            });
            writeFileSync(join(into, 'dist', file.replace(/\.ts$/, '.js')), outputText);
        }
        return into;
    } catch (error) {
        // The caller removes the folder only once it is handed back, so a failed layout goes here.
        rmSync(into, { recursive: true, force: true });
        throw error;
    }
};
