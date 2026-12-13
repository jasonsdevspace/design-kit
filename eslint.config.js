import { base, tests, typed } from '@jasonsdevspace/config/eslint';
import { defineConfig } from 'eslint/config';

const sources = 'packages/design-kit/src';

/*
 * A document gives each named element as a property, so `'host' in` a document is true on a page
 * with a form or a frame named host. A shadow root is told by its node type, 11, as `rootOf` does.
 */
const hostIn = {
    selector: "BinaryExpression[operator='in'][left.value='host']",
    message: 'Tell a shadow root by its node type, 11, as rootOf does.',
};

/* `activeOf`, the shallow read of focus a page may call, which the controls give on by name. */
const shallowReader = {
    selector:
        "Identifier[name='activeOf']:not(ImportSpecifier > Identifier.local, ExportSpecifier > Identifier)",
    message: 'A piece reads focus from the page down, through the focus module.',
};

/*
 * The deep reader and the place it gives, which every module but the dialog, the toast and a focus
 * request reaches only through the one view, as `seenNow`, `isFocused` and `mayHandBack` give it.
 */
const deepReader = {
    selector:
        'Identifier[name=/^(?:deepActive|placeNow)$/]:not(ImportSpecifier > Identifier.local)',
    message: 'Read focus through the one view the focus module gives, or through a focus request.',
};

/*
 * The DOM's own properties a page's named element can answer for: a form gives its control named
 * parentNode in place of its own parentNode, and a document its element named defaultView. Each is
 * read through its getter in find.ts, which no named element answers for, so a walk out through
 * them always ends and the browser's check is never a form's control. An exception is an inline
 * disable with its reason, never a later block, since a later block that sets this rule again
 * replaces the whole list for its files.
 */
const guarded = Object.entries({
    parentNode: 'parentOf',
    parentElement: 'parentElementOf',
    assignedSlot: 'slotOf',
    shadowRoot: 'shadowOf',
    host: 'hostOf',
    defaultView: 'viewOf',
    nextElementSibling: 'nextElementOf',
    checkVisibility: 'isDrawn',
}).map(([property, getter]) => ({ property, message: `Read it through ${getter} in find.ts.` }));

/* The observers jsdom has none of, built only in watches.ts, which gives none where none exists. */
const observers = ['ResizeObserver', 'IntersectionObserver'];
const watchOnly = 'Watch through sizeWatch or sightWatch in watches.ts.';

/*
 * The house's presets from @jasonsdevspace/config, which every project repository takes, and after
 * them the rules that name this repository's own folders.
 */
export default defineConfig(
    ...base({
        ignores: [
            // Compiled in the oldest Node check's empty project, against the installed package.
            // Its imports resolve to the package's build, which does not exist yet when the
            // checks that lint it run.
            'packages/design-kit/smoke/types.ts',
        ],
    }),
    {
        // The markup components draw markup alone, as record 20 has it, so they render the same on
        // a server and by hand. They live in the modules react.tsx gathers beside hooks.tsx, and
        // import no effect from React, while the hooks that attach the controls live in the modules
        // hooks.tsx gathers. Every module of the package that is not a hook's is held to it, so a
        // new component module is covered as it is written.
        files: ['packages/design-kit/src/*.tsx'],
        ignores: [
            'packages/design-kit/src/*-hook.tsx',
            'packages/design-kit/src/*-hooks.tsx',
            'packages/design-kit/src/after-commit.tsx',
            'packages/design-kit/src/hook-ref.tsx',
            'packages/design-kit/src/hooks.tsx',
            'packages/design-kit/src/*.test.tsx',
            'packages/design-kit/src/*.testing.tsx',
        ],
        rules: {
            'no-restricted-imports': [
                'error',
                {
                    paths: [
                        {
                            name: 'react',
                            importNames: ['useEffect', 'useLayoutEffect', 'useInsertionEffect'],
                            message:
                                'A markup component runs no effect. Put a hook in a module hooks.tsx gathers.',
                        },
                    ],
                },
            ],
        },
    },
    // Each entry after the first sets the rule again, without the reads its modules may make.
    {
        files: [`${sources}/*.ts`, `${sources}/*.tsx`],
        ignores: [`${sources}/*.test.ts`, `${sources}/*.test.tsx`, `${sources}/*.testing.tsx`],
        rules: {
            'no-restricted-syntax': ['error', hostIn, shallowReader, deepReader],
        },
    },
    {
        files: [
            `${sources}/dialog.ts`,
            `${sources}/presses.ts`,
            `${sources}/request.ts`,
            `${sources}/state.ts`,
            `${sources}/toast.ts`,
        ],
        rules: {
            'no-restricted-syntax': ['error', hostIn, shallowReader],
        },
    },
    {
        files: [`${sources}/focus.ts`],
        rules: {
            'no-restricted-syntax': ['error', hostIn],
        },
    },
    {
        files: [`${sources}/*.ts`, `${sources}/*.tsx`, 'packages/design-kit/lint/*.ts'],
        ignores: [`${sources}/*.test.ts`, `${sources}/*.test.tsx`, `${sources}/*.testing.tsx`],
        rules: {
            'no-restricted-properties': [
                'error',
                ...guarded,
                ...observers.map((property) => ({ property, message: watchOnly })),
            ],
            'no-restricted-globals': [
                'error',
                ...observers.map((name) => ({ name, message: watchOnly })),
            ],
        },
    },
    ...typed({ tsconfigRootDir: import.meta.dirname }),
    ...tests()
);
