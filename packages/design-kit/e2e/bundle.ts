import { fileURLToPath } from 'node:url';

import { build } from 'vite';

const here = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

/*
 * A page drawn by React in a browser, from an entry in this folder such as ref-page.tsx, bundled
 * with React into one module, since only a browser attaches a ref, moves focus or runs a hook's
 * effect. Building React into a page takes a while on a slow runner, so a spec builds it once, in
 * a beforeAll on its own clock.
 */

/**
 * An entry in this folder and React as one module, for a page written into the browser. React's
 * development build is taken where `development` is given, since only it runs a ref and an effect
 * a second time under `StrictMode`, as a page sees while it is being written. Where `source` is
 * given, the entry is that text rather than a file, as an example read from the reference is, and
 * the package's name in it is this package's own code.
 */
export const bundle = async (
    entry: string,
    {
        development = false,
        source,
    }: { readonly development?: boolean; readonly source?: string } = {}
): Promise<string> => {
    const output = await build({
        configFile: false,
        logLevel: 'silent',
        resolve: {
            alias: {
                '@jasonsdevspace/design-kit/react': here('../src/react.tsx'),
                '@jasonsdevspace/design-kit/controls': here('../src/controls.ts'),
            },
        },
        plugins: [
            {
                name: 'source',
                enforce: 'pre',
                resolveId: (id) => (source !== undefined && id === here(entry) ? id : undefined),
                load: (id) => (id === here(entry) ? source : undefined),
            },
        ],
        define: {
            'process.env.NODE_ENV': JSON.stringify(development ? 'development' : 'production'),
        },
        build: {
            write: false,
            lib: {
                entry: here(entry),
                formats: ['es'],
                fileName: 'page',
            },
        },
    });
    const chunks = (Array.isArray(output) ? output : [output])
        .flatMap((result) => ('output' in result ? result.output : []))
        .filter((file) => file.type === 'chunk');
    const [only] = chunks;
    if (chunks.length !== 1 || !only) throw new Error('the page should build into one script');
    return only.code;
};
