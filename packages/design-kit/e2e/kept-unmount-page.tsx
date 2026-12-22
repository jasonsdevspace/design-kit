import {
    Activity,
    Component,
    type ReactNode,
    startTransition,
    StrictMode,
    Suspense,
    use,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { attachDialog, keepFocus, moveFocus } from '../src/controls.js';
import { useArrivalFocus, useKeptFocus } from '../src/react.js';

/*
 * The page kept-focus.spec.tsx draws with React to take a kept part away with focus inside it, one
 * scene at a time, named by `scene` before this script runs: a part unmounted by itself or with an
 * ancestor, nested parts, a part in an open shadow root, a target changed as the part goes, a part
 * attached through a ref made afresh on every render, a page's or a dialog's or a view's own move
 * for the same change, a control removed before the part goes, a part hidden by `Activity` or by a
 * Suspense boundary, a plain `keepFocus` part inside a hook's part and one around it, a hook's part
 * a script takes away, and a control blurred by an effect's second run under `StrictMode`. Each
 * scene puts what the spec calls in `act`, drawn at once, and every focus the page sees is listed
 * by id. A page that sets `strict` draws under `StrictMode`. The scenes that record the order of a
 * commit's microtasks list in `order` each delivery of an observer made before the kit's, and each
 * microtask a ref cleanup placed after the kept part's queues. The matrix scene draws a hook's part
 * in the page's root or in an open or closed shadow root, with the places `matrix` names, and lists
 * in `moves` every focus in its tree.
 */

export type Unmount = {
    scene: string;
    strict?: boolean;
    /** For the matrix scene, the root the part sits in and which of its places are drawn. */
    matrix?: { root: 'page' | 'open' | 'closed'; places: 'target' | 'fallback' | 'home' };
    /** For the matrix scene, the root its tree is drawn in, and every focus there by id. */
    tree?: Document | ShadowRoot;
    moves: string[];
    act: Record<string, (given?: string) => void>;
    focused: string[];
    order: string[];
};
const page = window as unknown as Unmount;
page.act = {};
page.focused = [];
page.moves = [];
page.order = [];
if (page.scene === 'ordered' || page.scene === 'plainInside')
    new MutationObserver(() => {
        page.order.push('delivery');
    }).observe(document, { childList: true, subtree: true });

/**
 * A ref whose cleanup queues a microtask that lists itself in `order`, so an element after the kept
 * part's in a deletion shows where the hook's own microtasks fall.
 */
const logged = () => () => {
    queueMicrotask(() => {
        page.order.push('cleanup');
    });
};

/** A change to the page outside React, which queues the observers' delivery before a commit. */
const changeFirst = () => {
    document.body.append(document.createElement('span'));
};
document.addEventListener('focusin', (event) => {
    page.focused.push((event.composedPath()[0] as Element).id);
});

/** Puts each action in `act`, each change in it drawn at once. */
const acts = (actions: Record<string, (given?: string) => void>) => {
    for (const [name, action] of Object.entries(actions))
        page.act[name] = (given) => {
            flushSync(() => {
                action(given);
            });
        };
};

/** The headings outside every part, which take focus. */
const Headings = () => (
    <>
        <h1 id="page-heading" tabIndex={-1}>
            Mugs
        </h1>
        <h2 id="results-heading" tabIndex={-1}>
            Results
        </h2>
        <h2 id="other-heading" tabIndex={-1}>
            Other
        </h2>
        <button type="button" id="outside">
            Outside
        </button>
    </>
);

/** A part whose target is inside it, with the fallbacks given. */
const Part = ({ fallbacks, control = true }: { fallbacks: string[]; control?: boolean }) => {
    const part = useKeptFocus<HTMLDivElement>('inside-heading', { fallbacks });
    return (
        <div id="part" ref={part}>
            <h2 id="inside-heading" tabIndex={-1}>
                Filters
            </h2>
            {control ? (
                <button type="button" id="inside">
                    Blue
                </button>
            ) : null}
        </div>
    );
};

/** One part, unmounted by itself or with the section around it, with a fallback or none. */
const Single = () => {
    const [part, setPart] = useState(true);
    const [section, setSection] = useState(true);
    const [fallbacks, setFallbacks] = useState(['results-heading']);
    acts({
        unmount: () => {
            setPart(false);
        },
        unmountSection: () => {
            setSection(false);
        },
        noFallback: () => {
            setFallbacks([]);
        },
    });
    return (
        <main>
            <Headings />
            {section ? (
                <section id="section">{part ? <Part fallbacks={fallbacks} /> : null}</section>
            ) : null}
        </main>
    );
};

/** An inner part inside an outer one, every place of the inner part inside both. */
const Both = ({ innerFallback, outerTarget }: { innerFallback: string; outerTarget: string }) => {
    const outer = useKeptFocus<HTMLDivElement>(outerTarget, { fallbacks: ['outer-fallback'] });
    const inner = useKeptFocus<HTMLDivElement>('inner-target', { fallbacks: [innerFallback] });
    return (
        <div id="outer" ref={outer}>
            <h2 id="outer-target" tabIndex={-1}>
                Outer
            </h2>
            <h2 id="inner-fallback" tabIndex={-1}>
                Inner fallback
            </h2>
            <div id="inner" ref={inner}>
                <h2 id="inner-target" tabIndex={-1}>
                    Inner
                </h2>
                <button type="button" id="inside">
                    Blue
                </button>
            </div>
        </div>
    );
};

/** Nested parts unmounted in one commit, or given places outside both first. */
const Nested = () => {
    const [shown, setShown] = useState(true);
    const [innerFallback, setInnerFallback] = useState('inner-fallback');
    const [outerTarget, setOuterTarget] = useState('outer-target');
    acts({
        unmount: () => {
            setShown(false);
        },
        outside: () => {
            setInnerFallback('inner-fallback-outside');
            setOuterTarget('outer-target-outside');
        },
    });
    return (
        <main>
            <h2 id="outer-fallback" tabIndex={-1}>
                Outer fallback
            </h2>
            <h2 id="inner-fallback-outside" tabIndex={-1}>
                Inner fallback outside
            </h2>
            <h2 id="outer-target-outside" tabIndex={-1}>
                Outer target outside
            </h2>
            {shown ? <Both innerFallback={innerFallback} outerTarget={outerTarget} /> : null}
        </main>
    );
};

/** An inner part with an autofocused control, drawn inside an outer part watched already. */
const Inner = ({ control }: { control: boolean }) => {
    const inner = useKeptFocus<HTMLDivElement>('inner-target', { fallbacks: ['inner-fallback'] });
    return (
        <div id="inner" ref={inner}>
            {control ? (
                // Focused by React as it is drawn, before the parts' refs are attached.
                <button type="button" id="apply" autoFocus>
                    Apply
                </button>
            ) : null}
        </div>
    );
};

const Autofocused = () => {
    const outer = useKeptFocus<HTMLDivElement>('outer-target');
    const [inner, setInner] = useState(false);
    const [control, setControl] = useState(true);
    acts({
        draw: () => {
            setInner(true);
        },
        unmount: () => {
            setInner(false);
        },
        remove: () => {
            setControl(false);
        },
    });
    return (
        <main>
            <div id="outer" ref={outer}>
                <h2 id="outer-target" tabIndex={-1}>
                    Outer
                </h2>
                <h2 id="inner-fallback" tabIndex={-1}>
                    Inner fallback
                </h2>
                {inner ? <Inner control={control} /> : null}
            </div>
        </main>
    );
};

/** A part whose target names an id its root and the page both hold. */
const InnerPart = () => {
    const inner = useKeptFocus<HTMLDivElement>('results-heading');
    return (
        <div id="part" ref={inner}>
            <button type="button" id="inside">
                Blue
            </button>
        </div>
    );
};

/** An inner part in an open shadow root, with a heading beside it, inside an outer part. */
const Shadowed = () => {
    const outer = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['outer-fallback'] });
    const [root, setRoot] = useState<ShadowRoot | null>(null);
    const [part, setPart] = useState(true);
    const [heading, setHeading] = useState(true);
    acts({
        unmount: () => {
            setPart(false);
        },
        unmountWithHeading: () => {
            setPart(false);
            setHeading(false);
        },
    });
    return (
        <main>
            <Headings />
            <h2 id="outer-fallback" tabIndex={-1}>
                Outer fallback
            </h2>
            <div id="outer" ref={outer}>
                <div
                    id="host"
                    ref={(host) => {
                        if (host && !host.shadowRoot) setRoot(host.attachShadow({ mode: 'open' }));
                    }}
                />
            </div>
            {root
                ? createPortal(
                      <>
                          {heading ? (
                              <h2 id="results-heading" tabIndex={-1}>
                                  The widget’s own results
                              </h2>
                          ) : null}
                          {part ? <InnerPart /> : null}
                      </>,
                      root
                  )
                : null}
        </main>
    );
};

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    override state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    override render() {
        return this.state.failed ? <p id="failed">Failed</p> : this.props.children;
    }
}

const Throws = ({ when }: { when: boolean }) => {
    if (when) throw new Error('A render thrown away');
    return null;
};

/** A part drawn by a component that stays, whose target changes in the commit that unmounts it. */
const Changing = () => {
    const [target, setTarget] = useState('results-heading');
    const [part, setPart] = useState(true);
    const kept = useKeptFocus<HTMLDivElement>(target);
    acts({
        unmount: () => {
            setTarget('other-heading');
            setPart(false);
        },
    });
    return (
        <main>
            <Headings />
            {part ? (
                <div id="part" ref={kept}>
                    <button type="button" id="inside">
                        Blue
                    </button>
                </div>
            ) : null}
        </main>
    );
};

/** A part whose component a render thrown into an error boundary unmounts, with a new target. */
const Holder = ({ at, thrown }: { at: string; thrown: boolean }) => {
    const kept = useKeptFocus<HTMLDivElement>(at);
    return (
        <div id="part" ref={kept}>
            <button type="button" id="inside">
                Blue
            </button>
            <Throws when={thrown} />
        </div>
    );
};

const Thrown = () => {
    const [target, setTarget] = useState('results-heading');
    const [thrown, setThrown] = useState(false);
    acts({
        throwAway: () => {
            setTarget('other-heading');
            setThrown(true);
        },
    });
    return (
        <main>
            <Headings />
            <Boundary>
                <Holder at={target} thrown={thrown} />
            </Boundary>
        </main>
    );
};

/** A part attached through a ref made afresh on every render. */
const Inline = () => {
    const kept = useKeptFocus<HTMLDivElement>('results-heading');
    const [round, setRound] = useState(0);
    const [control, setControl] = useState(true);
    acts({
        render: () => {
            setRound((now) => now + 1);
        },
        remove: () => {
            setControl(false);
        },
        removeAndRender: () => {
            setControl(false);
            setRound((now) => now + 1);
        },
    });
    return (
        <main>
            <Headings />
            <div id="part" data-round={round} ref={(element) => kept(element)}>
                {control ? (
                    <button type="button" id="inside">
                        Blue
                    </button>
                ) : null}
            </div>
        </main>
    );
};

/** A part inside a modal dialog that hands focus back to its opener as it is taken down. */
const InDialog = ({ control }: { control: boolean }) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const kept = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['results-heading'] });
    useLayoutEffect(() => {
        if (!dialog.current) return undefined;
        const controller = new AbortController();
        const open = attachDialog(dialog.current, { signal: controller.signal });
        open(document.getElementById('opener') ?? undefined);
        return () => {
            controller.abort();
        };
    }, []);
    return (
        <dialog ref={dialog} className="dk-dialog" aria-label="Filters">
            <div id="part" ref={kept}>
                {control ? (
                    <button type="button" id="inside">
                        Blue
                    </button>
                ) : null}
            </div>
        </dialog>
    );
};

const Loaded = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('loaded');
    return (
        <h2 id="loaded" ref={heading}>
            Loaded
        </h2>
    );
};

/** A part whose control's press takes it away and draws a view a moment later. */
const Taken = ({
    control,
    leave,
    load,
}: {
    control: boolean;
    leave: () => void;
    load: () => void;
}) => {
    const kept = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['results-heading'] });
    return (
        <div id="part" ref={kept}>
            {control ? (
                <button
                    type="button"
                    id="inside"
                    onClick={() => {
                        startTransition(leave);
                        setTimeout(() => {
                            startTransition(load);
                        }, 100);
                    }}
                >
                    Blue
                </button>
            ) : null}
        </div>
    );
};

/** A part the page takes away while it moves focus itself, or while a dialog or a view does. */
const Moved = () => {
    const [part, setPart] = useState(true);
    const [dialog, setDialog] = useState(false);
    const [control, setControl] = useState(true);
    const [loaded, setLoaded] = useState(false);
    acts({
        unmountAndMove: () => {
            setPart(false);
            moveFocus('page-heading');
        },
        openDialog: () => {
            setDialog(true);
        },
        closeDialog: () => {
            setDialog(false);
        },
        remove: () => {
            setControl(false);
        },
        unmount: () => {
            setPart(false);
        },
    });
    return (
        <main>
            <Headings />
            <button type="button" id="opener">
                Filters
            </button>
            {part ? (
                <Taken
                    control={control}
                    leave={() => {
                        setPart(false);
                    }}
                    load={() => {
                        setLoaded(true);
                    }}
                />
            ) : null}
            {dialog ? <InDialog control={control} /> : null}
            {loaded ? <Loaded /> : null}
        </main>
    );
};

const never = new Promise<never>(() => undefined);

const Waits = ({ when }: { when: boolean }) => {
    if (when) use(never);
    return null;
};

/** A part hidden by `Activity` or by a Suspense boundary showing its fallback. */
const Hidden = () => {
    const [mode, setMode] = useState<'visible' | 'hidden'>('visible');
    const [waits, setWaits] = useState(false);
    const [control, setControl] = useState(true);
    acts({
        hide: () => {
            setMode('hidden');
        },
        removeAndHide: () => {
            setControl(false);
            setMode('hidden');
        },
        suspend: () => {
            setWaits(true);
        },
    });
    return (
        <main>
            <Headings />
            <Activity mode={mode}>
                <section id="activity">
                    <Part fallbacks={['results-heading']} control={control} />
                </section>
            </Activity>
            <Suspense fallback={<p id="waiting">Loading</p>}>
                <section id="suspended">
                    <SuspendedPart />
                    <Waits when={waits} />
                </section>
            </Suspense>
        </main>
    );
};

const SuspendedPart = () => {
    const part = useKeptFocus<HTMLDivElement>('suspended-heading', {
        fallbacks: ['other-heading'],
    });
    return (
        <div id="suspended-part" ref={part}>
            <h2 id="suspended-heading" tabIndex={-1}>
                Waiting
            </h2>
            <button type="button" id="suspended-inside">
                Red
            </button>
        </div>
    );
};

/** The hook's part of the matrix scene, with its target and its fallback outside it. */
const MatrixPart = () => {
    const part = useKeptFocus<HTMLDivElement>('target', { fallbacks: ['fallback'] });
    return (
        <div id="part" ref={part}>
            <button type="button" id="control">
                Control
            </button>
        </div>
    );
};

/**
 * The tree of the matrix scene: the part in an app frame's body inside a main content, unmounted,
 * hidden by `Activity` or hidden by a Suspense boundary, with the places `matrix` names drawn.
 */
const MatrixTree = () => {
    const [shown, setShown] = useState(true);
    const [mode, setMode] = useState<'visible' | 'hidden'>('visible');
    const [waits, setWaits] = useState(false);
    const places = page.matrix?.places ?? 'target';
    acts({
        unmount: () => {
            setShown(false);
        },
        hide: () => {
            setMode('hidden');
        },
        suspend: () => {
            setWaits(true);
        },
    });
    return (
        <main id="main" tabIndex={-1}>
            <div className="dk-app">
                <div className="dk-app-body" id="home" tabIndex={-1}>
                    {places === 'target' ? (
                        <h2 id="target" tabIndex={-1}>
                            Target
                        </h2>
                    ) : null}
                    {places === 'home' ? null : (
                        <h2 id="fallback" tabIndex={-1}>
                            Fallback
                        </h2>
                    )}
                    <Activity mode={mode}>
                        <Suspense fallback={<p id="waiting">Loading</p>}>
                            <section id="section">
                                {shown ? <MatrixPart /> : null}
                                <Waits when={waits} />
                            </section>
                        </Suspense>
                    </Activity>
                </div>
            </div>
        </main>
    );
};

/** Lists each focus in the tree by id, and each in the page outside it with the page's name. */
const listMoves = (tree: Document | ShadowRoot) => {
    page.tree = tree;
    tree.addEventListener(
        'focusin',
        (event) => {
            const node = event.composedPath()[0] as Element;
            page.moves.push(node.id || node.localName);
        },
        true
    );
    if (tree !== document)
        document.addEventListener(
            'focusin',
            (event) => {
                const node = event.composedPath()[0] as Element;
                if (node.getRootNode() === document && node.id !== 'host')
                    page.moves.push(`page ${node.id || node.localName}`);
            },
            true
        );
};

/** The matrix scene: the tree in the page's own root, or in an open or closed shadow root. */
const Matrix = () => {
    const where = page.matrix?.root ?? 'page';
    const [root, setRoot] = useState<ShadowRoot | null>(null);
    if (where === 'page') {
        if (!page.tree) listMoves(document);
        return <MatrixTree />;
    }
    return (
        <main id="page-main" tabIndex={-1}>
            <h1>Mugs</h1>
            <div
                id="host"
                ref={(host) => {
                    if (host && !root) {
                        const shadow = host.attachShadow({ mode: where });
                        listMoves(shadow);
                        setRoot(shadow);
                    }
                }}
            />
            {root ? createPortal(<MatrixTree />, root) : null}
        </main>
    );
};

/** The signal of the plain part, which the page keeps. */
const plainSignal = new AbortController();

/** A hook's part around a plain `keepFocus` part whose control React focuses as it draws. */
const Around = ({ control }: { control: boolean }) => {
    const around = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['other-heading'] });
    return (
        <div id="around" ref={around}>
            <h2 id="plain-target" tabIndex={-1}>
                Plain
            </h2>
            <div
                id="plain"
                ref={(element) => {
                    if (element)
                        keepFocus(element, 'plain-target', {
                            fallbacks: ['results-heading'],
                            signal: plainSignal.signal,
                        });
                }}
            >
                {control ? (
                    <button type="button" id="inside" autoFocus>
                        Blue
                    </button>
                ) : null}
            </div>
            <span ref={logged} />
        </div>
    );
};

/** The plain part inside a hook's part, unmounted with the hook's, or its control removed. */
const PlainInside = () => {
    const [shown, setShown] = useState(true);
    const [control, setControl] = useState(true);
    acts({
        unmount: () => {
            setShown(false);
        },
        changeThenUnmount: () => {
            changeFirst();
            setShown(false);
        },
        remove: () => {
            setControl(false);
        },
    });
    return (
        <main>
            <Headings />
            {shown ? <Around control={control} /> : null}
        </main>
    );
};

/** An autofocused control blurred by its effect's second run, as `StrictMode` runs it. */
const Blurred = () => {
    const part = useKeptFocus<HTMLDivElement>('results-heading');
    const runs = useRef(0);
    useEffect(() => {
        runs.current += 1;
        if (runs.current === 2) document.getElementById('inside')?.blur();
    }, []);
    return (
        <main>
            <Headings />
            <div id="part" ref={part}>
                <button type="button" id="inside" autoFocus>
                    Blue
                </button>
            </div>
        </main>
    );
};

/** The signal of the page's own watch on a part a hook holds too, which the page keeps. */
const sharedSignal = new AbortController();

/** An outer part around an inner one that a hook holds while `hooked` and the page may watch too. */
const SharedParts = ({ hooked, control }: { hooked: boolean; control: boolean }) => {
    const outer = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['page-heading'] });
    const inner = useKeptFocus<HTMLDivElement>('results-heading');
    return (
        <div id="outer" ref={outer}>
            <div id="inner" ref={hooked ? inner : undefined}>
                {control ? (
                    <button type="button" id="inside">
                        Blue
                    </button>
                ) : null}
            </div>
        </div>
    );
};

const Shared = () => {
    const [shown, setShown] = useState(true);
    const [hooked, setHooked] = useState(true);
    const [control, setControl] = useState(true);
    acts({
        watch: () => {
            const inner = document.getElementById('inner');
            if (inner) keepFocus(inner, 'other-heading', { signal: sharedSignal.signal });
        },
        unhook: () => {
            setHooked(false);
        },
        unmount: () => {
            setShown(false);
        },
        remove: () => {
            setControl(false);
        },
    });
    return (
        <main>
            <Headings />
            {shown ? <SharedParts hooked={hooked} control={control} /> : null}
        </main>
    );
};

/**
 * A part in an open shadow root whose heading the page's script wrote there, so it stays in the root
 * as the host goes, inside an outer part.
 */
const HostGone = () => {
    const outer = useKeptFocus<HTMLDivElement>('missing', { fallbacks: ['outer-fallback'] });
    const [slot, setSlot] = useState<Element | null>(null);
    const [host, setHost] = useState(true);
    acts({
        unmount: () => {
            setHost(false);
        },
    });
    return (
        <main>
            <Headings />
            <h2 id="outer-fallback" tabIndex={-1}>
                Outer fallback
            </h2>
            <div id="outer" ref={outer}>
                {host ? (
                    <div
                        id="host"
                        ref={(element) => {
                            if (!element || element.shadowRoot) return;
                            const root = element.attachShadow({ mode: 'open' });
                            root.innerHTML =
                                '<h2 id="results-heading" tabindex="-1">The widget’s own results</h2>' +
                                '<div id="slot"></div>';
                            setSlot(root.querySelector('#slot'));
                        }}
                    />
                ) : null}
            </div>
            {host && slot ? createPortal(<InnerPart />, slot) : null}
        </main>
    );
};

/** A hook part with no place outside it. */
const AppPart = ({ shown }: { shown: boolean }) => {
    const kept = useKeptFocus<HTMLDivElement>('inside-heading');
    return (
        <div id="part" ref={kept}>
            <h2 id="inside-heading" tabIndex={-1}>
                Filters
            </h2>
            {shown ? (
                <button type="button" id="inside">
                    Blue
                </button>
            ) : null}
        </div>
    );
};

/** The part inside an app frame whose body is the only home, with no main content. */
const AppFrame = () => {
    const [part, setPart] = useState(true);
    const [control, setControl] = useState(true);
    acts({
        remove: () => {
            setControl(false);
        },
        unmount: () => {
            setPart(false);
        },
    });
    return (
        <div className="dk-app">
            <div className="dk-app-body" id="app-body" tabIndex={-1}>
                {part ? <AppPart shown={control} /> : null}
            </div>
        </div>
    );
};

/** The plain part inside a hook's part, inside an `Activity` the page may hide. */
const PlainInsideHidden = () => {
    const [mode, setMode] = useState<'visible' | 'hidden'>('visible');
    const [control, setControl] = useState(true);
    acts({
        remove: () => {
            setControl(false);
        },
        hide: () => {
            setMode('hidden');
        },
    });
    return (
        <main>
            <Headings />
            <Activity mode={mode}>
                <Around control={control} />
            </Activity>
        </main>
    );
};

/** The signal of the page's own watch on the one part a hook holds, which the page keeps. */
const aloneSignal = new AbortController();

/** One hook part the page may watch too, unmounted or hidden in an `Activity`. */
const SharedAlone = () => {
    const [shown, setShown] = useState(true);
    const [mode, setMode] = useState<'visible' | 'hidden'>('visible');
    acts({
        watch: () => {
            const part = document.getElementById('part');
            if (part) keepFocus(part, 'other-heading', { signal: aloneSignal.signal });
        },
        unmount: () => {
            setShown(false);
        },
        hide: () => {
            setMode('hidden');
        },
    });
    return (
        <main>
            <Headings />
            <Activity mode={mode}>
                {shown ? <Part fallbacks={['results-heading']} /> : null}
            </Activity>
        </main>
    );
};

/** The signal of the page's own watch on the part whose display is `contents`. */
const contentsSignal = new AbortController();

/** A part whose own display is `contents`, which the hook holds while `hooked`. */
const ContentsPart = ({ hooked, control }: { hooked: boolean; control: boolean }) => {
    const kept = useKeptFocus<HTMLDivElement>('results-heading');
    return (
        <div id="part" style={{ display: 'contents' }} ref={hooked ? kept : undefined}>
            {control ? (
                <button type="button" id="inside" autoFocus>
                    Blue
                </button>
            ) : null}
        </div>
    );
};

const Contents = () => {
    const [hooked, setHooked] = useState(true);
    const [control, setControl] = useState(true);
    acts({
        watch: () => {
            const part = document.getElementById('part');
            if (part) keepFocus(part, 'other-heading', { signal: contentsSignal.signal });
        },
        unhook: () => {
            setHooked(false);
        },
        remove: () => {
            setControl(false);
        },
    });
    return (
        <main>
            <Headings />
            <ContentsPart hooked={hooked} control={control} />
        </main>
    );
};

/**
 * A hook part attached through a merged ref made afresh on every render, inside a wrapper a render
 * hides by a class, which no observer sees, or by the `hidden` attribute.
 */
const Merged = () => {
    const kept = useKeptFocus<HTMLDivElement>('results-heading');
    const [hidden, setHidden] = useState<'class' | 'attribute' | null>(null);
    // The attribute `hideByAttribute` sets, `hidden` unless it is given `inert`.
    const [attribute, setAttribute] = useState<'hidden' | 'inert'>('hidden');
    acts({
        hide: () => {
            setHidden('class');
        },
        hideByAttribute: (given) => {
            setAttribute(given === 'inert' ? 'inert' : 'hidden');
            setHidden('attribute');
        },
    });
    return (
        <main>
            <Headings />
            <style>{'.gone { display: none }'}</style>
            <section
                id="wrapper"
                className={hidden === 'class' ? 'gone' : undefined}
                hidden={hidden === 'attribute' && attribute === 'hidden'}
                inert={hidden === 'attribute' && attribute === 'inert'}
            >
                <div
                    id="part"
                    ref={(element) => {
                        const cleanup = kept(element);
                        return () => {
                            if (typeof cleanup === 'function') cleanup();
                        };
                    }}
                >
                    <button type="button" id="inside">
                        Blue
                    </button>
                </div>
            </section>
        </main>
    );
};

/** A hook's part with a ref cleanup after its own, unmounted after a change outside React or not. */
const OrderedPart = () => {
    const part = useKeptFocus<HTMLDivElement>('inside-heading', { fallbacks: ['results-heading'] });
    return (
        <div id="part" ref={part}>
            <h2 id="inside-heading" tabIndex={-1}>
                Filters
            </h2>
            <button type="button" id="inside">
                Blue
            </button>
            <span ref={logged} />
        </div>
    );
};

const Ordered = () => {
    const [shown, setShown] = useState(true);
    acts({
        unmount: () => {
            setShown(false);
        },
        changeThenUnmount: () => {
            changeFirst();
            setShown(false);
        },
    });
    return (
        <main>
            <Headings />
            {shown ? <OrderedPart /> : null}
        </main>
    );
};

/** The signal of the plain part around a hook's part, which the page keeps. */
const aroundSignal = new AbortController();

/** Watches the wrapper React draws as a plain part, with the signal the page keeps. */
const watchAround = (element: HTMLDivElement | null) => {
    if (element)
        keepFocus(element, 'plain-target', {
            fallbacks: ['results-heading'],
            signal: aroundSignal.signal,
        });
};

/** A plain part around a hook's part, with a control of its own outside the hook's. */
const PlainAround = () => {
    const [shown, setShown] = useState(true);
    const [control, setControl] = useState(true);
    acts({
        remove: () => {
            setControl(false);
        },
        unmount: () => {
            setShown(false);
        },
    });
    return (
        <main>
            <Headings />
            {shown ? (
                <div id="plain" ref={watchAround}>
                    <h2 id="plain-target" tabIndex={-1}>
                        Plain
                    </h2>
                    {control ? (
                        <button type="button" id="plain-control">
                            Red
                        </button>
                    ) : null}
                    <Part fallbacks={['other-heading']} />
                </div>
            ) : null}
        </main>
    );
};

/**
 * A hook's part inside an element the component draws, so React removes that element as it
 * unmounts, and a script may take the part away first.
 */
const ScriptedPart = () => {
    const part = useKeptFocus<HTMLDivElement>('inside-heading', { fallbacks: ['results-heading'] });
    return (
        <section id="holder">
            <div id="part" ref={part}>
                <h2 id="inside-heading" tabIndex={-1}>
                    Filters
                </h2>
                <button type="button" id="inside">
                    Blue
                </button>
            </div>
        </section>
    );
};

const Scripted = () => {
    const [shown, setShown] = useState(true);
    acts({
        takeAway: () => {
            document.getElementById('part')?.remove();
        },
        unmount: () => {
            setShown(false);
        },
    });
    return (
        <main>
            <Headings />
            {shown ? <ScriptedPart /> : null}
        </main>
    );
};

const SCENES: Record<string, () => ReactNode> = {
    single: Single,
    nested: Nested,
    autofocused: Autofocused,
    shadowed: Shadowed,
    changing: Changing,
    thrown: Thrown,
    inline: Inline,
    moved: Moved,
    hidden: Hidden,
    plainInside: PlainInside,
    blurred: Blurred,
    shared: Shared,
    hostGone: HostGone,
    appFrame: AppFrame,
    plainInsideHidden: PlainInsideHidden,
    sharedAlone: SharedAlone,
    contents: Contents,
    merged: Merged,
    ordered: Ordered,
    plainAround: PlainAround,
    scripted: Scripted,
    matrix: Matrix,
};

const Scene = SCENES[page.scene] ?? Single;
const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        page.strict ? (
            <StrictMode>
                <Scene />
            </StrictMode>
        ) : (
            <Scene />
        )
    );
