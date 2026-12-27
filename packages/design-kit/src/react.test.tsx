import { readFileSync } from 'node:fs';

import { createRef, type ReactNode, type Ref } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
    Button,
    type ButtonProps,
    Callout,
    CheckboxField,
    type CheckboxFieldProps,
    ChoiceField,
    type ChoiceFieldProps,
    CopyButton,
    CopyStatus,
    DemoFooter,
    type DemoFooterLink,
    ErrorSummary,
    GITHUB_PROFILE_URL,
    InputField,
    PORTFOLIO_URL,
    PortfolioStrip,
    type PortfolioStripProps,
    SelectField,
    SkipLink,
    StatusLine,
    StatusProvider,
    StepperField,
    TextareaField,
    ThemeSwitch,
    useFormRefusal,
    useSaid,
    useStatus,
    ValueField,
} from './react.js';

/*
 * The markup each component draws, which is the contract a page without React writes by hand and
 * components.css styles. Rendered to a string, with no browser, which is enough to hold the
 * elements, their classes, the landmarks, the links and the attributes that carry a control's
 * state. How a browser lays them out is held by e2e/chrome.spec.tsx and e2e/controls.spec.tsx.
 */

const SOURCE = 'https://github.com/jasonsdevspace/example';

describe('the skip link', () => {
    it('leads to the main content by default, and to the target given', () => {
        expect(renderToStaticMarkup(<SkipLink />)).toBe(
            '<a class="dk-skip" href="#main-content">Skip to content</a>'
        );
        expect(renderToStaticMarkup(<SkipLink target="results">Skip to results</SkipLink>)).toBe(
            '<a class="dk-skip" href="#results">Skip to results</a>'
        );
    });
});

describe('the strip', () => {
    const strip = (props: Partial<PortfolioStripProps> = {}) =>
        renderToStaticMarkup(<PortfolioStrip about="./about/" source={SOURCE} {...props} />);

    it("links the author's portfolio by name, how it works and where the source is, in that order", () => {
        expect(strip()).toBe(
            '<div class="dk-strip"><nav class="dk-strip-links" aria-label="Portfolio">' +
                `<a href="${PORTFOLIO_URL}">Jason Poteet</a>` +
                '<a href="./about/">How it works</a>' +
                `<a href="${SOURCE}">Source on GitHub</a>` +
                '</nav></div>'
        );
    });

    it('marks the explainer as the current page when the strip sits on it', () => {
        expect(strip({ current: 'about' })).toContain(
            '<a href="./about/" aria-current="page">How it works</a>'
        );
    });

    it("holds the demo's own switches in a landmark named by the demo, only when there are some", () => {
        expect(strip()).not.toContain('dk-strip-tools');
        expect(strip({ tools: <button type="button">Tour</button>, toolsLabel: 'Tour' })).toContain(
            '<section class="dk-strip-tools" aria-label="Tour"><button type="button">Tour</button></section>'
        );
        expect(strip({ tools: <span />, toolsLabel: 'Store' })).toContain('aria-label="Store"');
        // As a demo writes `hasTour && <Tour />`, which leaves false or null when there is none.
        for (const nothing of [null, false])
            expect(strip({ tools: nothing, toolsLabel: 'Tour' })).not.toContain('dk-strip-tools');
        // @ts-expect-error Switches need the name their landmark is read by.
        const unnamed = <PortfolioStrip about="./about/" source={SOURCE} tools={<span />} />;
        expect(renderToStaticMarkup(unnamed)).toBeTruthy();
        // A blank name, as plain JavaScript can pass, names nothing, so the section is no landmark.
        expect(strip({ tools: <span />, toolsLabel: '' })).toContain(
            '<section class="dk-strip-tools"><span></span></section>'
        );
    });

    it('keeps the room of switches on their way, with no landmark and no text until they come', () => {
        expect(strip({ toolsWaiting: true })).toContain(
            '</nav><section class="dk-strip-tools"><span class="dk-strip-room"></span>' +
                '<noscript><p class="dk-strip-noscript">With scripts on, the demo&#x27;s switches sit here.</p>' +
                '</noscript></section></div>'
        );
        // Worded by the page, or turned off, as the switch's own line is.
        expect(strip({ toolsWaiting: true, toolsNoscript: 'Turn scripts on.' })).toContain(
            '<p class="dk-strip-noscript">Turn scripts on.</p>'
        );
        expect(strip({ toolsWaiting: true, toolsNoscript: '' })).not.toContain('noscript');
        // Unnamed, the section is no landmark until the switches come and it takes its name.
        expect(strip({ toolsWaiting: true })).not.toContain(
            '<section class="dk-strip-tools" aria-label'
        );
        expect(strip({ toolsWaiting: false })).not.toContain('dk-strip-tools');
        // The switches that arrive take the room's place.
        expect(
            strip({
                toolsWaiting: true,
                tools: <button type="button">Tour</button>,
                toolsLabel: 'Tour',
            })
        ).not.toContain('dk-strip-room');
    });

    it('holds the switches a demo hands the room unseen and out of reach while they are on their way', () => {
        const room = <button type="button">Tour</button>;
        expect(strip({ toolsWaiting: true, toolsRoom: room })).toContain(
            '</nav><section class="dk-strip-tools">' +
                '<div class="dk-strip-room dk-strip-room-copy" aria-hidden="true" inert="">' +
                '<button type="button">Tour</button></div><noscript>'
        );
        // Only a waiting strip draws the room, and the switches that arrive take its place.
        expect(strip({ toolsRoom: room })).not.toContain('dk-strip-tools');
        expect(
            strip({ toolsWaiting: true, toolsRoom: room, tools: <span />, toolsLabel: 'Tour' })
        ).not.toContain('dk-strip-room');
        // A room handed nothing keeps one row, as one handed no switches does.
        expect(strip({ toolsWaiting: true, toolsRoom: false })).toContain(
            '<span class="dk-strip-room"></span>'
        );
    });
});

describe('the footer', () => {
    const LICENSE = `${SOURCE}/blob/main/LICENSE`;
    const OWN = [
        { href: './try/', children: 'Search your own products' },
        { href: './api/', children: 'The API' },
    ];

    it("draws the footer's links in order, with a dot between each pair that a screen reader passes", () => {
        const footer = renderToStaticMarkup(
            <DemoFooter about="./about/" source={SOURCE} links={OWN} />
        );
        const dot = '<span aria-hidden="true">\u00a0· </span>';
        expect(footer).toBe(
            '<footer class="dk-footer"><p class="dk-footer-links">' +
                [
                    '<a href="./about/">How it works</a>',
                    `<a href="${SOURCE}">Source on GitHub</a>`,
                    `<a href="${LICENSE}">MIT license</a>`,
                    '<a href="./try/">Search your own products</a>',
                    '<a href="./api/">The API</a>',
                ].join(dot) +
                '</p></footer>'
        );
        // Each dot is held to the link before it by a space that does not break, never a plain one.
        expect(footer).not.toContain(' ·');
        expect(footer).not.toMatch(/portfolio project/i);
        expect(footer).not.toContain(`href="${PORTFOLIO_URL}"`);
        expect(footer).not.toContain(`href="${GITHUB_PROFILE_URL}"`);
    });

    it('marks only the link named as the current page', () => {
        const marked = ({
            current,
            links = OWN,
        }: {
            current?: 'about' | 'privacy';
            links?: readonly DemoFooterLink[];
        }) =>
            [
                ...renderToStaticMarkup(
                    <DemoFooter
                        about="./about/"
                        source={SOURCE}
                        current={current}
                        links={links}
                        privacy="./privacy/"
                        notice="The demo counts visits."
                    />
                ).matchAll(/<a href="([^"]+)"( aria-current="page")?>/g),
            ].flatMap(([, href, mark]) => (mark === undefined ? [] : [href]));
        expect(marked({})).toEqual([]);
        expect(marked({ current: 'about' })).toEqual(['./about/']);
        expect(marked({ current: 'privacy' })).toEqual(['./privacy/']);
        expect(
            marked({
                links: [
                    { href: './try/', children: 'Search your own products' },
                    { href: './api/', children: 'The API', current: true },
                ],
            })
        ).toEqual(['./api/']);
        // A link of the demo's own marked false is a link like the others.
        expect(marked({ links: [{ href: './try/', children: 'Try it', current: false }] })).toEqual(
            []
        );
    });

    it('leaves out a link of its own whose words draw nothing, and the dot before it', () => {
        const plain = renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />);
        for (const nothing of [null, false, '', undefined, <>{false}</>]) {
            expect(
                renderToStaticMarkup(
                    <DemoFooter
                        about="./about/"
                        source={SOURCE}
                        links={[{ href: './try/', children: nothing }]}
                    />
                )
            ).toBe(plain);
        }
    });

    it('marks Privacy as the current page only in a footer that links it', () => {
        expect(
            renderToStaticMarkup(
                // @ts-expect-error Privacy is the current page only where the footer links it.
                <DemoFooter about="./about/" source={SOURCE} current="privacy" />
            )
        ).not.toContain('aria-current');
    });

    it('draws the notice and its Privacy link only with `privacy`', () => {
        const links = '<p class="dk-footer-links"><a href="./about/">How it works</a>';
        expect(
            renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    privacy="./privacy/"
                    notice="The demo counts visits without a cookie."
                />
            )
        ).toMatch(
            /<\/p><p>The demo counts visits without a cookie\. <a href="\.\/privacy\/">Privacy<\/a><\/p><\/footer>$/
        );
        for (const nothing of [undefined, null, false, '']) {
            expect(
                renderToStaticMarkup(
                    <DemoFooter
                        about="./about/"
                        source={SOURCE}
                        privacy="./privacy/"
                        notice={nothing}
                    />
                )
            ).toMatch(/<\/p><p><a href="\.\/privacy\/">Privacy<\/a><\/p><\/footer>$/);
        }
        const plain = renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />);
        // With no privacy notice, a notice that draws nothing is taken, and draws no second line.
        for (const nothing of [undefined, null, false, ''] as const) {
            expect(
                renderToStaticMarkup(
                    <DemoFooter about="./about/" source={SOURCE} notice={nothing} />
                )
            ).toBe(plain);
        }
        expect(
            renderToStaticMarkup(
                // @ts-expect-error A notice with words needs the privacy notice its line links to.
                <DemoFooter about="./about/" source={SOURCE} notice="Counted." />
            )
        ).toBe(plain);
        expect(plain.startsWith(`<footer class="dk-footer">${links}`)).toBe(true);
        expect(plain.match(/<p[ >]/g)).toHaveLength(1);
        expect(
            renderToStaticMarkup(
                <DemoFooter about="./about/" source={SOURCE} aside="Built at abc1234." />
            )
        ).toMatch(
            /MIT license<\/a><\/p><p class="dk-footer-aside">Built at abc1234\.<\/p><\/footer>$/
        );
    });

    it('names the license a demo gives, and builds the default link without a doubled slash', () => {
        const footer = renderToStaticMarkup(
            <DemoFooter about="./about/" source={`${SOURCE}/`} licenseName="Apache License 2.0" />
        );
        expect(footer).toContain(`<a href="${LICENSE}">Apache License 2.0</a></p>`);
    });

    it("draws a demo's own line last, under the notice, and nothing for an aside that holds nothing", () => {
        const footer = renderToStaticMarkup(
            <DemoFooter
                about="./about/"
                source={SOURCE}
                privacy="./privacy/"
                notice="Counted."
                aside="Built at abc1234."
            />
        );
        expect(footer).toMatch(
            /Counted\. <a href="\.\/privacy\/">Privacy<\/a><\/p><p class="dk-footer-aside">Built at abc1234\.<\/p><\/footer>$/
        );
        for (const nothing of [undefined, null, false, '']) {
            expect(
                renderToStaticMarkup(
                    <DemoFooter about="./about/" source={SOURCE} aside={nothing} />
                )
            ).toBe(renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />));
        }
    });

    it('draws its tools last, with nothing around them, and nothing for tools that draw nothing', () => {
        const footer = (tools?: ReactNode) =>
            renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    privacy="./privacy/"
                    aside="Built at abc1234."
                    tools={tools}
                />
            );
        const plain = footer();
        expect(plain).toMatch(/<p class="dk-footer-aside">Built at abc1234\.<\/p><\/footer>$/);
        expect(footer(<div className="dk-theme-switch" />)).toBe(
            plain.replace('</footer>', '<div class="dk-theme-switch"></div></footer>')
        );
        for (const nothing of [null, false, '', <>{false}</>]) expect(footer(nothing)).toBe(plain);
    });
});

describe('the chrome', () => {
    it('opens no link in a new tab', () => {
        const chrome = renderToStaticMarkup(
            <>
                <SkipLink />
                <PortfolioStrip
                    about="./about/"
                    source={SOURCE}
                    tools={<button type="button">Tour</button>}
                    toolsLabel="Tour"
                />
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    links={[{ href: './try/', children: 'Try it' }]}
                    privacy="./privacy/"
                    notice="Counted."
                />
            </>
        );
        expect(chrome).not.toContain('target=');
    });
});

describe('the button', () => {
    it('is a plain button unless a page says otherwise, never a form submit by default', () => {
        expect(renderToStaticMarkup(<Button>Filters</Button>)).toBe(
            '<button type="button" class="dk-button"><span class="dk-button-label">Filters</span></button>'
        );
        expect(renderToStaticMarkup(<Button type="submit">Save</Button>)).toContain(
            'type="submit"'
        );
    });

    it('marks the one action a view leads with by a class, and keeps a page class after it', () => {
        expect(
            renderToStaticMarkup(
                <Button accent className="wide">
                    Save rule
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button dk-button-accent wide"><span class="dk-button-label">Save rule</span></button>'
        );
    });

    it('draws a large button and a text button by a class each', () => {
        expect(renderToStaticMarkup(<Button large>Try it</Button>)).toBe(
            '<button type="button" class="dk-button dk-button-large"><span class="dk-button-label">Try it</span></button>'
        );
        expect(renderToStaticMarkup(<Button text>Show the markup</Button>)).toBe(
            '<button type="button" class="dk-button dk-button-text"><span class="dk-button-label">Show the markup</span></button>'
        );
        expect(
            renderToStaticMarkup(
                <Button large accent className="wide">
                    Open
                </Button>
            )
        ).toContain('class="dk-button dk-button-accent dk-button-large wide"');
        for (const nothing of [false, undefined] as const) {
            expect(
                renderToStaticMarkup(
                    <Button large={nothing} tall={nothing} text={nothing}>
                        Go
                    </Button>
                )
            ).toBe(renderToStaticMarkup(<Button>Go</Button>));
        }
    });

    it('draws a quiet button by its class, saying Close beside a hidden × when given no words', () => {
        expect(renderToStaticMarkup(<Button text quiet />)).toBe(
            '<button type="button" class="dk-button dk-button-text dk-button-quiet">' +
                '<span aria-hidden="true">×</span><span class="dk-visually-hidden">Close</span></button>'
        );
        expect(
            renderToStaticMarkup(
                <Button text quiet>
                    Done
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button dk-button-text dk-button-quiet"><span class="dk-button-label">Done</span></button>'
        );
        expect(renderToStaticMarkup(<Button text quiet={false} />)).toBe(
            '<button type="button" class="dk-button dk-button-text"></button>'
        );
    });

    it('draws a button whose face is an icon alone by its class, a toggle among them', () => {
        expect(renderToStaticMarkup(<Button icon>+</Button>)).toBe(
            '<button type="button" class="dk-button dk-button-icon">+</button>'
        );
        expect(
            renderToStaticMarkup(
                <Button icon pressed={false}>
                    +
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button dk-button-icon" aria-pressed="false">+</button>'
        );
    });

    it('draws a small text button by its class, beside the text button', () => {
        expect(
            renderToStaticMarkup(
                <Button text small>
                    Show more
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button dk-button-text dk-button-small"><span class="dk-button-label">Show more</span></button>'
        );
    });

    it('draws a tall button by its class, with the large button or without', () => {
        expect(renderToStaticMarkup(<Button tall>Save the round</Button>)).toBe(
            '<button type="button" class="dk-button dk-button-tall"><span class="dk-button-label">Save the round</span></button>'
        );
        expect(
            renderToStaticMarkup(
                <Button large tall accent>
                    Save the round
                </Button>
            )
        ).toContain('class="dk-button dk-button-accent dk-button-large dk-button-tall"');
        expect(
            renderToStaticMarkup(
                <Button tall pressed>
                    Bust
                </Button>
            )
        ).toContain('class="dk-button dk-button-tall" aria-pressed="true"');
    });

    it('draws a full button by its class, with the accent, large and tall', () => {
        expect(
            renderToStaticMarkup(
                <Button full accent large tall>
                    Continue
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button dk-button-accent dk-button-large dk-button-tall dk-button-full"><span class="dk-button-label">Continue</span></button>'
        );
    });

    it('says a toggle is a toggle whether it is pressed or not, and leaves an action alone', () => {
        expect(renderToStaticMarkup(<Button pressed>Member</Button>)).toContain(
            'aria-pressed="true"'
        );
        expect(renderToStaticMarkup(<Button pressed={false}>Member</Button>)).toContain(
            'aria-pressed="false"'
        );
        expect(renderToStaticMarkup(<Button>Member</Button>)).not.toContain('aria-pressed');
    });

    it('marks the current place by aria-current, false included, and leaves any other alone', () => {
        expect(renderToStaticMarkup(<Button current="page">2</Button>)).toBe(
            '<button type="button" class="dk-button" aria-current="page"><span class="dk-button-label">2</span></button>'
        );
        expect(renderToStaticMarkup(<Button current>2</Button>)).toContain('aria-current="true"');
        expect(
            renderToStaticMarkup(
                <Button text current="step">
                    Delivery
                </Button>
            )
        ).toContain('class="dk-button dk-button-text" aria-current="step"');
        expect(renderToStaticMarkup(<Button current={false}>3</Button>)).toContain(
            'aria-current="false"'
        );
        expect(renderToStaticMarkup(<Button>3</Button>)).not.toContain('aria-current');
    });

    it('still writes the aria-current a page with no types hands it', () => {
        const untyped = { 'aria-current': 'page', children: '2' } as unknown as ButtonProps;
        const drawn = renderToStaticMarkup(<Button {...untyped} />);
        expect(drawn).toContain('class="dk-button"');
        expect(drawn).toContain('aria-current="page"');
    });

    it('stays in the tab order when off, rather than dropping focus as disabled does', () => {
        const off = renderToStaticMarkup(<Button off>Previous</Button>);
        expect(off).toBe(
            '<button type="button" class="dk-button" aria-disabled="true"><span class="dk-button-label">Previous</span></button>'
        );
        expect(renderToStaticMarkup(<Button off={false}>Previous</Button>)).not.toContain(
            'aria-disabled'
        );
    });

    it("calls nothing when pressed while off, and stops a form's submit", () => {
        const calls: string[] = [];
        const press = (off: boolean) => {
            const drawn = Button({ off, onClick: () => calls.push('pressed'), children: 'Go' });
            const props = drawn.props as {
                onClick?: (event: { preventDefault: () => void }) => void;
            };
            props.onClick?.({ preventDefault: () => calls.push('prevented') });
        };
        press(true);
        expect(calls).toEqual(['prevented']);
        press(false);
        expect(calls).toEqual(['prevented', 'pressed']);
    });

    it('hands a ref to the button it draws, for a page that moves focus to it', () => {
        const ref = createRef<HTMLButtonElement>();
        const button = Button({ ref, children: 'Tour' });
        expect(button.type).toBe('button');
        expect((button.props as { ref?: unknown }).ref).toBe(ref);
        // A page that hands on a ref it may not have been given, as a wrapper does, compiles too.
        const Opener = ({ ref: handed }: { readonly ref?: Ref<HTMLButtonElement> | undefined }) => (
            <Button ref={handed}>Tour</Button>
        );
        expect(renderToStaticMarkup(<Opener />)).toContain(
            '><span class="dk-button-label">Tour</span></button>'
        );
    });

    it('writes words alone and a number in a label, and leaves an element among them as written', () => {
        const name = 'Ana';
        expect(renderToStaticMarkup(<Button>Skip {name} this round</Button>)).toBe(
            '<button type="button" class="dk-button"><span class="dk-button-label">Skip Ana this round</span></button>'
        );
        expect(renderToStaticMarkup(<Button>{12}</Button>)).toBe(
            '<button type="button" class="dk-button"><span class="dk-button-label">12</span></button>'
        );
        const icon = <svg className="dk-icon" aria-hidden="true" />;
        expect(
            renderToStaticMarkup(
                <Button>
                    {icon}
                    Add a player
                </Button>
            )
        ).toBe(
            '<button type="button" class="dk-button"><svg class="dk-icon" aria-hidden="true"></svg>Add a player</button>'
        );
        expect(
            renderToStaticMarkup(
                <Button>
                    <>Add a player</>
                </Button>
            )
        ).toBe('<button type="button" class="dk-button">Add a player</button>');
        expect(
            renderToStaticMarkup(
                <Button icon>
                    {icon}
                    <span className="dk-visually-hidden">Add a player</span>
                </Button>
            )
        ).not.toContain('dk-button-label');
        expect(renderToStaticMarkup(<Button icon>+</Button>)).not.toContain('dk-button-label');
        expect(renderToStaticMarkup(<Button text quiet />)).not.toContain('dk-button-label');
        expect(renderToStaticMarkup(<Button>{''}</Button>)).toBe(
            '<button type="button" class="dk-button"></button>'
        );
    });

    it('takes neither a style nor accent, pressed and current together', () => {
        // @ts-expect-error The kit draws markup alone, so a page styles a button by its classes.
        expect(renderToStaticMarkup(<Button style={{ color: 'red' }}>Go</Button>)).toBeTruthy();
        // @ts-expect-error The one action a view leads with is not a switch.
        const both = <Button accent pressed children="Go" />;
        expect(renderToStaticMarkup(both)).toBeTruthy();
        // @ts-expect-error The one action a view leads with is not drawn as a link.
        const linked = <Button accent text children="Go" />;
        expect(renderToStaticMarkup(linked)).toBeTruthy();
        // @ts-expect-error The current place is not a switch.
        const placed = <Button current="page" pressed children="2" />;
        expect(renderToStaticMarkup(placed)).toBeTruthy();
        // @ts-expect-error The one action a view leads with is not a place.
        const leading = <Button accent current="page" children="2" />;
        expect(renderToStaticMarkup(leading)).toBeTruthy();
        // @ts-expect-error A toggle says it is on by pressed, and the current place by current.
        const marked = Button({ pressed: true, 'aria-current': 'page', children: '2' });
        expect(renderToStaticMarkup(marked)).toBeTruthy();
        // @ts-expect-error A text button is not a toggle.
        const toggled = <Button text pressed children="Go" />;
        expect(renderToStaticMarkup(toggled)).toBeTruthy();
        // @ts-expect-error A text button is not large.
        const grown = <Button text large children="Go" />;
        expect(renderToStaticMarkup(grown)).toBeTruthy();
        // @ts-expect-error A text button is not tall.
        const raised = <Button text tall children="Go" />;
        expect(renderToStaticMarkup(raised)).toBeTruthy();
        // @ts-expect-error A small button is a text button.
        const shrunk = <Button small children="Go" />;
        expect(renderToStaticMarkup(shrunk)).toBeTruthy();
        // @ts-expect-error A quiet button keeps its square, so it is never small.
        const shrunkQuiet = <Button text quiet small />;
        expect(renderToStaticMarkup(shrunkQuiet)).toBeTruthy();
        // @ts-expect-error A small button is a text button.
        const shrunkAccent = <Button accent small children="Go" />;
        expect(renderToStaticMarkup(shrunkAccent)).toBeTruthy();
        // @ts-expect-error A text button is not an icon button.
        const pictured = <Button text icon children="Go" />;
        expect(renderToStaticMarkup(pictured)).toBeTruthy();
        // @ts-expect-error A text button keeps its link's width, so it is never full.
        const filled = <Button text full children="Go" />;
        expect(renderToStaticMarkup(filled)).toBeTruthy();
        // @ts-expect-error A quiet button is a text button.
        const alone = <Button quiet />;
        expect(renderToStaticMarkup(alone)).toBeTruthy();
        // @ts-expect-error A Close always closes, so a quiet button is never off.
        const stuck = <Button text quiet off />;
        expect(renderToStaticMarkup(stuck)).toBeTruthy();
    });
});

describe('the field', () => {
    it('takes a ref typed as the control it draws, and refuses one of another element', () => {
        // Only a browser attaches a ref, so ref.spec.ts finds focus on the control through it.
        const name = createRef<HTMLInputElement>();
        const size = createRef<HTMLSelectElement>();
        expect(renderToStaticMarkup(<InputField id="name" label="Name" ref={name} />)).toContain(
            '<input class="dk-input" id="name"/>'
        );
        const select = (
            <SelectField id="size" label="Size" ref={size}>
                <option>Small</option>
            </SelectField>
        );
        expect(renderToStaticMarkup(select)).toContain('<select class="dk-select" id="size">');
        // @ts-expect-error An input field's ref is the input drawn, not the select of another.
        expect(renderToStaticMarkup(<InputField label="Name" ref={size} />)).toBeTruthy();
        // @ts-expect-error A select field's ref is the select drawn, not the input of another.
        expect(renderToStaticMarkup(<SelectField label="Size" ref={name} />)).toBeTruthy();
        // A page that hands on a ref it may not have been given, as a wrapper does, compiles too.
        const NameField = ({ ref }: { readonly ref?: Ref<HTMLInputElement> | undefined }) => (
            <InputField label="Name" ref={ref} />
        );
        expect(renderToStaticMarkup(<NameField />)).toContain('<input class="dk-input"');
    });

    it('ties a label to the control, and draws nothing it was not given', () => {
        expect(renderToStaticMarkup(<InputField id="email" label="Email" />)).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="email" id="email-label">Email</label>' +
                '<input class="dk-input" id="email"/></div>'
        );
    });

    it('draws an action beside the control in the field action row, after the control', () => {
        expect(
            renderToStaticMarkup(
                <InputField
                    id="search"
                    label="Search the products"
                    type="search"
                    name="q"
                    action={<Button type="submit">Search</Button>}
                />
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="search" id="search-label">Search the products</label>' +
                '<div class="dk-field-action"><input class="dk-input" type="search" id="search" name="q"/>' +
                '<button type="submit" class="dk-button"><span class="dk-button-label">Search</span></button></div></div>'
        );
        expect(
            renderToStaticMarkup(
                <SelectField id="sort" label="Sort by" action={<Button>Apply</Button>}>
                    <option value="price">Price</option>
                </SelectField>
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="sort" id="sort-label">Sort by</label>' +
                '<div class="dk-field-action"><select class="dk-select" id="sort">' +
                '<option value="price">Price</option></select>' +
                '<button type="button" class="dk-button"><span class="dk-button-label">Apply</span></button></div></div>'
        );
    });

    it('draws a field with no action as it did, and wires its hint and error with one', () => {
        for (const action of [undefined, null, false, '']) {
            expect(
                renderToStaticMarkup(<InputField id="email" label="Email" action={action} />)
            ).toBe(
                '<div class="dk-field"><label class="dk-field-label" for="email" id="email-label">Email</label>' +
                    '<input class="dk-input" id="email"/></div>'
            );
        }
        const wired = renderToStaticMarkup(
            <InputField
                id="name"
                label="A new player's name"
                hint="Saved as you add it"
                error="Enter the player's name"
                action={<Button type="submit">Add</Button>}
            />
        );
        expect(wired).toContain(
            '<input class="dk-input" id="name" aria-describedby="name-hint name-error" aria-invalid="true"/>'
        );
        // The action is named by its own words, outside the label.
        expect(wired).toMatch(/<\/label>.*<div class="dk-field-action">.*>Add<\/span><\/button>/);
    });

    it('describes the control by its hint, then its error, and marks it invalid only with one', () => {
        const hinted = renderToStaticMarkup(
            <InputField id="email" label="Email" hint="Where the receipt goes" />
        );
        expect(hinted).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="email" id="email-label">Email</label>' +
                '<p class="dk-field-hint" id="email-hint">Where the receipt goes</p>' +
                '<input class="dk-input" id="email" aria-describedby="email-hint"/></div>'
        );
        const wrong = renderToStaticMarkup(
            <InputField
                id="email"
                label="Email"
                hint="Where the receipt goes"
                error="Enter an email"
            />
        );
        expect(wrong).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="email" id="email-label">Email</label>' +
                '<p class="dk-field-hint" id="email-hint">Where the receipt goes</p>' +
                '<p class="dk-field-error" id="email-error">' +
                '<span class="dk-visually-hidden">Error:</span> Enter an email</p>' +
                '<input class="dk-input" id="email" aria-describedby="email-hint email-error"' +
                ' aria-invalid="true"/></div>'
        );
    });

    it("keeps a page's own description after the field's, and draws an empty slot as none", () => {
        for (const nothing of [null, false, '']) {
            const drawn = renderToStaticMarkup(
                <InputField
                    id="email"
                    label="Email"
                    hint={nothing}
                    error={nothing}
                    aria-describedby="moved"
                />
            );
            expect(drawn).toContain('aria-describedby="moved"');
            expect(drawn).not.toContain('aria-invalid');
            expect(drawn).not.toContain('dk-field-hint');
        }
        expect(
            renderToStaticMarkup(
                <InputField
                    id="email"
                    label="Email"
                    error="Enter an email"
                    aria-describedby="moved"
                />
            )
        ).toContain('aria-describedby="email-error moved"');
    });

    it('announces nothing itself, since the page says when an error appears', () => {
        const wrong = renderToStaticMarkup(
            <InputField id="e" label="Email" error="Enter an email" />
        );
        expect(wrong).not.toMatch(/role=|aria-live/);
    });

    it('gives each field on a page an id of its own when the page gives none', () => {
        const page = renderToStaticMarkup(
            <>
                <InputField label="First" hint="One" />
                <InputField label="Second" hint="Two" />
            </>
        );
        const ids = [...page.matchAll(/<input class="dk-input" id="([^"]+)"/g)].map(([, id]) => id);
        expect(ids).toHaveLength(2);
        expect(new Set(ids).size).toBe(2);
        for (const id of ids) {
            expect(page).toContain(`for="${String(id)}"`);
            expect(page).toContain(`aria-describedby="${String(id)}-hint"`);
        }
    });

    it('makes an id of its own when the page gives an empty one', () => {
        const drawn = renderToStaticMarkup(
            <InputField id="" label="Email" hint="For the receipt" />
        );
        expect(drawn).not.toMatch(/id=""|for=""|"-hint"/);
    });

    it("passes the control's own attributes through", () => {
        expect(
            renderToStaticMarkup(<InputField id="q" label="Search" type="search" required />)
        ).toContain('<input class="dk-input" type="search" required="" id="q"/>');
    });

    it('draws a textarea with its text as a value, wired the same way', () => {
        expect(
            renderToStaticMarkup(
                <TextareaField
                    id="note"
                    label="Note"
                    hint="Shown to the picker"
                    error="Write a note"
                    defaultValue="On its way"
                    rows={5}
                />
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="note" id="note-label">Note</label>' +
                '<p class="dk-field-hint" id="note-hint">Shown to the picker</p>' +
                '<p class="dk-field-error" id="note-error">' +
                '<span class="dk-visually-hidden">Error:</span> Write a note</p>' +
                '<textarea class="dk-textarea" rows="5" id="note"' +
                ' aria-describedby="note-hint note-error" aria-invalid="true">On its way</textarea></div>'
        );
        const note = createRef<HTMLTextAreaElement>();
        expect(renderToStaticMarkup(<TextareaField id="n" label="Note" ref={note} />)).toContain(
            '<textarea class="dk-textarea" rows="3" id="n"></textarea>'
        );
        const wrong = createRef<HTMLInputElement>();
        // @ts-expect-error A textarea field's ref is the textarea drawn, not the input of another.
        expect(renderToStaticMarkup(<TextareaField label="Note" ref={wrong} />)).toBeTruthy();
    });

    /**
     * The class and the four typing aids a textarea is drawn with, each attribute's name read in
     * any case, as HTML reads it, since React writes some in camel case.
     */
    const typingOf = (markup: string) =>
        Object.fromEntries(
            ['class', 'autocapitalize', 'autocorrect', 'autocomplete', 'spellcheck'].map((name) => [
                name,
                new RegExp(`<textarea[^>]* ${name}="([^"]*)"`, 'i').exec(markup)?.[1],
            ])
        );

    /** The typing aids a field for code turns off. */
    const OFF = {
        autocapitalize: 'off',
        autocorrect: 'off',
        autocomplete: 'off',
        spellcheck: 'false',
    };

    it.each([
        ['for code', <TextareaField key="c" label="Query" code />, OFF],
        [
            'for code, its spelling marks turned back on',
            <TextareaField key="s" label="Query" code spellCheck />,
            { ...OFF, spellcheck: 'true' },
        ],
        [
            'for code, its corrections turned back on',
            <TextareaField key="r" label="Query" code autoCorrect="on" />,
            { ...OFF, autocorrect: 'on' },
        ],
        [
            'for code, its capitals turned back on',
            <TextareaField key="a" label="Query" code autoCapitalize="sentences" />,
            { ...OFF, autocapitalize: 'sentences' },
        ],
        [
            'for code, its suggestions turned back on',
            <TextareaField key="o" label="Query" code autoComplete="on" />,
            { ...OFF, autocomplete: 'on' },
        ],
    ] as const)('draws a textarea %s as a field for code', (_what, element, typing) => {
        expect(typingOf(renderToStaticMarkup(element))).toEqual({
            class: 'dk-textarea dk-textarea-code',
            ...typing,
        });
    });

    it.each([
        ['autoCapitalize', <TextareaField key="a" label="Query" code autoCapitalize={undefined} />],
        ['autoCorrect', <TextareaField key="r" label="Query" code autoCorrect={undefined} />],
        ['autoComplete', <TextareaField key="o" label="Query" code autoComplete={undefined} />],
        ['spellCheck', <TextareaField key="s" label="Query" code spellCheck={undefined} />],
    ] as const)(
        'keeps a typing aid off for code where a page passes %s as undefined',
        (_name, element) => {
            expect(typingOf(renderToStaticMarkup(element))).toEqual({
                class: 'dk-textarea dk-textarea-code',
                ...OFF,
            });
        }
    );

    it('draws a textarea for words with none of the typing aids changed', () => {
        expect(typingOf(renderToStaticMarkup(<TextareaField label="Note" code={false} />))).toEqual(
            {
                class: 'dk-textarea',
                autocapitalize: undefined,
                autocorrect: undefined,
                autocomplete: undefined,
                spellcheck: undefined,
            }
        );
    });

    it('draws a value as a read-only textarea of one row, wired the same way, its ref the textarea', () => {
        const round = createRef<HTMLTextAreaElement>();
        expect(
            renderToStaticMarkup(
                <ValueField
                    id="round"
                    label="Round"
                    hint="Saved"
                    defaultValue="Round 3"
                    ref={round}
                />
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="round" id="round-label">Round</label>' +
                '<p class="dk-field-hint" id="round-hint">Saved</p>' +
                '<textarea class="dk-textarea dk-value" rows="1" readOnly="" id="round"' +
                ' aria-describedby="round-hint">Round 3</textarea></div>'
        );
        // A caller that passes rows or readOnly past the types still gets one read-only row.
        const loose = { rows: 4, readOnly: false } as object;
        expect(renderToStaticMarkup(<ValueField id="v" label="Round" {...loose} />)).toContain(
            '<textarea class="dk-textarea dk-value" rows="1" readOnly="" id="v">'
        );
        const wrong = createRef<HTMLInputElement>();
        // @ts-expect-error A value's ref is the textarea drawn, not the input of another.
        expect(renderToStaticMarkup(<ValueField label="Round" ref={wrong} />)).toBeTruthy();
    });

    it("draws a read-only select's chosen words as a value, with a hidden field for its value", () => {
        expect(
            renderToStaticMarkup(
                <SelectField id="game" name="game" label="Game" defaultValue="w" readOnly>
                    <option value="f">Flip 7</option>
                    <option value="w">Wizard</option>
                </SelectField>
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="game" id="game-label">Game</label>' +
                '<textarea class="dk-textarea dk-value" rows="1" readOnly="" id="game">Wizard</textarea>' +
                '<input type="hidden" name="game" value="w"/></div>'
        );
    });

    it('draws a native select with its options, wired the same way', () => {
        expect(
            renderToStaticMarkup(
                <SelectField id="sort" label="Sort by" error="Pick one">
                    <option value="">Choose an order</option>
                    <option value="price">Price</option>
                </SelectField>
            )
        ).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="sort" id="sort-label">Sort by</label>' +
                '<p class="dk-field-error" id="sort-error">' +
                '<span class="dk-visually-hidden">Error:</span> Pick one</p>' +
                '<select class="dk-select" id="sort" aria-describedby="sort-error"' +
                ' aria-invalid="true"><option value="">Choose an order</option>' +
                '<option value="price">Price</option></select></div>'
        );
    });
});

describe('the choice field', () => {
    const CHOICES = [
        { value: 'pin', label: 'Pin' },
        { value: 'hide', label: 'Hide' },
    ] as const;
    const rule = (props: Partial<ChoiceFieldProps> = {}) =>
        renderToStaticMarkup(
            <ChoiceField id="rule" name="rule" label="Rule" choices={CHOICES} {...props} />
        );

    it('draws a fieldset with its label as the legend, and a label of a radio and its word for each choice', () => {
        expect(rule()).toBe(
            '<fieldset class="dk-field dk-choice-field" id="rule" role="radiogroup">' +
                '<legend class="dk-field-label">Rule</legend><div class="dk-choices">' +
                '<label class="dk-choice"><input type="radio" name="rule" value="pin"/><span class="dk-choice-words">Pin</span></label>' +
                '<label class="dk-choice"><input type="radio" name="rule" value="hide"/><span class="dk-choice-words">Hide</span></label>' +
                '</div></fieldset>'
        );
    });

    it('describes the set by its hint, then its error, and marks a radio group invalid only with one', () => {
        expect(rule({ hint: 'Applies to every search' })).toContain(
            '<fieldset class="dk-field dk-choice-field" id="rule" role="radiogroup" aria-describedby="rule-hint">' +
                '<legend class="dk-field-label">Rule</legend>' +
                '<p class="dk-field-hint" id="rule-hint">Applies to every search</p>'
        );
        const wrong = rule({ hint: 'Applies to every search', error: 'Choose one' });
        expect(wrong).toContain(
            'role="radiogroup" aria-describedby="rule-hint rule-error" aria-invalid="true">'
        );
        expect(wrong).toContain(
            '<p class="dk-field-error" id="rule-error">' +
                '<span class="dk-visually-hidden">Error:</span> Choose one</p>'
        );
        // Each radio is described by the error too, for a screen reader that reads nothing of the
        // group on landing in it.
        expect(wrong).toContain(
            '<input type="radio" aria-describedby="rule-error" name="rule" value="pin"/>'
        );
        expect(wrong).toContain(
            '<input type="radio" aria-describedby="rule-error" name="rule" value="hide"/>'
        );
        expect(rule()).not.toContain('aria-invalid');
        expect(rule({ hint: 'Applies to every search' })).not.toContain(
            '<input type="radio" aria-describedby'
        );
        // After a description of the choice's own, as the fieldset keeps the page's after its.
        expect(
            rule({
                error: 'Choose one',
                choices: [{ value: 'pin', label: 'Pin', 'aria-describedby': 'pin-note' }],
            })
        ).toContain('<input type="radio" aria-describedby="rule-error pin-note" name="rule"');
        expect(rule({ error: 'Choose one', 'aria-describedby': 'moved' })).toContain(
            'aria-describedby="rule-error moved"'
        );
    });

    it('draws checkboxes in a row where the field asks, with a gloss after a word, each marked by an error', () => {
        const boxes = rule({
            type: 'checkbox',
            row: true,
            choices: [{ value: 'brand', label: 'Brand', hint: 'the maker', defaultChecked: true }],
        });
        expect(boxes).toContain('<fieldset class="dk-field dk-choice-field" id="rule">');
        expect(boxes).toContain(
            '<div class="dk-choices dk-choices-row"><label class="dk-choice">' +
                '<input type="checkbox" name="rule" checked="" value="brand"/>' +
                '<span class="dk-choice-words">Brand <span class="dk-choice-hint">the maker</span></span></label></div>'
        );
        const wrong = rule({ type: 'checkbox', error: 'Choose one', choices: CHOICES });
        expect(wrong).not.toContain('role=');
        expect(wrong).toContain('id="rule" aria-describedby="rule-error">');
        expect(wrong).toContain(
            '<input type="checkbox" aria-invalid="true" aria-describedby="rule-error" name="rule" value="pin"/>'
        );
        expect(wrong).toContain(
            '<input type="checkbox" aria-invalid="true" aria-describedby="rule-error" name="rule" value="hide"/>'
        );
    });

    it('draws choices as cards with no row, each figure after its word and a hidden comma, before its hint', () => {
        const cards = rule({
            cards: true,
            choices: [
                { value: 'DEMO-1', label: 'DEMO-1', figure: '5', hint: 'available of 5' },
                { value: 'DEMO-2', label: 'DEMO-2' },
            ],
        });
        expect(cards).toContain(
            '<div class="dk-choices dk-choices-cards"><label class="dk-choice">' +
                '<input type="radio" name="rule" value="DEMO-1"/>' +
                '<span class="dk-choice-words">DEMO-1<span class="dk-visually-hidden">,</span> ' +
                '<span class="dk-choice-figure">5</span> <span class="dk-choice-hint">available of 5</span></span></label>'
        );
        // A choice with no figure draws no comma.
        expect(cards).toContain('<span class="dk-choice-words">DEMO-2</span>');
        expect(cards).not.toContain('dk-choices-row');
        expect(cards).not.toContain('cards=');
        // Cards and a row never meet, so the type refuses both, and cards win where both are forced.
        const both = renderToStaticMarkup(
            // @ts-expect-error A set is cards or a row, never both.
            <ChoiceField label="Rule" name="rule" cards row choices={CHOICES} />
        );
        expect(both).toContain('<div class="dk-choices dk-choices-cards">');
        // A figure has a line of its own only on a card, so a plain list refuses one.
        const choices = [{ value: 'pin', label: 'Pin', figure: '5' }];
        // @ts-expect-error A figure is taken only by cards.
        const listed = <ChoiceField label="Rule" name="rule" choices={choices} />;
        expect(renderToStaticMarkup(listed)).toContain('dk-choice-figure');
    });

    it("passes a choice's own props to its control, and the fieldset's to the fieldset, refs included", () => {
        // Only a browser attaches a ref, so ref.spec.ts finds the fieldset and a control through them.
        const control = createRef<HTMLInputElement>();
        const set = createRef<HTMLFieldSetElement>();
        const drawn = renderToStaticMarkup(
            <ChoiceField
                ref={set}
                label="Rule"
                name="rule"
                className="wide"
                choices={[{ value: 'pin', label: 'Pin', ref: control, disabled: true }]}
            />
        );
        expect(drawn).toContain('<fieldset class="dk-field dk-choice-field wide" id="');
        expect(drawn).toContain('<input type="radio" disabled="" name="rule" value="pin"/>');
        // @ts-expect-error A choice field's ref is the fieldset drawn, not a control.
        expect(rule({ ref: control })).toBeTruthy();
    });

    it('takes neither a style nor a value for aria-invalid of its own', () => {
        // @ts-expect-error The kit draws markup alone, so a page styles a field by its classes.
        expect(rule({ style: { color: 'red' } })).toBeTruthy();
        // @ts-expect-error The set is marked invalid by the error alone.
        expect(rule({ 'aria-invalid': true })).toBeTruthy();
        // @ts-expect-error The set's role follows its type, so a page's would be dropped.
        expect(rule({ role: 'group' })).toBeTruthy();
    });
});

describe('the checkbox field', () => {
    const setting = (props: Partial<CheckboxFieldProps> = {}) =>
        renderToStaticMarkup(
            <CheckboxField
                id="double"
                name="double"
                label="Score the last round double"
                {...props}
            />
        );

    it('draws one box in a label that wraps it and points at it, with no fieldset or legend', () => {
        const drawn = setting();
        // The label wraps the box and points at it by the box's id.
        expect(drawn).toMatch(/<label class="dk-choice"[^>]* for="double"[^>]*><input [^>]*\/>/);
        expect(drawn).toMatch(/<input type="checkbox"[^>]* id="double"/);
        expect(drawn.match(/type="checkbox"/g)).toHaveLength(1);
        // The label sits in a list of choices of its own, as a choice field's do.
        expect(drawn).toMatch(/^<div class="dk-field"><div class="dk-choices"><label /);
        expect(drawn).toMatch(
            /<span class="dk-choice-words">Score the last round double<\/span><\/label><\/div><\/div>$/
        );
        expect(drawn).not.toMatch(/fieldset|legend|role=/);
    });

    it('draws the hint after the label and outside it, and describes the box by it', () => {
        const hinted = setting({ hint: 'Every bid in round 10 counts twice' });
        expect(hinted).toContain('aria-describedby="double-hint"');
        expect(hinted).toMatch(
            /<\/label><\/div><p class="dk-field-hint" id="double-hint">Every bid in round 10 counts twice<\/p><\/div>$/
        );
    });

    it('draws the error before the label, marks the box invalid and describes it by the hint, then the error, then its own', () => {
        const wrong = setting({
            hint: 'Every bid in round 10 counts twice',
            error: 'Check the box to go on.',
            'aria-describedby': 'rules-note',
        });
        expect(wrong).toMatch(
            /^<div class="dk-field"><p class="dk-field-error" id="double-error"><span class="dk-visually-hidden">Error:<\/span> Check the box to go on.<\/p><div class="dk-choices"><label/
        );
        expect(wrong).toContain('aria-describedby="double-hint double-error rules-note"');
        expect(wrong).toContain('aria-invalid="true"');
        expect(setting()).not.toContain('aria-invalid');
        expect(setting()).not.toContain('aria-describedby');
    });

    it('marks a required box by aria-required, with its mark hidden from a screen reader', () => {
        const required = setting({ mark: 'required', required: true });
        expect(required).toContain('required=""');
        expect(required).toContain('aria-required="true"');
        expect(required).toContain(
            '<span class="dk-field-mark" aria-hidden="true">(required)</span>'
        );
        expect(setting()).not.toContain('aria-required');
    });

    it('passes disabled to the box, and never aria-disabled', () => {
        const off = setting({ disabled: true });
        expect(off).toContain('disabled=""');
        expect(off).not.toContain('aria-disabled');
    });

    it('draws a read-only field as its state in words, with a hidden field only while checked', () => {
        const on = setting({ readOnly: true, defaultChecked: true, hint: 'Set by the host' });
        expect(on).not.toContain('type="checkbox"');
        expect(on).not.toContain('aria-readonly');
        expect(on).toContain('class="dk-textarea dk-value"');
        expect(on).toContain('>On</textarea>');
        expect(on).toContain('<input type="hidden" name="double" value="on"/>');
        expect(on).toContain('<label class="dk-field-label" for="double" id="double-label">');
        const marked = setting({ readOnly: true, mark: 'required' });
        expect(marked).not.toContain('aria-required');
        expect(marked).not.toContain('required=""');
        const off = setting({ readOnly: true });
        expect(off).toContain('>Off</textarea>');
        expect(off).not.toContain('type="hidden"');
        expect(
            setting({ readOnly: true, checked: true, onChange: () => undefined, onWords: 'Yes' })
        ).toContain('>Yes</textarea>');
    });

    it('draws a read-only box that is off in the words offWords gives, and sends nothing', () => {
        const off = setting({ readOnly: true, offWords: 'No', onWords: 'Yes' });
        expect(off).toContain('>No</textarea>');
        expect(off).not.toContain('Yes');
        expect(off).not.toContain('type="hidden"');
    });
});

describe('the callout', () => {
    it('draws the info tone by default, with no role, so nothing reads it out of turn', () => {
        expect(renderToStaticMarkup(<Callout>Your edited rules are in effect.</Callout>)).toBe(
            '<div class="dk-callout"><div class="dk-callout-body">Your edited rules are in effect.' +
                '</div></div>'
        );
    });

    it('says its tone in words a screen reader reads, as well as in color', () => {
        expect(renderToStaticMarkup(<Callout tone="success">Saved.</Callout>)).toBe(
            '<div class="dk-callout dk-callout-success"><div class="dk-callout-body">' +
                '<span class="dk-visually-hidden">Success:</span> Saved.</div></div>'
        );
        expect(renderToStaticMarkup(<Callout tone="danger">Not loaded.</Callout>)).toContain(
            '<span class="dk-visually-hidden">Error:</span> Not loaded.'
        );
        expect(renderToStaticMarkup(<Callout tone="warning">Two left.</Callout>)).toBe(
            '<div class="dk-callout dk-callout-warning"><div class="dk-callout-body">' +
                '<span class="dk-visually-hidden">Warning:</span> Two left.</div></div>'
        );
        expect(
            renderToStaticMarkup(
                <Callout tone="danger" prefix="Warning: ">
                    This removes every product.
                </Callout>
            )
        ).toContain('<span class="dk-visually-hidden">Warning:</span> This removes');
        expect(
            renderToStaticMarkup(
                <Callout tone="danger" prefix="">
                    Not loaded.
                </Callout>
            )
        ).not.toContain('dk-visually-hidden');
    });

    it('takes a role only when the page asks for one, whatever its tone', () => {
        for (const tone of ['info', 'success', 'warning', 'danger'] as const) {
            expect(renderToStaticMarkup(<Callout tone={tone}>Text</Callout>)).not.toMatch(
                /role=|aria-live/
            );
            for (const live of ['status', 'alert'] as const) {
                expect(
                    renderToStaticMarkup(
                        <Callout tone={tone} live={live}>
                            Text
                        </Callout>
                    )
                ).toContain(`<div class="dk-callout-body" role="${live}">`);
            }
        }
    });

    it('draws a live message empty, so the page can fill it once it is on the page', () => {
        for (const nothing of [null, false, undefined]) {
            expect(renderToStaticMarkup(<Callout live="status">{nothing}</Callout>)).toBe(
                '<div data-empty="" class="dk-callout"><div class="dk-callout-body" role="status"></div></div>'
            );
        }
        expect(renderToStaticMarkup(<Callout tone="danger" live="alert" />)).toBe(
            '<div data-empty="" class="dk-callout dk-callout-danger">' +
                '<div class="dk-callout-body" role="alert"></div></div>'
        );
    });

    it('puts its title before the message, as a heading at the level the page gives', () => {
        expect(
            renderToStaticMarkup(
                <Callout tone="danger" title="The products could not be loaded">
                    Check the file.
                </Callout>
            )
        ).toBe(
            '<div class="dk-callout dk-callout-danger"><div class="dk-callout-body">' +
                '<p class="dk-callout-title">' +
                '<span class="dk-visually-hidden">Error:</span> The products could not be loaded' +
                '</p>Check the file.</div></div>'
        );
        expect(
            renderToStaticMarkup(
                <Callout title="Store closed" headingLevel={2}>
                    Back soon.
                </Callout>
            )
        ).toContain('<h2 class="dk-callout-title">Store closed</h2>');
        // A page in plain JavaScript can pass a level the types refuse, and gets a paragraph.
        const level = 1 as unknown as 2;
        expect(
            renderToStaticMarkup(
                <Callout title="Store closed" headingLevel={level}>
                    Back soon.
                </Callout>
            )
        ).toContain('<p class="dk-callout-title">Store closed</p>');
    });

    it('reads its title and its tone word with a live message, since both are in it', () => {
        expect(
            renderToStaticMarkup(
                <Callout tone="danger" live="alert" title="Not loaded">
                    Check the file.
                </Callout>
            )
        ).toBe(
            '<div class="dk-callout dk-callout-danger"><div class="dk-callout-body" role="alert">' +
                '<p class="dk-callout-title"><span class="dk-visually-hidden">Error:</span> ' +
                'Not loaded</p>Check the file.</div></div>'
        );
    });

    it('keeps its actions outside the message, so a live message reads only its words', () => {
        expect(
            renderToStaticMarkup(
                <Callout tone="danger" live="alert" actions={<Button>Try again</Button>}>
                    Not loaded.
                </Callout>
            )
        ).toBe(
            '<div class="dk-callout dk-callout-danger"><div class="dk-callout-body" role="alert">' +
                '<span class="dk-visually-hidden">Error:</span> Not loaded.</div>' +
                '<div class="dk-callout-actions">' +
                '<button type="button" class="dk-button"><span class="dk-button-label">Try again</span></button></div></div>'
        );
    });

    it.each([undefined, 'status', 'alert'] as const)(
        'draws its detail under the message and before its actions, outside a live message, live %s',
        (live) => {
            expect(
                renderToStaticMarkup(
                    <Callout
                        tone="danger"
                        live={live}
                        detail={<p>The file is empty.</p>}
                        actions={<Button>Try again</Button>}
                    >
                        Not loaded.
                    </Callout>
                )
            ).toBe(
                '<div class="dk-callout dk-callout-danger">' +
                    `<div class="dk-callout-body"${live ? ` role="${live}"` : ''}>` +
                    '<span class="dk-visually-hidden">Error:</span> Not loaded.</div>' +
                    '<div class="dk-callout-detail"><p>The file is empty.</p></div>' +
                    '<div class="dk-callout-actions">' +
                    '<button type="button" class="dk-button"><span class="dk-button-label">Try again</span></button></div></div>'
            );
        }
    );

    it('draws a live callout holding only a detail in sight, unmarked', () => {
        expect(
            renderToStaticMarkup(<Callout live="status" detail={<p>The file is empty.</p>} />)
        ).toBe(
            '<div class="dk-callout"><div class="dk-callout-body" role="status"></div>' +
                '<div class="dk-callout-detail"><p>The file is empty.</p></div></div>'
        );
    });

    it('takes an id and a class of the page, after its own, as a button and a field do', () => {
        expect(
            renderToStaticMarkup(
                <Callout id="problems" className="summary" tone="danger" title="Two problems" />
            )
        ).toMatch(/^<div id="problems" class="dk-callout dk-callout-danger summary">/);
    });

    it('hands a ref to the callout it draws, for a page that moves focus to it', () => {
        const ref = createRef<HTMLDivElement>();
        // Every callout is drawn inside the component that holds a live one's words, which is
        // handed the callout's markup to show.
        const callout = Callout({ ref, title: 'Two problems' });
        const drawn = (callout.props as { children: { props: { ref?: unknown } } }).children;
        expect(drawn.props.ref).toBe(ref);
        // A page that hands on a ref it may not have been given, as a wrapper does, compiles too.
        const Summary = ({ ref: handed }: { readonly ref?: Ref<HTMLDivElement> | undefined }) => (
            <Callout ref={handed} title="Two problems" />
        );
        expect(renderToStaticMarkup(<Summary />)).toContain('dk-callout');
    });

    it('takes no props of its own that would break it, and drops a role or style plain JavaScript passes', () => {
        // @ts-expect-error A callout draws its own children, so it takes no inner HTML.
        expect(Callout({ dangerouslySetInnerHTML: { __html: 'x' } })).toBeTruthy();
        const loose = {
            role: 'alert',
            style: { color: 'red' },
            dangerouslySetInnerHTML: { __html: 'x' },
            'aria-live': 'polite',
        } as unknown as object;
        expect(renderToStaticMarkup(<Callout {...loose} title="Saved" />)).toBe(
            renderToStaticMarkup(<Callout title="Saved" />)
        );
    });

    it('draws news for a tone plain JavaScript can pass that the kit has no rule for', () => {
        const tone = 'sepia' as unknown as 'info';
        expect(renderToStaticMarkup(<Callout tone={tone} title="Saved" />)).toBe(
            renderToStaticMarkup(<Callout title="Saved" />)
        );
    });

    it('draws a paragraph for a heading level plain JavaScript can pass that names no heading', () => {
        const level = 'constructor' as unknown as 2;
        expect(renderToStaticMarkup(<Callout headingLevel={level} title="Saved" />)).toContain(
            '<p class="dk-callout-title">'
        );
    });
});

describe('the switch, the copy button and the status line', () => {
    it("take a ref and a class of the page after the kit's, with nothing in the markup moved", () => {
        const group = createRef<HTMLDivElement>();
        const drawn = renderToStaticMarkup(<ThemeSwitch id="theme" ref={group} className="site" />);
        expect(drawn).toContain('<div class="dk-theme-switch site" hidden="">');
        expect(renderToStaticMarkup(<ThemeSwitch id="theme" />)).toContain(
            '<div class="dk-theme-switch" hidden="">'
        );
        expect(renderToStaticMarkup(<ThemeSwitch id="theme" waits />)).toContain(
            '<div class="dk-theme-switch" hidden="" data-waits="">'
        );
        expect(renderToStaticMarkup(<ThemeSwitch id="theme" waits={false} />)).toBe(
            renderToStaticMarkup(<ThemeSwitch id="theme" />)
        );
        const button = createRef<HTMLButtonElement>();
        expect(
            renderToStaticMarkup(<CopyButton name="email address" ref={button} className="wide" />)
        ).toContain('<button type="button" class="dk-button dk-copy wide" hidden="">');
        expect(renderToStaticMarkup(<CopyButton name="email address" waits />)).toContain(
            '<button type="button" class="dk-button dk-copy" hidden="" data-waits="">'
        );
        expect(
            renderToStaticMarkup(<CopyButton name="email address" waits={false} />)
        ).not.toContain('data-waits');
        const line = createRef<HTMLDivElement>();
        expect(renderToStaticMarkup(<CopyStatus ref={line} className="site" />)).toBe(
            '<div class="dk-visually-hidden site" role="log" aria-relevant="additions"></div>'
        );
        expect(renderToStaticMarkup(<CopyStatus />)).toBe(
            '<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>'
        );
    });

    it('draws a status line out of sight as a log, in the prerendered markup, and keeps the copy line its name', () => {
        expect(renderToStaticMarkup(<StatusLine />)).toBe(
            '<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>'
        );
        expect(renderToStaticMarkup(<StatusLine className="screen" />)).toBe(
            '<div class="dk-visually-hidden screen" role="log" aria-relevant="additions"></div>'
        );
        expect(CopyStatus).toBe(StatusLine);
    });

    it('draws the switch as its hidden name, a button naming the choice for the collapsed form, and the group of radios described by the note inside it', () => {
        expect(renderToStaticMarkup(<ThemeSwitch id="theme" name="t" note="Kept here." />)).toBe(
            '<div class="dk-theme-switch" hidden="">' +
                '<span class="dk-theme-switch-name" id="theme-name" aria-hidden="true">Theme</span>' +
                '<button type="button" class="dk-theme-switch-button" id="theme-button"' +
                ' aria-labelledby="theme-name theme-button" aria-expanded="false"' +
                ' aria-controls="theme-choices">System</button>' +
                '<div class="dk-theme-switch-choices" id="theme-choices" role="radiogroup"' +
                ' aria-labelledby="theme-name" aria-describedby="theme-note">' +
                '<label class="dk-theme-switch-choice">' +
                '<input type="radio" name="t" checked="" value="system"/>' +
                '<span>System</span></label>' +
                '<label class="dk-theme-switch-choice"><input type="radio" name="t" value="light"/>' +
                '<span>Light</span></label>' +
                '<label class="dk-theme-switch-choice"><input type="radio" name="t" value="dark"/>' +
                '<span>Dark</span></label>' +
                '<span class="dk-visually-hidden" id="theme-note">Kept here.</span></div></div>' +
                '<noscript><p class="dk-theme-switch-noscript">With scripts on, a Theme switch sits here.</p></noscript>'
        );
    });

    it('checks System by default and no other choice, so a switch no script attaches shows a choice', () => {
        const drawn = renderToStaticMarkup(<ThemeSwitch id="theme" name="t" />);
        expect(drawn.match(/<input [^>]*>/g)).toEqual([
            '<input type="radio" name="t" checked="" value="system"/>',
            '<input type="radio" name="t" value="light"/>',
            '<input type="radio" name="t" value="dark"/>',
        ]);
    });

    it('draws a line after the switch for a visitor without script, worded by the page or turned off', () => {
        expect(renderToStaticMarkup(<ThemeSwitch id="theme" />)).toMatch(
            /<\/div><noscript><p class="dk-theme-switch-noscript">With scripts on, a Theme switch sits here\.<\/p><\/noscript>$/
        );
        expect(
            renderToStaticMarkup(
                <ThemeSwitch id="theme" noscript="Turn scripts on for a theme switch." />
            )
        ).toContain('<p class="dk-theme-switch-noscript">Turn scripts on for a theme switch.</p>');
        for (const nothing of [false, null, '']) {
            expect(
                renderToStaticMarkup(<ThemeSwitch id="theme" noscript={nothing} />)
            ).not.toContain('noscript');
        }
    });
});

describe('a page that hands on what it may not have been given', () => {
    /** A value a wrapper passes on as it got it, which may be undefined. */
    const maybe = <T,>(value?: T): T | undefined => value;

    it('compiles, and draws each component as if the prop were left out', () => {
        expect(renderToStaticMarkup(<SkipLink target={maybe<string>()} />)).toBe(
            renderToStaticMarkup(<SkipLink />)
        );
        expect(
            renderToStaticMarkup(
                <PortfolioStrip
                    about="./about/"
                    source={SOURCE}
                    current={maybe<'about'>()}
                    toolsWaiting={maybe<boolean>()}
                />
            )
        ).toBe(renderToStaticMarkup(<PortfolioStrip about="./about/" source={SOURCE} />));
        expect(
            renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    current={maybe<'about'>()}
                    license={maybe<string>()}
                    licenseName={maybe<string>()}
                    links={maybe<[]>()}
                    privacy={maybe<string>()}
                />
            )
        ).toBe(renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />));
        expect(
            renderToStaticMarkup(
                <Button off={maybe<boolean>()} pressed={maybe<boolean>()}>
                    Filters
                </Button>
            )
        ).toBe(renderToStaticMarkup(<Button>Filters</Button>));
        expect(renderToStaticMarkup(<Button accent={maybe<true>()}>Filters</Button>)).toBe(
            renderToStaticMarkup(<Button>Filters</Button>)
        );
        expect(renderToStaticMarkup(<InputField id={maybe<string>()} label="Name" />)).toBe(
            renderToStaticMarkup(<InputField label="Name" />)
        );
        expect(
            renderToStaticMarkup(
                <Callout
                    tone={maybe<'danger'>()}
                    headingLevel={maybe<2>()}
                    live={maybe<'status'>()}
                    prefix={maybe<string>()}
                    title="Saved"
                />
            )
        ).toBe(renderToStaticMarkup(<Callout title="Saved" />));
    });
});

describe('the error summary', () => {
    const ERRORS = [
        { field: 'name', name: 'Name', words: 'Enter a value.' },
        { field: 'email', name: 'Email', words: 'Write to help@example.com.' },
    ];

    it('lists each error as a link to its field, under a heading that counts them', () => {
        expect(renderToStaticMarkup(<ErrorSummary id="problems" errors={ERRORS} />)).toBe(
            '<div id="problems" class="dk-callout dk-callout-danger dk-error-summary">' +
                '<div class="dk-callout-body"><h2 class="dk-callout-title" tabindex="-1">' +
                '<span class="dk-visually-hidden">Error:</span> 2 fields need attention</h2>' +
                '<ul class="dk-stack dk-stack-pair" role="list">' +
                '<li><a href="#name">Name: Enter a value.</a></li>' +
                '<li><a href="#email">Email: Write to help@<wbr/>example.com.</a></li>' +
                '</ul></div></div>'
        );
    });

    it('draws nothing under two errors, where focus goes to the field', () => {
        expect(renderToStaticMarkup(<ErrorSummary errors={ERRORS.slice(1)} />)).toBe('');
        expect(renderToStaticMarkup(<ErrorSummary errors={[]} />)).toBe('');
    });

    it("takes the page's words and its level for the heading, and refuses a role and a style", () => {
        const loose = { role: 'alert', style: { color: 'red' }, 'aria-live': 'polite' };
        const drawn = renderToStaticMarkup(
            <ErrorSummary {...loose} errors={ERRORS} title="Two to fix" headingLevel={3} />
        );
        expect(drawn).toContain('</span> Two to fix</h3>');
        expect(drawn).not.toMatch(/alert|style|aria-live/);
    });

    it('links to the control where the field has no id, and lists one with neither unlinked', () => {
        // All the summary reads of an element is its id.
        const field = { id: '' } as Element;
        const control = { id: 'seat' } as Element;
        const words = 'Choose a seat.';
        const drawn = renderToStaticMarkup(
            <ErrorSummary
                errors={[
                    { field, control, words },
                    { field, words },
                ]}
            />
        );
        expect(drawn).toContain(
            '<li><a href="#seat">Choose a seat.</a></li><li>Choose a seat.</li>'
        );
    });
});

describe('an empty slot', () => {
    it('is nothing when it holds only a list or a fragment of nothing', () => {
        const none = false as boolean;
        expect(
            renderToStaticMarkup(
                <PortfolioStrip
                    about="./about/"
                    source={SOURCE}
                    tools={<>{none && 'Tour'}</>}
                    toolsLabel="Tour"
                />
            )
        ).toBe(renderToStaticMarkup(<PortfolioStrip about="./about/" source={SOURCE} />));
        expect(
            renderToStaticMarkup(
                <DemoFooter
                    about="./about/"
                    source={SOURCE}
                    aside={
                        <>
                            {none && 'One.'}
                            {none && 'Two.'}
                        </>
                    }
                />
            )
        ).toBe(renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />));
        expect(renderToStaticMarkup(<Callout title={[none && 'Saved']} />)).toBe(
            renderToStaticMarkup(<Callout />)
        );
    });

    it('is nothing in the strip and the footer, as it is in a field and a callout', () => {
        expect(
            renderToStaticMarkup(
                <PortfolioStrip about="./about/" source={SOURCE} tools="" toolsLabel="Tour" />
            )
        ).toBe(renderToStaticMarkup(<PortfolioStrip about="./about/" source={SOURCE} />));
        expect(renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} aside="" />)).toBe(
            renderToStaticMarkup(<DemoFooter about="./about/" source={SOURCE} />)
        );
    });
});

describe('the status provider', () => {
    it("draws a status line out of sight before what it holds, as StatusLine's markup", () => {
        expect(
            renderToStaticMarkup(
                <StatusProvider>
                    <p>Seats</p>
                </StatusProvider>
            )
        ).toBe(
            '<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div><p>Seats</p>'
        );
        expect(renderToStaticMarkup(<StatusLine />)).toBe(
            '<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>'
        );
    });

    it('throws for a part with no provider above it, since its words would reach no one', () => {
        const Alone = () => {
            useStatus();
            return null;
        };
        expect(() => renderToStaticMarkup(<Alone />)).toThrow(
            'useStatus needs a StatusProvider above it'
        );
        const Refused = () => {
            useFormRefusal({ invalid: () => undefined });
            return null;
        };
        expect(() => renderToStaticMarkup(<Refused />)).toThrow(
            'useFormRefusal needs a StatusProvider above it'
        );
        // A hook that takes no say of its own names only the provider.
        const Said = () => {
            useSaid('3 results.');
            return null;
        };
        expect(() => renderToStaticMarkup(<Said />)).toThrow(
            /^useSaid needs a StatusProvider above it$/
        );
        expect(() => renderToStaticMarkup(<Refused />)).toThrow(
            /^useFormRefusal needs a StatusProvider above it, or a say of its own$/
        );
        expect(
            renderToStaticMarkup(
                <StatusProvider>
                    <Refused />
                </StatusProvider>
            )
        ).toBe('<div class="dk-visually-hidden" role="log" aria-relevant="additions"></div>');
    });
});

describe('a field marked required or optional', () => {
    it('hides a required mark from a screen reader, with its space outside it, and marks the control', () => {
        expect(renderToStaticMarkup(<InputField id="n" label="Name" mark="required" />)).toBe(
            '<div class="dk-field"><label class="dk-field-label" for="n" id="n-label">Name ' +
                '<span class="dk-field-mark" aria-hidden="true">(required)</span></label>' +
                '<input class="dk-input" id="n" aria-required="true"/></div>'
        );
    });

    it("keeps an optional mark in the name, and a page's own aria-required where there is no mark", () => {
        expect(renderToStaticMarkup(<InputField id="n" label="Note" mark="optional" />)).toContain(
            'Note <span class="dk-field-mark">(optional)</span>'
        );
        expect(renderToStaticMarkup(<InputField id="n" label="Note" aria-required />)).toContain(
            'aria-required="true"'
        );
    });

    it("keeps a set of choices' words in its name, and marks only a set of radios required", () => {
        const choices = [{ value: 'a', label: 'A' }];
        const radios = renderToStaticMarkup(
            <ChoiceField id="r" label="Pick" name="r" mark="required" choices={choices} />
        );
        expect(radios).toContain('<span class="dk-field-mark">(required)</span>');
        expect(radios).toContain('aria-required="true"');
        const boxes = renderToStaticMarkup(
            <ChoiceField
                id="c"
                label="Pick"
                name="c"
                type="checkbox"
                mark="required"
                choices={choices}
            />
        );
        expect(boxes).not.toContain('aria-required');
    });
});

describe("a field's named measure", () => {
    /** Each field as a page draws it, with the measure given or none. */
    const FIELDS: Readonly<Record<string, (measure?: 'short' | 'full') => string>> = {
        InputField: (measure) =>
            renderToStaticMarkup(<InputField id="f" label="Quantity" measure={measure} />),
        SelectField: (measure) =>
            renderToStaticMarkup(
                <SelectField id="f" label="Size" measure={measure}>
                    <option>Small</option>
                </SelectField>
            ),
        'a read-only SelectField': (measure) =>
            renderToStaticMarkup(
                <SelectField id="f" label="Size" defaultValue="s" readOnly measure={measure}>
                    <option value="s">Small</option>
                </SelectField>
            ),
        TextareaField: (measure) =>
            renderToStaticMarkup(<TextareaField id="f" label="Note" measure={measure} />),
        ValueField: (measure) =>
            renderToStaticMarkup(
                <ValueField id="f" label="Round" defaultValue="3" measure={measure} />
            ),
        ChoiceField: (measure) =>
            renderToStaticMarkup(
                <ChoiceField
                    id="f"
                    label="Pick"
                    name="f"
                    choices={[{ value: 'a', label: 'A' }]}
                    measure={measure}
                />
            ),
        CheckboxField: (measure) =>
            renderToStaticMarkup(
                <CheckboxField id="f" name="f" label="Double" measure={measure} />
            ),
        'a read-only CheckboxField': (measure) =>
            renderToStaticMarkup(
                <CheckboxField id="f" name="f" label="Double" readOnly checked measure={measure} />
            ),
        StepperField: (measure) =>
            renderToStaticMarkup(
                <StepperField id="f" label="Bid" min={0} max={10} measure={measure} />
            ),
    };

    for (const [name, draw] of Object.entries(FIELDS))
        it(`sets the measure on ${name}'s frame alone, and draws as before without it`, () => {
            for (const measure of ['short', 'full'] as const) {
                const drawn = draw(measure);
                const frame = /^<(?:div|fieldset) class="([^"]*)"/.exec(drawn)?.[1] ?? '';
                expect(frame.split(' '), `${name} ${measure}`).toContain(`dk-field-${measure}`);
                // Only the frame holds it, never the control or anything else drawn.
                expect(drawn.split(`dk-field-${measure}`), `${name} ${measure}`).toHaveLength(2);
                // Without the measure, the markup is the same less the class.
                expect(drawn.replace(` dk-field-${measure}`, '')).toBe(draw());
            }
            expect(draw()).not.toMatch(/dk-field-(?:short|full)/);
        });
});

describe("a choice's words", () => {
    /** Each choice label in the markup, from its opening tag to its close. */
    const choicesIn = (markup: string) =>
        [
            ...markup.matchAll(
                /<label\b[^>]*\bclass="(?:[^"]*\s)?dk-choice(?:\s[^"]*)?"[^>]*>[\s\S]*?<\/label>/g
            ),
        ].map(([label]) => label);
    /** Whether a choice holds its words in the element the exact layout keys on, by its control. */
    const marked = (label: string) => /<input[^>]*>\s*<span class="dk-choice-words">/.test(label);

    it('are marked in every choice a component draws', () => {
        const drawn = [
            renderToStaticMarkup(<CheckboxField id="double" name="double" label="Double" />),
            renderToStaticMarkup(
                <CheckboxField id="agree" name="agree" label="Agree" required mark="required" />
            ),
            renderToStaticMarkup(
                <ChoiceField
                    id="rule"
                    label="Rule"
                    name="rule"
                    choices={[
                        { value: 'pin', label: 'Pin', hint: 'to the top' },
                        { value: 'hide', label: 'Hide' },
                    ]}
                />
            ),
            renderToStaticMarkup(
                <ChoiceField
                    id="facets"
                    label="Show"
                    name="facets"
                    type="checkbox"
                    row
                    choices={[{ value: 'brand', label: 'Brand' }]}
                />
            ),
        ].join('');
        const choices = choicesIn(drawn);
        expect(choices).toHaveLength(5);
        expect(choices.filter((label) => !marked(label))).toEqual([]);
    });

    it("are marked in every choice the reference's markup writes", () => {
        const reference = readFileSync(new URL('../REFERENCE.md', import.meta.url), 'utf8');
        const choices = choicesIn(reference);
        expect(choices.length).toBeGreaterThan(0);
        expect(choices.filter((label) => !marked(label))).toEqual([]);
    });
});
