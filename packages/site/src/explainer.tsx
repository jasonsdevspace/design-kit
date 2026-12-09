import type { ReactNode } from 'react';

import { BASE, NPM, SOURCE } from './routes.js';

/** The GitHub profile of the kit's maker, which the section on who made it links to. */
export const MAKER = 'https://github.com/jasonsdevspace';

/** The portfolio's page on the kit, which tells why and how it was built. */
export const BUILT = 'https://jasonsdevspace.com/projects/design-kit/';

/**
 * The repository at the commit the site was built at, as the tests' file links and the footer's
 * license link are, so the docs a reader follows describe the site they came from.
 */
const builtAt = (commit: string) => `${SOURCE}/tree/${commit}`;

/** A step of what happens as a page loads, with an arrow from the step before. */
const Step = ({
    first = false,
    title,
    children,
}: {
    readonly first?: boolean;
    readonly title: string;
    readonly children: ReactNode;
}) => (
    <li>
        {first ? null : (
            <span className="dk-steps-arrow" aria-hidden="true">
                ↓
            </span>
        )}
        <strong className="dk-steps-title">{title}</strong>{' '}
        <span className="dk-steps-note">{children}</span>
    </li>
);

/**
 * How the design kit works, for a developer deciding whether to use it: what it is for, how to set
 * it up, what happens as a page loads, the mistakes the kit is built to avoid, with a link where
 * the site shows one, the stack, and who made it, in the kit's own explainer layout. The README and
 * the decision records it links are at the commit the site was built at, and the reference at the
 * version the site pins.
 */
export const HowItWorks = ({
    commit,
    version,
}: {
    readonly commit: string;
    readonly version: string;
}) => (
    <>
        <h1>How the design kit works</h1>
        <p className="dk-explainer-lead">
            The design kit is one package of colors, type and controls for a web page or a small
            app, with React or without it. It gives your pages light and dark themes and ready-made
            pieces, such as buttons, fields, dialogs and page layouts, each built to work by
            keyboard and screen reader. ShelfLens and Game Table Tally are built on it.
        </p>
        <p>
            You write your own pages and keep your own styles. The kit draws the pieces those pages
            share, so a fix to a button is made once and reaches every page that installs the
            version with it.
        </p>
        <p>
            <a className="dk-button dk-button-accent" href={`${BASE}controls/`}>
                See every control
            </a>
        </p>

        <section>
            <p className="dk-explainer-number" aria-hidden="true">
                01
            </p>
            <h2 id="setup">How to use it</h2>
            <ol>
                <li>
                    Install it with <code>npm install --save-exact @jasonsdevspace/design-kit</code>
                    . Before 1.0.0 a patch can ask a page to change something, so pin one version
                    and read the changelog before you move to the next.
                </li>
                <li>
                    Load its three sheets in order, <code>tokens.css</code>, <code>base.css</code>{' '}
                    and <code>components.css</code>, through a bundler that reads package exports,
                    such as Vite.
                </li>
                <li>
                    Put the theme script in the head of each page, before the body. With Vite,{' '}
                    <code>themeScriptPlugin()</code> writes it where a{' '}
                    <code>&lt;!-- theme-script --&gt;</code> comment sits, and fails the build if a
                    page has no such comment or has two. <code>browserFloor()</code> sets a build
                    target that keeps the kit&rsquo;s colors as written.
                </li>
                <li>
                    Write each piece&rsquo;s markup with the kit&rsquo;s classes, or draw it with
                    the React components, which write the same markup. Each page of this site shows
                    a piece&rsquo;s states with the code behind each.
                </li>
                <li>
                    Attach what a piece does, such as a dialog that opens or a stepper that counts,
                    with the kit&rsquo;s plain JavaScript functions or its React hooks.
                </li>
            </ol>
            <p>
                The{' '}
                <a href={`${SOURCE}/blob/design-kit-v${version}/packages/design-kit/README.md`}>
                    package&rsquo;s README
                </a>{' '}
                walks through the setup with its code, and the{' '}
                <a href={`${SOURCE}/blob/design-kit-v${version}/packages/design-kit/REFERENCE.md`}>
                    reference
                </a>{' '}
                holds the markup of every piece.
            </p>
        </section>

        <section>
            <p className="dk-explainer-number" aria-hidden="true">
                02
            </p>
            <h2 id="loading">What happens as a page loads</h2>
            <ol className="dk-steps" role="list">
                <Step first title="The theme script runs first.">
                    Inline in the page&rsquo;s head, before anything is drawn, it reads the theme
                    you saved on design-kit.dev, or your system&rsquo;s, and marks the page with it.
                </Step>
                <Step title="Each color picks its theme.">
                    Every color holds a light value and a dark one, and the browser draws the one
                    for the theme the page is marked with.
                </Step>
                <Step title="The base styles set the page.">
                    Its type and colors, the accent behind the text you select, one focus ring for
                    every link and control, and less motion if you ask your system for it.
                </Step>
                <Step title="Each control looks like what it tells a screen reader.">
                    A pressed button looks pressed because of the attribute a screen reader reads as
                    pressed, so what you see and what you hear come from one place.
                </Step>
                <Step title="Your own styles win.">
                    Every one of the kit&rsquo;s rules sits in a cascade layer, which the browser
                    ranks below your own styles outside a layer, so yours win without having to
                    outweigh the kit&rsquo;s.
                </Step>
            </ol>
        </section>

        <section>
            <p className="dk-explainer-number" aria-hidden="true">
                03
            </p>
            <h2 id="wrong">What usually goes wrong, and does not here</h2>
            <p>
                Each of these is a mistake shared styles often make. Each has a test that fails when
                the mistake comes back, and where this site shows one, a link opens it.
            </p>

            <h3>The flash of the wrong theme</h3>
            <p>
                A theme set by a script that runs after the page is drawn paints it light, then
                dark. Here the script runs inline before the first paint, and a page built with the
                kit&rsquo;s Vite plugin fails its build if it leaves the script out.{' '}
                <a href={`${BASE}tokens/#theme`}>How the theme is chosen</a>.
            </p>

            <h3>Shared styles that take over the page</h3>
            <p>
                A style library usually wins by the weight of its selectors, so a page has to
                outweigh it to change anything. Here every value the kit names starts with{' '}
                <code>--dk-</code>, every value it works out for itself with <code>--_dk-</code>,
                and every class with <code>dk-</code>, so your page keeps its own names. Every rule
                sits in a layer of the kit&rsquo;s, so your own styles outside a layer win whatever
                their selectors. A page with layers of its own chooses where the kit&rsquo;s layer
                sits among them. The one exception is the kit&rsquo;s rule for a visitor who asks
                for less motion, which holds over a page&rsquo;s ordinary styles. A test fails if a
                rule slips out of its layer.
            </p>

            <h3>A state you can see but not hear</h3>
            <p>
                A class such as &ldquo;active&rdquo; can make a button look pressed while a screen
                reader hears an ordinary button. Here pressed, open, invalid and unavailable are
                each drawn from the attribute a screen reader reads. A button the kit marks
                unavailable can still be reached with the keyboard, so a keyboard user lands on it
                and hears the words beside it that say why.{' '}
                <a href={`${BASE}controls/#buttons`}>Each state of the buttons</a>.
            </p>

            <h3>A security policy that refuses the styles</h3>
            <p>
                A page can tell the browser to load styles only from its own site, which stops an
                injected style from changing what it shows. Libraries that write their styles from a
                script while the page runs are refused under it, unless the page loosens the policy
                to let them in. The kit&rsquo;s styles load as files from the page&rsquo;s own site
                and its components write markup alone, with no style attribute, so every page of
                this site runs under that policy.
            </p>

            <h3>Colors that fail in the dark</h3>
            <p>
                A palette checked in the light theme alone can leave text too faint to read in the
                dark theme. Here each pairing the palette is meant for, text on every background it
                sits on and the edge of every control, is measured in both themes. Every change and
                every release has to pass that test, whose figures are under{' '}
                <a href={`${BASE}tokens/#contrast`}>Contrast on the tokens page</a>.
            </p>

            <h3>Docs that drift from the code</h3>
            <p>
                Examples written by hand stop matching the code a release or two later. Here each
                block of markup in the kit&rsquo;s{' '}
                <a href={`${SOURCE}/blob/design-kit-v${version}/packages/design-kit/REFERENCE.md`}>
                    reference
                </a>{' '}
                is written from the examples the browser tests draw, and a test fails when a block
                differs from what its example draws. This site is built from the version on npm, so
                what you see is what your page installs.
            </p>
        </section>

        <section>
            <p className="dk-explainer-number" aria-hidden="true">
                04
            </p>
            <h2 id="hood">Under the hood, briefly</h2>
            <p>
                The kit is three sheets of plain CSS, built on custom properties, cascade layers and{' '}
                <code>light-dark()</code>, with React components that draw the same markup a page
                without React writes by hand, and a Vite plugin that puts the theme script inline.
                It is published on npm as{' '}
                <a href={NPM}>
                    <code>@jasonsdevspace/design-kit</code>
                </a>
                , and each version is staged from a tag and goes live when it is promoted. Baseline
                widely available, read on 2026-12-04, sets the floor: Chrome and Edge 125, Firefox
                126 and Safari 17.5. It covers the <code>light-dark()</code> the colors are written
                with. This site is built with Vite and React&rsquo;s static render, and its only
                scripts are the theme script and one of its own, which attaches the kit&rsquo;s
                theme switch, copy buttons, steppers, dialogs and toast and runs the live examples.
            </p>
            <p>
                The repository&rsquo;s <a href={`${builtAt(commit)}#readme`}>README</a> says how the
                kit is built and tested, and the{' '}
                <a href={`${builtAt(commit)}/docs/decisions`}>decision records</a> are beside it,
                each with the options turned down and the test behind the choice.
            </p>
            <p>
                This page is itself an explainer, in the layout and with the pieces shown on{' '}
                <a href={`${BASE}explainer-pieces/`}>Explainer pieces</a>.
            </p>
        </section>

        <section>
            <p className="dk-explainer-number" aria-hidden="true">
                05
            </p>
            <h2 id="who">Who made it</h2>
            <p>
                The design kit is made by Jason Poteet, who built it so his own sites and apps share
                one set of pieces, and published it for any site to use. More of his work is on{' '}
                <a href={MAKER}>his GitHub profile</a>, and{' '}
                <a href={BUILT}>his portfolio&rsquo;s page on the kit</a> tells why and how it was
                built.
            </p>
        </section>
    </>
);
