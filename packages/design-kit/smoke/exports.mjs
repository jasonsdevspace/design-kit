/**
 * Every value each of the package's modules exports, by the name a page imports it by. A type
 * export is erased from the build, so it is not here. The package's tests compare this with the
 * source's exports, so a new export cannot ship without the smoke test seeing it. The presses for
 * focus on arrival are imported bare and export nothing.
 */
export const VALUE_EXPORTS = {
    '@jasonsdevspace/design-kit/react': [
        'Button',
        'Callout',
        'CheckboxField',
        'ChoiceField',
        'CopyButton',
        'CopyStatus',
        'DemoFooter',
        'ErrorSummary',
        'GITHUB_PROFILE_URL',
        'InputField',
        'PORTFOLIO_URL',
        'PORTFOLIO_WORK_URL',
        'PortfolioStrip',
        'Progress',
        'SelectField',
        'SkipLink',
        'SliderField',
        'StatusLine',
        'StatusProvider',
        'StepperField',
        'TextareaField',
        'ThemeSwitch',
        'Toast',
        'useArrivalFocus',
        'useBusy',
        'useFocusAfterDraw',
        'useFormRefusal',
        'useKeptFocus',
        'usePopover',
        'useProgress',
        'useRoving',
        'useSaid',
        'useStatus',
        'ValueField',
    ],
    '@jasonsdevspace/design-kit/theme': ['THEME_CHOICES', 'THEMES', 'THEME_KEY', 'themeScript'],
    '@jasonsdevspace/design-kit/controls': [
        'activeOf',
        'attachBusy',
        'attachContents',
        'attachCopyButton',
        'attachDialog',
        'attachForm',
        'attachPanel',
        'attachPopover',
        'attachProgress',
        'attachRemoteScreen',
        'attachRoving',
        'attachSiteHeader',
        'attachSitePages',
        'attachStatus',
        'attachStepper',
        'attachTable',
        'attachThemeSwitch',
        'attachToast',
        'chooseTheme',
        'focusOnArrival',
        'keepFocus',
        'moveFocus',
        'pageWindow',
        'waitOf',
    ],
    '@jasonsdevspace/design-kit/vite': [
        'browserFloor',
        'lightningcssFloor',
        'THEME_PLACEHOLDER',
        'themeScriptHash',
        'themeScriptPlugin',
    ],
    '@jasonsdevspace/design-kit/arrival-presses': [],
};

/** The sheets the package exports, by the name a page imports each by. */
export const SHEETS = [
    '@jasonsdevspace/design-kit/tokens.css',
    '@jasonsdevspace/design-kit/base.css',
    '@jasonsdevspace/design-kit/components.css',
];

/** The tokens in the design tokens format, as a tool that reads that format imports them. */
export const TOKENS_FORMAT = '@jasonsdevspace/design-kit/tokens.resolver.json';
