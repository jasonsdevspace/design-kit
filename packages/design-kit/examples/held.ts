/**
 * The files of the kit's tests that hold each group the site shows, by the group's heading, each
 * from the package's folder. The site links each file rather than listing its tests, so a renamed
 * test needs no change here.
 */
export const HELD = {
    Buttons: [
        'src/react.test.tsx',
        'e2e/icon.spec.ts',
        'e2e/controls.spec.tsx',
        'e2e/ref.spec.ts',
        'e2e/busy.spec.tsx',
        'e2e/pieces.spec.ts',
    ],
    Fields: [
        'src/react.test.tsx',
        'e2e/controls.spec.tsx',
        'e2e/ref.spec.ts',
        'e2e/layouts.spec.ts',
        'e2e/marks.spec.tsx',
        'e2e/readonly.spec.tsx',
        'e2e/file.spec.ts',
    ],
    'Checkbox field': ['src/react.test.tsx', 'e2e/checkbox.spec.tsx', 'e2e/controls.spec.tsx'],
    Callouts: ['src/react.test.tsx', 'e2e/controls.spec.tsx', 'e2e/try-again.spec.tsx'],
    'Loading and progress': ['e2e/loading.spec.tsx', 'e2e/progress.spec.tsx'],
    Stepper: ['e2e/stepper.spec.tsx', 'e2e/stepper-height.spec.tsx'],
    Dialog: ['e2e/dialog.spec.ts'],
    Toast: ['e2e/toast.spec.tsx'],
    'App frame': ['e2e/app.spec.ts', 'e2e/dock.spec.ts'],
    'Tab bar': ['e2e/tabbar.spec.ts'],
    'Button grid': ['e2e/buttongrid.spec.ts'],
    'Raised panel': ['e2e/app.spec.ts', 'e2e/rows.spec.ts'],
    Rows: ['e2e/rows.spec.ts', 'e2e/empty.spec.tsx'],
    Tiles: ['e2e/rows.spec.ts'],
    'Pinned table': ['e2e/pinned.spec.ts'],
    'Theme switch': [
        'src/react.test.tsx',
        'e2e/pieces.spec.ts',
        'e2e/attach.spec.tsx',
        'e2e/hidden.spec.ts',
    ],
    'Copy button': ['src/react.test.tsx', 'e2e/pieces.spec.ts', 'e2e/attach.spec.tsx'],
    Pills: ['e2e/pieces.spec.ts'],
    Tabs: ['e2e/pieces.spec.ts'],
    Eyebrows: ['e2e/pieces.spec.ts'],
    'Skip link': ['src/react.test.tsx', 'e2e/chrome.spec.tsx', 'e2e/explainer.spec.tsx'],
    Strip: ['src/react.test.tsx', 'e2e/chrome.spec.tsx', 'e2e/explainer.spec.tsx'],
    'Site header': ['e2e/chrome.spec.tsx', 'e2e/pieces.spec.ts', 'e2e/links.spec.ts'],
    Footer: ['src/react.test.tsx', 'e2e/chrome.spec.tsx', 'e2e/explainer.spec.tsx'],
    'Footer page': ['e2e/footer-page.spec.ts'],
    'Content page': ['e2e/layouts.spec.ts', 'e2e/bands.spec.ts'],
    'Bands and a hero': ['e2e/bands.spec.ts', 'e2e/hero.spec.ts'],
    'Groups of sections': ['e2e/bands.spec.ts', 'e2e/split.spec.ts'],
    Stacks: ['e2e/stack.spec.ts'],
    'Split rows, notes and numerals': ['e2e/split.spec.ts'],
    'The layout': ['e2e/explainer.spec.tsx'],
    Steps: ['e2e/explainer.spec.tsx'],
    Panels: ['e2e/explainer.spec.tsx'],
    Tables: ['e2e/explainer.spec.tsx'],
    'Code blocks': ['e2e/explainer.spec.tsx'],
    Color: ['src/tokens.test.ts', 'e2e/sheets.spec.ts'],
    Contrast: ['src/tokens.test.ts'],
    'Sizes, type and motion': ['src/tokens.test.ts'],
    'How the theme is chosen': ['src/theme.test.ts', 'src/vite.test.ts', 'e2e/theme.spec.ts'],
} satisfies Readonly<Record<string, readonly string[]>>;

/** A group the site shows, by its heading. */
export type Group = keyof typeof HELD;
