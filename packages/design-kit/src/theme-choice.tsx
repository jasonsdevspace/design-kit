import { type ReactNode, type Ref, useId } from 'react';

import { ChoiceLabel, filled, spaced } from './react-parts.js';
import { THEME_CHOICES, type ThemeChoice } from './theme.js';

/*
 * The theme switch's markup, its choices drawn by the label a choice field's choices are drawn by,
 * apart from the fields, so a page that draws the switch sends none of them.
 */

/** The word each theme choice is shown by. */
const CHOICE_WORDS: Readonly<Record<ThemeChoice, string>> = {
    system: 'System',
    light: 'Light',
    dark: 'Dark',
};

/**
 * The props of `ThemeSwitch`.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#theme-switch
 */
export type ThemeSwitchProps = {
    /** What the name's and the note's ids start with, made with useId unless a page gives one. */
    readonly id?: string | undefined;
    /** The radios' name, unique on the page, the id unless a page gives one. */
    readonly name?: string | undefined;
    /** What the group is described by, out of sight. */
    readonly note?: string | undefined;
    /**
     * What a visitor without script reads where the switch would be. An empty one draws no line.
     */
    readonly noscript?: ReactNode;
    /** A page's class, after design-kit's. */
    readonly className?: string | undefined;
    /** The switch drawn, for a page that attaches it through the element. */
    readonly ref?: Ref<HTMLDivElement> | undefined;
    /**
     * Whether the switch keeps its room while it waits to be attached, on a screen where script
     * runs, so a demo's footer that holds it does not grow or move when it shows.
     */
    readonly waits?: boolean | undefined;
};

/**
 * A switch between the system's theme, light and dark. It stays hidden until `attachThemeSwitch`
 * from `@jasonsdevspace/design-kit/controls` attaches it, which an effect calls with its `ref`, and
 * then shows and saves the visitor's choice. Without script, a line in its place says a switch sits
 * here.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#theme-switch
 */
export const ThemeSwitch = ({
    id,
    name,
    note = 'Your choice is saved for every page of this site.',
    noscript = 'With scripts on, a Theme switch sits here.',
    className,
    ref,
    waits,
}: ThemeSwitchProps) => {
    const made = useId();
    // An empty id would start every part's id with a hyphen, which two switches on a page would
    // share, so it is made as one left out is, as a field's is.
    const base = id === undefined || id === '' ? made : id;
    return (
        <>
            <div
                ref={ref}
                className={spaced('dk-theme-switch', className)}
                hidden
                data-waits={waits ? '' : undefined}
            >
                <span className="dk-theme-switch-name" id={`${base}-name`} aria-hidden="true">
                    Theme
                </span>
                <button
                    type="button"
                    className="dk-theme-switch-button"
                    id={`${base}-button`}
                    aria-labelledby={`${base}-name ${base}-button`}
                    aria-expanded={false}
                    aria-controls={`${base}-choices`}
                >
                    {CHOICE_WORDS.system}
                </button>
                <div
                    className="dk-theme-switch-choices"
                    id={`${base}-choices`}
                    role="radiogroup"
                    aria-labelledby={`${base}-name`}
                    aria-describedby={`${base}-note`}
                >
                    {THEME_CHOICES.map((value) => (
                        <ChoiceLabel
                            key={value}
                            className="dk-theme-switch-choice"
                            type="radio"
                            name={name ?? base}
                            value={value}
                            defaultChecked={value === 'system'}
                            word={CHOICE_WORDS[value]}
                        />
                    ))}
                    <span className="dk-visually-hidden" id={`${base}-note`}>
                        {note}
                    </span>
                </div>
            </div>
            {filled(noscript) ? (
                <noscript>
                    <p className="dk-theme-switch-noscript">{noscript}</p>
                </noscript>
            ) : null}
        </>
    );
};
