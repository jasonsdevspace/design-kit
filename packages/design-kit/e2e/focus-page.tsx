import {
    Activity,
    startTransition,
    Suspense,
    use,
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import { attachBusy } from '../src/controls.js';
import { type ArrivalKey, useArrivalFocus, useFocusAfterDraw, useRoving } from '../src/react.js';

type Page = {
    focusTwice?: () => void;
    showLate?: () => void;
    drawAgain?: () => void;
    answerLeave?: () => void;
    answerNamed?: () => void;
    answerShadow?: () => void;
    answerShadowDone?: () => void;
    answerShadowFind?: () => void;
    dropOwner?: () => void;
    hideOwner?: () => void;
    showOwner?: () => void;
    askHidden?: () => void;
    askFromFrame?: () => void;
    nextFrameRound?: () => void;
    answerNow?: () => void;
    answerLater?: () => void;
    searchDelay?: number;
    showAfterGone?: () => void;
    noticeLater?: () => void;
    spyHash?: () => void;
    markHash?: () => void;
};
const page = window as unknown as Page;

/*
 * The page focus.spec.tsx draws with React: players each removed by a button that goes with them,
 * focus going to the next player's button or the list's heading, a round whose heading takes focus
 * when the round changes, tabs whose views take focus on their heading as a press draws them, one
 * with a field that takes focus itself, two requests made in one frame, a row of tabs moved along
 * by the arrow keys or chosen by a press, whose views each take focus on arrival, a view first
 * drawn late beside a field, one gone in the frame it arrived in, a view drawn again many times
 * before any press, a view and a section of it brought by one press, a save answered after an await
 * that turns on the control it asks focus for, the same with the control in a sibling and with the
 * save pressed inside a shadow root, a view whose key a press inside a shadow root changes, a panel
 * inside a shadow root that asks late for focus on its opener by its id, a Done inside one that
 * asks late for focus on a heading of the page's by its id, a Find inside one that asks late for
 * focus on the widget's own heading by a function given the root, beside a page heading that shares
 * its id, a panel that asks for focus on its
 * opener once it is gone, rows that each ask for focus on the next as their own press removes them,
 * a screen that asks for focus late, once it is gone and the visitor is on the next, the same
 * naming that field as where focus was, a view that asks for focus on its first field from that
 * field's ref as a press draws it, rows removed after an await, from a timer and in a transition,
 * requests asked in a transition held back by a part that never loads, whose owner an urgent update
 * then unmounts or an `Activity` hides, a request asked as an `Activity` hides its owner in the
 * same press, one asked while it hides it, one made in a commit whose owner the next commit takes
 * away, a request and a view's arrival asked with focus on a control in a frame, and a row far
 * below its list's heading that asks as it goes for focus there without scrolling the page. Then
 * views that load: an answer that comes a second after a press beside a filter, one whose button
 * the answer removes, a file field that stays, one the view it brings removes, a drop zone, a
 * select and radios that each draw a view as they change, searches that draw a loading view and
 * then results in its place, results drawn anew in its place, or an error, a panel whose section
 * loads after it, a loading view that stays beside the results, and a place kept in the address
 * whose heading takes focus as Back and Forward change it, with a view only the address shows and
 * one that loads after each Back or Forward, a loading view the answer removes with nothing in its
 * place, a router kept in the address's fragment, by a link and by a button that sets it, a view
 * the address draws above a heading whose key it changes, a row whose Delete removes it beside a
 * notice a poll draws later, a send whose button a status line replaces at once, a file field in a
 * frame, left with focus on the frame's body, that the view a file brings removes, an overlay frame
 * whose Continue draws a loading view in its stead, a file field and a drop zone that are off, a
 * heading keyed on a fragment a page script sets, a button slow to set the fragment, a place a
 * router draws in a transition after Back, a place whose data loads before it is drawn, a form sent
 * from its text field and a button pressed on its icon, each replaced by the view it brings, and an
 * editable area that takes a dropped picture.
 */

/** A save's answer, in a task of its own as a store's is, so React draws what it sets later. */
const answered = () =>
    new Promise((resolve) => {
        setTimeout(resolve);
    });

const Players = () => {
    const [players, setPlayers] = useState(['Ann', 'Ben']);
    const focusNext = useFocusAfterDraw();
    page.focusTwice = () => {
        focusNext('players');
        focusNext('next');
    };
    return (
        <section>
            <h2 id="players" tabIndex={-1}>
                Players
            </h2>
            {players.map((name, at) => (
                <button
                    key={name}
                    id={`remove-${name}`}
                    type="button"
                    onClick={() => {
                        const next = players[at + 1] ?? players[at - 1];
                        setPlayers(players.filter((one) => one !== name));
                        focusNext(next ? `remove-${next}` : null, { fallbacks: ['players'] });
                    }}
                >
                    Remove {name}
                </button>
            ))}
        </section>
    );
};

// A section of the round, drawn afresh for each, which asks to take focus as it arrives too.
const RoundScores = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('round-scores');
    return (
        <h3 id="round-scores" ref={heading}>
            Scores this round
        </h3>
    );
};

const Round = () => {
    const [round, setRound] = useState(1);
    const heading = useArrivalFocus<HTMLHeadingElement>(round);
    return (
        <section>
            <h2 id="round" ref={heading}>
                Round {round}
            </h2>
            <RoundScores key={round} />
            <button id="next" type="button" onClick={() => setRound(round + 1)}>
                Next round
            </button>
        </section>
    );
};

// A round's button that takes focus as its key changes, as a scores screen's "Change round" does.
const Change = () => {
    const [round, setRound] = useState(1);
    const button = useArrivalFocus<HTMLButtonElement>(round);
    return (
        <section>
            <button id="change" type="button" ref={button} onClick={() => setRound(round + 1)}>
                Change round {round}
            </button>
            <button id="after-change" type="button">
                After
            </button>
            <button id="bump" type="button" onClick={() => setRound(round + 1)}>
                Next round
            </button>
        </section>
    );
};

// A title written as a link with no address, which cannot take focus until the ref gives it a way.
const LinkTitle = () => {
    const title = useArrivalFocus<HTMLAnchorElement>('link-title');
    return (
        <a id="link-title" ref={title}>
            Round notes
        </a>
    );
};

const Scores = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('scores');
    return (
        <h2 id="scores" ref={heading}>
            Scores
        </h2>
    );
};

const Search = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('search');
    return (
        <section>
            <h2 id="search" ref={heading}>
                Search
            </h2>
            <input id="query" aria-label="Search" autoFocus />
        </section>
    );
};

const Tabs = () => {
    const [view, setView] = useState('none');
    return (
        <section>
            <button id="show-scores" type="button" onClick={() => setView('scores')}>
                Scores
            </button>
            <button id="show-search" type="button" onClick={() => setView('search')}>
                Search
            </button>
            {view === 'scores' ? <Scores /> : null}
            {view === 'search' ? <Search /> : null}
        </section>
    );
};

const Mode = ({ name }: { readonly name: string }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(name);
    return (
        <h2 id={`view-${name}`} ref={heading}>
            {name}
        </h2>
    );
};

const MODES = ['number', 'cards'];

const Modes = () => {
    const [mode, setMode] = useState('number');
    const row = useRoving<HTMLDivElement>({
        onMove: (cell) => {
            setMode(cell.id.replace('mode-', ''));
        },
    });
    return (
        <section>
            <div className="dk-tabs" role="tablist" aria-label="Enter" ref={row}>
                {MODES.map((one) => (
                    <button
                        key={one}
                        id={`mode-${one}`}
                        type="button"
                        role="tab"
                        className="dk-tab"
                        aria-selected={mode === one}
                        onClick={() => {
                            setMode(one);
                        }}
                    >
                        {one}
                    </button>
                ))}
            </div>
            <Mode key={mode} name={mode} />
        </section>
    );
};

const LateView = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('late');
    return (
        <h2 id="late" ref={heading}>
            Late
        </h2>
    );
};

const Late = () => {
    const [shown, setShown] = useState(false);
    useEffect(() => {
        page.showLate = () => {
            setShown(true);
        };
    }, []);
    return (
        <section>
            <input id="late-query" aria-label="Find a game" />
            <button id="off" type="button" aria-disabled="true">
                Deal
            </button>
            {shown ? <LateView /> : null}
        </section>
    );
};

const Part = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('part');
    return (
        <h3 id="part" ref={heading}>
            Scores so far
        </h3>
    );
};

// A view and a section of it, each taking focus on arrival, brought by one press.
const Game = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('game');
    return (
        <section>
            <h2 id="game" ref={heading}>
                Game
            </h2>
            <Part />
        </section>
    );
};

const Start = () => {
    const [started, setStarted] = useState(false);
    return (
        <section>
            <button id="start" type="button" onClick={() => setStarted(true)}>
                Start
            </button>
            {started ? <Game /> : null}
        </section>
    );
};

const BriefView = () => {
    const heading = useArrivalFocus<HTMLHeadingElement>('brief');
    return (
        <h2 id="brief" ref={heading}>
            Brief
        </h2>
    );
};

// A view that leaves in the frame it arrived in, as one a layout effect sends away from does.
const Brief = () => {
    const [shown, setShown] = useState(false);
    useLayoutEffect(() => {
        if (shown) setShown(false);
    }, [shown]);
    return (
        <section>
            <button id="show-brief" type="button" onClick={() => setShown(true)}>
                Brief
            </button>
            {shown ? <BriefView /> : null}
        </section>
    );
};

const Again = () => {
    const [count, setCount] = useState(0);
    const heading = useArrivalFocus<HTMLHeadingElement>('again');
    page.drawAgain = () => {
        for (let draw = 0; draw < 20; draw += 1)
            flushSync(() => {
                setCount((now) => now + 1);
            });
    };
    return (
        <h2 id="again" ref={heading} data-count={count}>
            Again
        </h2>
    );
};

// A save answered after an await, whose answer turns on the control focus goes to next.
const Saving = () => {
    const [saved, setSaved] = useState(false);
    const focusNext = useFocusAfterDraw();
    const save = async () => {
        await answered();
        setSaved(true);
        focusNext('saved-next');
    };
    return (
        <section>
            <button
                id="save"
                type="button"
                onClick={() => {
                    void save();
                }}
            >
                Save
            </button>
            <button id="saved-next" type="button" aria-disabled={saved ? undefined : 'true'}>
                Next
            </button>
        </section>
    );
};

// The control a save turns on drawn by a sibling, so only the sibling draws the save's change.
let turnOnSibling: (() => void) | null = null;

const SiblingNext = () => {
    const [on, setOn] = useState(false);
    useEffect(() => {
        turnOnSibling = () => {
            setOn(true);
        };
        return () => {
            turnOnSibling = null;
        };
    }, []);
    return (
        <button id="sibling-next" type="button" aria-disabled={on ? undefined : 'true'}>
            Next in the sibling
        </button>
    );
};

const SiblingSave = () => {
    const focusNext = useFocusAfterDraw();
    const save = async () => {
        await answered();
        turnOnSibling?.();
        focusNext('sibling-next');
    };
    return (
        <button
            id="sibling-save"
            type="button"
            onClick={() => {
                void save();
            }}
        >
            Save for the sibling
        </button>
    );
};

// A save pressed inside a shadow root, as a widget's own button is, whose answer turns on a control
// of the page around it.
const ShadowSave = () => {
    const [saved, setSaved] = useState(false);
    const focusNext = useFocusAfterDraw();
    const host = useCallback(
        (element: HTMLDivElement | null) => {
            if (!element || element.shadowRoot) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.id = 'shadow-save';
            button.textContent = 'Save in the widget';
            button.addEventListener('click', () => {
                void (async () => {
                    await answered();
                    setSaved(true);
                    focusNext(() => document.getElementById('shadow-next'));
                })();
            });
            element.attachShadow({ mode: 'open' }).append(button);
        },
        [focusNext]
    );
    return (
        <section>
            <div ref={host} />
            <button id="shadow-next" type="button" aria-disabled={saved ? undefined : 'true'}>
                Next after the widget
            </button>
        </section>
    );
};

// A view whose key changes on a press of a button inside a shadow root, as a widget's own button
// is, where the document names only the widget's host as what has focus.
const ShadowRound = () => {
    const [round, setRound] = useState(1);
    const heading = useArrivalFocus<HTMLHeadingElement>(round);
    const host = useCallback((element: HTMLDivElement | null) => {
        if (!element || element.shadowRoot) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.id = 'shadow-bump';
        button.textContent = 'Next round in the widget';
        button.addEventListener('click', () => {
            setRound((now) => now + 1);
        });
        element.attachShadow({ mode: 'open' }).append(button);
    }, []);
    return (
        <section>
            <div ref={host} />
            <h2 id="shadow-round" ref={heading}>
                Widget round {round}
            </h2>
        </section>
    );
};

// A panel drawn inside a shadow root, closed by its own press, which asks for focus on its opener
// by the opener's id once the test answers, after it is gone, naming a place in the same root as
// where focus was, since focus fell to the page's body as the panel went.
const ShadowPanel = ({ onClose }: { readonly onClose: () => void }) => {
    const focusBack = useFocusAfterDraw();
    const close = async (near: Element | null) => {
        onClose();
        await new Promise<void>((resolve) => {
            page.answerShadow = resolve;
        });
        focusBack('shadow-panel-open', { from: near });
    };
    return (
        <button
            id="shadow-panel-close"
            type="button"
            onClick={(event) => {
                void close(event.currentTarget.parentElement);
            }}
        >
            Close the panel in the widget
        </button>
    );
};

// A form drawn inside a shadow root, sent by its own Done, which goes as it is pressed and asks
// for focus by id on the results heading in the page's own markup once the test answers, after it
// is gone, naming a place in its root as where focus was.
const ShadowDone = ({ onDone }: { readonly onDone: () => void }) => {
    const focusResults = useFocusAfterDraw();
    const done = async (near: Element | null) => {
        onDone();
        await new Promise<void>((resolve) => {
            page.answerShadowDone = resolve;
        });
        focusResults('shadow-results', { from: near });
    };
    return (
        <button
            id="shadow-done"
            type="button"
            onClick={(event) => {
                void done(event.currentTarget.parentElement);
            }}
        >
            Done in the widget
        </button>
    );
};

// A Find drawn inside a shadow root, which goes as it is pressed and asks late for focus on the
// widget's own heading by a function that looks in the root it is handed, once the test answers.
const ShadowFind = ({ onDone }: { readonly onDone: () => void }) => {
    const focusHeading = useFocusAfterDraw();
    const find = async (near: Element | null) => {
        onDone();
        await new Promise<void>((resolve) => {
            page.answerShadowFind = resolve;
        });
        focusHeading((root) => root?.getElementById('shadow-found') ?? null, { from: near });
    };
    return (
        <button
            id="shadow-find"
            type="button"
            onClick={(event) => {
                void find(event.currentTarget.parentElement);
            }}
        >
            Find in the widget
        </button>
    );
};

const ShadowPanels = () => {
    const [root, setRoot] = useState<ShadowRoot | null>(null);
    const [open, setOpen] = useState(true);
    const [editing, setEditing] = useState(true);
    const [finding, setFinding] = useState(true);
    const host = useCallback((element: HTMLDivElement | null) => {
        if (element) setRoot(element.shadowRoot ?? element.attachShadow({ mode: 'open' }));
    }, []);
    return (
        <section>
            <div id="shadow-panels-host" ref={host} />
            {root
                ? createPortal(
                      <div>
                          <button
                              id="shadow-panel-open"
                              type="button"
                              onClick={() => setOpen(true)}
                          >
                              Open the panel in the widget
                          </button>
                          {open ? <ShadowPanel onClose={() => setOpen(false)} /> : null}
                          {editing ? <ShadowDone onDone={() => setEditing(false)} /> : null}
                          <h2 id="shadow-found" tabIndex={-1}>
                              Found in the widget
                          </h2>
                          {finding ? <ShadowFind onDone={() => setFinding(false)} /> : null}
                      </div>,
                      root
                  )
                : null}
            <h2 id="shadow-results" tabIndex={-1}>
                Results
            </h2>
            <h2 id="shadow-found" tabIndex={-1}>
                Found on the page
            </h2>
        </section>
    );
};

// A panel closed by its own press, which asks for focus on its opener after an await, once it is
// gone.
const Panel = ({
    onClose,
    id = 'panel-close',
    to = 'panel-open',
}: {
    readonly onClose: () => void;
    readonly id?: string;
    readonly to?: string;
}) => {
    const focusBack = useFocusAfterDraw();
    const close = async () => {
        onClose();
        await answered();
        focusBack(() => document.getElementById(to));
    };
    return (
        <button
            id={id}
            type="button"
            onClick={() => {
                void close();
            }}
        >
            Close the panel
        </button>
    );
};

const Panels = () => {
    const [open, setOpen] = useState(true);
    return (
        <section>
            <button id="panel-open" type="button" onClick={() => setOpen(true)}>
                Open the panel
            </button>
            {open ? <Panel onClose={() => setOpen(false)} /> : null}
        </section>
    );
};

// The same, asking for focus on a link inside an inline svg, an SVG element and not an HTML
// one.
const ChartPanels = () => {
    const [open, setOpen] = useState(true);
    return (
        <section>
            <svg width="160" height="40">
                <a href="#chart-panel" id="chart-open">
                    <text x="0" y="24">
                        Round 3 chart
                    </text>
                </a>
            </svg>
            {open ? (
                <Panel onClose={() => setOpen(false)} id="chart-close" to="chart-open" />
            ) : null}
        </section>
    );
};

/**
 * How a row's press removes it and asks for the next: at once, after an await, from a timer or in a
 * transition.
 */
type Removal = 'click' | 'await' | 'timer' | 'transition';

/** Runs a row's removal and its request the way the list says. */
const removing = (how: Removal, change: () => void) => {
    if (how === 'click') change();
    else if (how === 'await')
        void (async () => {
            await answered();
            change();
        })();
    else if (how === 'timer') setTimeout(change);
    else startTransition(change);
};

// A row of its own, which asks for focus on the next as its press removes it, so it asks before
// the render that unmounts it is drawn.
const Row = ({
    id,
    next,
    how,
    onRemove,
}: {
    readonly id: string;
    readonly next: string | undefined;
    readonly how: Removal;
    readonly onRemove: () => void;
}) => {
    const focusNext = useFocusAfterDraw();
    return (
        <button
            id={id}
            type="button"
            onClick={() => {
                removing(how, () => {
                    onRemove();
                    focusNext(next ?? null, { fallbacks: [`rows-${how}`] });
                });
            }}
        >
            Remove {id}
        </button>
    );
};

const Rows = ({ how }: { readonly how: Removal }) => {
    const [rows, setRows] = useState(['Ann', 'Ben', 'Cy']);
    const idOf = (name: string) => (how === 'click' ? `row-${name}` : `row-${how}-${name}`);
    return (
        <section>
            <h2 id={`rows-${how}`} tabIndex={-1}>
                Rows removed by {how}
            </h2>
            {rows.map((name, at) => {
                const next = rows[at + 1] ?? rows[at - 1];
                return (
                    <Row
                        key={name}
                        id={idOf(name)}
                        next={next ? idOf(next) : undefined}
                        how={how}
                        onRemove={() => {
                            setRows((now) => now.filter((one) => one !== name));
                        }}
                    />
                );
            })}
        </section>
    );
};

// A screen whose press takes it away and asks for focus on its opener only once the test answers,
// after the visitor has moved on to the field the next screen draws, naming that field as where
// focus was where `named` is given.
const Leaving = ({ named, onClose }: { readonly named: boolean; readonly onClose: () => void }) => {
    const focusBack = useFocusAfterDraw();
    const prefix = named ? 'named-' : '';
    const close = async () => {
        onClose();
        await new Promise<void>((resolve) => {
            if (named) page.answerNamed = resolve;
            else page.answerLeave = resolve;
        });
        focusBack(`${prefix}leave-open`, {
            from: named ? document.getElementById(`${prefix}next-screen`) : undefined,
        });
    };
    return (
        <button
            id={`${prefix}leave-close`}
            type="button"
            onClick={() => {
                void close();
            }}
        >
            Close and go on
        </button>
    );
};

const Leave = ({ named }: { readonly named: boolean }) => {
    const [open, setOpen] = useState(true);
    const prefix = named ? 'named-' : '';
    return (
        <section>
            <button id={`${prefix}leave-open`} type="button" onClick={() => setOpen(true)}>
                Open the screen
            </button>
            {open ? (
                <Leaving named={named} onClose={() => setOpen(false)} />
            ) : (
                <input id={`${prefix}next-screen`} aria-label="Next screen's field" />
            )}
        </section>
    );
};

// A view a press draws, which asks for focus on its first field from the field's own ref, in the
// commit that first draws it.
const FirstField = () => {
    const focusNext = useFocusAfterDraw();
    const field = useCallback(
        (input: HTMLInputElement | null) => {
            if (input) focusNext(input);
        },
        [focusNext]
    );
    return <input id="first-field" ref={field} aria-label="Name" />;
};

const Opener = () => {
    const [open, setOpen] = useState(false);
    return (
        <section>
            <button id="open-view" type="button" onClick={() => setOpen(true)}>
                Open the view
            </button>
            {open ? <FirstField /> : null}
        </section>
    );
};

// A load that never ends, so a transition that waits on it never commits.
const never = new Promise<never>(() => undefined);
const Never = () => use(never);

// A part whose press asks for focus, inside a transition that a part never loading holds back
// where `held` is given, or at once and then hidden in the same press by `onPress`.
const Owner = ({
    id,
    target,
    held,
    onWait,
    onPress,
}: {
    readonly id: string;
    readonly target: string;
    readonly held: boolean;
    readonly onWait: () => void;
    readonly onPress?: () => void;
}) => {
    const focusNext = useFocusAfterDraw();
    // The hidden owner's request, which the test asks while the Activity hides it.
    if (id === 'hidden-ask')
        page.askHidden = () => {
            focusNext('hidden-target');
        };
    return (
        <button
            id={id}
            type="button"
            onClick={() => {
                if (held)
                    startTransition(() => {
                        onWait();
                        focusNext(target, { fallbacks: ['owner-fallback'] });
                    });
                else {
                    focusNext(target, { fallbacks: ['owner-fallback'] });
                    onPress?.();
                }
            }}
        >
            Ask from {id}
        </button>
    );
};

const Owners = () => {
    const [waiting, setWaiting] = useState(false);
    const [owned, setOwned] = useState(true);
    const [shown, setShown] = useState(true);
    page.dropOwner = () => {
        setOwned(false);
    };
    page.hideOwner = () => {
        setShown(false);
    };
    page.showOwner = () => {
        setShown(true);
    };
    const wait = () => {
        setWaiting(true);
    };
    return (
        <section>
            <button id="owner-target" type="button">
                Target of the request
            </button>
            <button id="owner-fallback" type="button">
                Fallback of the request
            </button>
            <input id="owner-field" aria-label="Where the visitor went" />
            <Suspense fallback={<p>Loading</p>}>
                {waiting ? (
                    <>
                        <Never />
                        <button id="drawn-target" type="button">
                            Drawn by the transition
                        </button>
                    </>
                ) : null}
            </Suspense>
            {owned ? (
                <>
                    <Owner id="owner-ask" target="owner-target" held onWait={wait} />
                    <Owner id="drawn-ask" target="drawn-target" held onWait={wait} />
                </>
            ) : null}
            <Activity mode={shown ? 'visible' : 'hidden'}>
                <section id="hidden-owner">
                    <button id="hidden-target" type="button">
                        Target inside the hidden part
                    </button>
                    <Owner id="hidden-ask" target="owner-target" held onWait={wait} />
                    <Owner
                        id="hide-ask"
                        target="owner-target"
                        held={false}
                        onWait={wait}
                        onPress={() => {
                            setShown(false);
                        }}
                    />
                </section>
            </Activity>
        </section>
    );
};

// A part whose request is made in the commit its press brings, and which a layout effect of the
// part above takes away in the next commit, before the request's frame.
const Brisk = ({ onAsked }: { readonly onAsked: () => void }) => {
    const focusNext = useFocusAfterDraw();
    return (
        <button
            id="brisk-ask"
            type="button"
            onClick={() => {
                focusNext('brisk-target');
                onAsked();
            }}
        >
            Ask and go
        </button>
    );
};

const Brisks = () => {
    const [asked, setAsked] = useState(false);
    const [shown, setShown] = useState(true);
    useLayoutEffect(() => {
        if (asked) setShown(false);
    }, [asked]);
    return (
        <section>
            <button id="brisk-target" type="button">
                Target of the brisk request
            </button>
            {shown ? <Brisk onAsked={() => setAsked(true)} /> : null}
        </section>
    );
};

// A request and a round's heading asked for with focus on a control in a frame of the page's own
// origin, as the test asks them, before the visitor moves on to the frame's other control. A piece
// is attached on the frame's first control, so a press there is heard.
const FrameAsks = () => {
    const focusNext = useFocusAfterDraw();
    const [round, setRound] = useState(1);
    const heading = useArrivalFocus<HTMLHeadingElement>(round);
    useEffect(() => {
        page.askFromFrame = () => {
            focusNext('frame-target');
        };
        page.nextFrameRound = () => {
            setRound((now) => now + 1);
        };
    }, [focusNext]);
    return (
        <section>
            <iframe
                title="Moves"
                onLoad={(event) => {
                    const first = event.currentTarget.contentDocument?.querySelector('#frame-a');
                    if (first) attachBusy(first as HTMLElement);
                    event.currentTarget.dataset['held'] = '';
                }}
                srcDoc='<button type="button" id="frame-a">A</button><button type="button" id="frame-b">B</button>'
            />
            <button id="frame-target" type="button">
                Target outside the frame
            </button>
            <h2 id="frame-round" ref={heading}>
                Frame round {round}
            </h2>
        </section>
    );
};

// A list whose heading sits far above its one row, which asks as its press removes it for focus on
// the next row, or else on the heading, without scrolling the page.
const FarRows = () => {
    const [rows, setRows] = useState(['Dee']);
    const focusNext = useFocusAfterDraw();
    return (
        <section>
            <h2 id="far-rows" tabIndex={-1}>
                Far rows
            </h2>
            <div style={{ blockSize: '200vh' }} />
            {rows.map((name, at) => (
                <button
                    key={name}
                    id={`far-${name}`}
                    type="button"
                    onClick={() => {
                        const next = rows[at + 1] ?? rows[at - 1];
                        setRows(rows.filter((one) => one !== name));
                        focusNext(next ? `far-${next}` : null, {
                            fallbacks: ['far-rows'],
                            preventScroll: true,
                        });
                    }}
                >
                    Remove {name}
                </button>
            ))}
            <div style={{ blockSize: '200vh' }} />
        </section>
    );
};

/**
 * Marks the key a view asked for on the element it gives, in an effect run after the arrival
 * hook's, so a test whose clock is still knows the view has asked before it runs the arrival's
 * frame.
 */
const useAsked = <Marked extends HTMLElement>(key: ArrivalKey) => {
    const marked = useRef<Marked>(null);
    useEffect(() => {
        marked.current?.setAttribute('data-asked', String(key));
    }, [key]);
    return marked;
};

/** A later answer, a second away unless the page sets another wait. */
const later = (answer: () => void) => {
    setTimeout(answer, page.searchDelay ?? 1000);
};

// An answer that comes a second after its button's press, beside a filter the visitor may tick
// meanwhile and a button whose press brings nothing, and that the page may change itself.
const Loads = () => {
    const [answer, setAnswer] = useState(0);
    const heading = useArrivalFocus<HTMLHeadingElement>(answer);
    const asked = useAsked<HTMLElement>(answer);
    const next = () => {
        setAnswer((now) => now + 1);
    };
    useEffect(() => {
        page.answerNow = next;
        page.answerLater = () => {
            later(next);
        };
    }, []);
    return (
        <section ref={asked} id="loads">
            <h2 id="answer" ref={heading}>
                Answer {answer}
            </h2>
            <button id="load" type="button" onClick={() => later(next)}>
                Load
            </button>
            <input id="filter" type="checkbox" aria-label="In stock only" />
            <button id="hold" type="button">
                Hold
            </button>
        </section>
    );
};

// An answer whose button the answer removes.
const GoneLoads = () => {
    const [answer, setAnswer] = useState(0);
    const heading = useArrivalFocus<HTMLHeadingElement>(answer);
    const asked = useAsked<HTMLElement>(answer);
    return (
        <section ref={asked} id="gone-loads">
            <h2 id="gone-answer" ref={heading}>
                Answer {answer}
            </h2>
            {answer ? null : (
                <button id="load-gone" type="button" onClick={() => later(() => setAnswer(1))}>
                    Load
                </button>
            )}
        </section>
    );
};

// A view drawn by a choice, a file or a load, whose heading takes focus on arrival.
const Chosen = ({ id }: { readonly id: string }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(id);
    const asked = useAsked<HTMLElement>(id);
    return (
        <section ref={asked} id={`${id}-view`}>
            <h2 id={id} ref={heading}>
                Chosen
            </h2>
        </section>
    );
};

// A file field that stays as the file chosen draws a view, one the view a file brings removes,
// six seconds after the choice, and a drop zone whose files draw a view.
const Files = () => {
    const [stayed, setStayed] = useState(false);
    const [gone, setGone] = useState(false);
    const [dropped, setDropped] = useState(false);
    return (
        <section>
            <input id="file-stay" type="file" aria-label="Photo" onChange={() => setStayed(true)} />
            {stayed ? <Chosen id="file-stayed" /> : null}
            {gone ? (
                <Chosen id="file-gone" />
            ) : (
                <input
                    id="file-leave"
                    type="file"
                    aria-label="List"
                    onChange={() => setTimeout(() => setGone(true), 6000)}
                />
            )}
            <div
                id="drop"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                    event.preventDefault();
                    setDropped(true);
                }}
            >
                Drop a list here
            </div>
            {dropped ? <Chosen id="dropped" /> : null}
        </section>
    );
};

// A select and a set of radios that each draw a view as they change, after a press that brings
// nothing.
const Choices = () => {
    const [fruit, setFruit] = useState('apples');
    const [size, setSize] = useState('small');
    return (
        <section>
            <button id="choose-first" type="button">
                Choose
            </button>
            <select
                id="fruit"
                aria-label="Fruit"
                onChange={(event) => setFruit(event.target.value)}
            >
                <option value="apples">Apples</option>
                <option value="bananas">Bananas</option>
            </select>
            {fruit === 'bananas' ? <Chosen id="fruit-chosen" /> : null}
            <fieldset>
                <legend>Size</legend>
                {['small', 'large'].map((one) => (
                    <label key={one}>
                        <input
                            id={`size-${one}`}
                            type="radio"
                            name="size"
                            value={one}
                            checked={size === one}
                            onChange={() => setSize(one)}
                        />
                        {one}
                    </label>
                ))}
            </fieldset>
            {size === 'large' ? <Chosen id="size-chosen" /> : null}
        </section>
    );
};

type Phase = 'idle' | 'loading' | 'done';

/** A search's phase and what starts it, which draws a loading view until the answer comes. */
const useSearch = (): [Phase, () => void] => {
    const [phase, setPhase] = useState<Phase>('idle');
    return [
        phase,
        () => {
            setPhase('loading');
            later(() => setPhase('done'));
        },
    ];
};

// A loading view, whose heading takes focus as the press that starts a search draws it.
const Loading = ({ id }: { readonly id: string }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(id);
    return (
        <h2 id={id} ref={heading}>
            Loading
        </h2>
    );
};

// A search whose results, drawn before, are hidden while it loads and drawn again in the loading
// view's place with a new key.
const SearchResults = () => {
    const [phase, start] = useSearch();
    const heading = useArrivalFocus<HTMLHeadingElement>(phase === 'done');
    const asked = useAsked<HTMLElement>(phase === 'done');
    return (
        <section ref={asked} id="search-results">
            <button id="search" type="button" onClick={start}>
                Search
            </button>
            <input id="search-filter" type="checkbox" aria-label="In stock only" />
            {phase === 'loading' ? <Loading id="loading" /> : null}
            <h2 id="results" ref={heading} hidden={phase === 'loading'}>
                Results {phase}
            </h2>
        </section>
    );
};

// A search whose results are drawn for the first time in the loading view's place.
const SearchFresh = () => {
    const [phase, start] = useSearch();
    return (
        <section>
            <button id="search-fresh" type="button" onClick={start}>
                Search
            </button>
            {phase === 'loading' ? <Loading id="loading-fresh" /> : null}
            {phase === 'done' ? <Chosen id="results-fresh" /> : null}
        </section>
    );
};

// A search whose answer is an error, drawn with no heading in the loading view's place.
const SearchError = () => {
    const [phase, start] = useSearch();
    return (
        <section>
            <button id="search-error" type="button" onClick={start}>
                Search
            </button>
            {phase === 'loading' ? <Loading id="loading-error" /> : null}
            {phase === 'done' ? <p id="search-failed">No answer came.</p> : null}
        </section>
    );
};

// A search whose loading view stays as the results come beside it.
const SearchBeside = () => {
    const [loading, setLoading] = useState(false);
    const [answer, setAnswer] = useState(0);
    const heading = useArrivalFocus<HTMLHeadingElement>(answer);
    const asked = useAsked<HTMLElement>(answer);
    return (
        <section ref={asked} id="search-beside">
            <button
                id="search-stays"
                type="button"
                onClick={() => {
                    setLoading(true);
                    later(() => setAnswer(1));
                }}
            >
                Search
            </button>
            {loading ? <Loading id="loading-stays" /> : null}
            <h2 id="results-beside" ref={heading}>
                Results {answer}
            </h2>
        </section>
    );
};

// A section of a panel whose stock loads a second after the panel is drawn.
const Stock = ({ count }: { readonly count: number }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(count);
    const asked = useAsked<HTMLElement>(count);
    return (
        <section ref={asked} id="stock">
            <h3 id="stock-heading" ref={heading}>
                In stock {count}
            </h3>
        </section>
    );
};

const StockPanel = ({ count }: { readonly count: number }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>('stock-panel');
    return (
        <section>
            <h2 id="stock-panel" ref={heading}>
                Product
            </h2>
            <Stock count={count} />
        </section>
    );
};

const Product = () => {
    const [open, setOpen] = useState(false);
    const [count, setCount] = useState(0);
    return (
        <section>
            <button
                id="open-product"
                type="button"
                onClick={() => {
                    setOpen(true);
                    later(() => setCount(3));
                }}
            >
                Product
            </button>
            {open ? <StockPanel count={count} /> : null}
        </section>
    );
};

/** The page's place, kept in its address, as a router reads it and tells each view of a change. */
const places = new Set<() => void>();
const hearPlace = (heard: () => void) => {
    places.add(heard);
    window.addEventListener('popstate', heard);
    return () => {
        places.delete(heard);
        window.removeEventListener('popstate', heard);
    };
};
const placeParam = (name: string) => new URLSearchParams(window.location.search).get(name);
/** Pushes a new entry with the change given to the address, as a router going on to a place. */
const go = (change: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(window.location.search);
    change(params);
    window.history.pushState(null, '', `?${params.toString()}`);
    for (const heard of places) heard();
};

// A place whose heading takes focus as a press, Back or Forward changes it, a view only the
// address shows, Back controls of its own that go back as they are pressed or a while after, and
// a view whose key changes a second after each Back or Forward, or as long as the page sets, as
// one that fetches for the place does.
const Place = () => {
    const place = useSyncExternalStore(hearPlace, () => placeParam('place') ?? '1');
    const shown = useSyncExternalStore(hearPlace, () => placeParam('shown'));
    const heading = useArrivalFocus<HTMLHeadingElement>(place);
    const asked = useAsked<HTMLElement>(place);
    return (
        <section ref={asked} id="place-view">
            <h2 id="place" ref={heading}>
                Place {place}
            </h2>
            <button
                id="next-place"
                type="button"
                onClick={() => go((params) => params.set('place', String(Number(place) + 1)))}
            >
                Next place
            </button>
            <button id="after-place" type="button">
                After
            </button>
            <button
                id="show-place"
                type="button"
                onClick={() => go((params) => params.set('shown', '1'))}
            >
                Show
            </button>
            <button
                id="hide-place"
                type="button"
                onClick={() => go((params) => params.delete('shown'))}
            >
                Hide
            </button>
            <button id="back-place" type="button" onClick={() => window.history.back()}>
                Back
            </button>
            <button
                id="late-back-place"
                type="button"
                onClick={() => window.setTimeout(() => window.history.back(), 300)}
            >
                Back later
            </button>
            <button
                id="navigation-back-place"
                type="button"
                onClick={() => void window.navigation.back()}
            >
                Back by the Navigation API
            </button>
            <button
                id="quiet-place"
                type="button"
                onClick={() => go((params) => params.set('quiet', '1'))}
            >
                Quiet
            </button>
            {shown ? <Chosen id="shown" /> : null}
            <Fetched />
        </section>
    );
};

const Fetched = () => {
    const [count, setCount] = useState(0);
    const heading = useArrivalFocus<HTMLHeadingElement>(count);
    const asked = useAsked<HTMLElement>(count);
    useEffect(() => {
        // Not for a data router's place, which loads its own.
        const fetched = () => {
            if (placeParam('dplace') === null) later(() => setCount((now) => now + 1));
        };
        window.addEventListener('popstate', fetched);
        return () => {
            window.removeEventListener('popstate', fetched);
        };
    }, []);
    return (
        <section ref={asked} id="fetched-view">
            <h3 id="fetched" ref={heading}>
                Fetched {count}
            </h3>
        </section>
    );
};

// A search whose answer removes the loading view and draws nothing in its place, beside a view the
// page draws later.
const SearchGone = () => {
    const [phase, start] = useSearch();
    const [late, setLate] = useState(false);
    useEffect(() => {
        page.showAfterGone = () => {
            setLate(true);
        };
    }, []);
    return (
        <section>
            <button id="search-gone" type="button" onClick={start}>
                Search
            </button>
            {phase === 'loading' ? <Loading id="loading-gone" /> : null}
            {late ? <Chosen id="after-gone" /> : null}
        </section>
    );
};

/** The route a router keeps in the address's fragment, told of each change by `hashchange`. */
const hearHash = (heard: () => void) => {
    window.addEventListener('hashchange', heard);
    return () => {
        window.removeEventListener('hashchange', heard);
    };
};

// A router kept in the address's fragment, whose routes each draw a view, gone to by a link and by
// a button that sets the fragment as it is pressed.
const HashRoutes = () => {
    const route = useSyncExternalStore(hearHash, () => window.location.hash);
    return (
        <section>
            <a id="hash-link" href="#/second">
                Second
            </a>
            <button
                id="hash-button"
                type="button"
                onClick={() => {
                    window.location.hash = '#/third';
                }}
            >
                Third
            </button>
            {route === '#/second' ? <Chosen id="hash-second" /> : null}
            {route === '#/third' ? <Chosen id="hash-third" /> : null}
        </section>
    );
};

// A heading keyed on a fragment a page script sets with no input, as a scroll spy does, beside a
// button whose answer draws a view a second later.
const SpyHash = () => {
    const hash = useSyncExternalStore(hearHash, () => window.location.hash);
    const key = hash.startsWith('#/spy') ? hash : '';
    const heading = useArrivalFocus<HTMLHeadingElement>(key);
    const asked = useAsked<HTMLElement>(key);
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        page.spyHash = () => {
            window.location.hash = '#/spy';
        };
        page.markHash = () => {
            window.location.hash = '#mark';
        };
    }, []);
    return (
        <section ref={asked} id="spy-view">
            <h2 id="spy" ref={heading}>
                Spy {key}
            </h2>
            <button id="spy-other" type="button">
                Other
            </button>
            <button id="spy-load" type="button" onClick={() => later(() => setLoaded(true))}>
                Load
            </button>
            {loaded ? <Chosen id="spy-loaded" /> : null}
        </section>
    );
};

// A button that takes a while before it sets the fragment, as a handler on a slow phone does.
const SlowHash = () => {
    const route = useSyncExternalStore(hearHash, () => window.location.hash);
    return (
        <section>
            <button
                id="slow-hash"
                type="button"
                onClick={() => {
                    const start = performance.now();
                    while (performance.now() - start < 80);
                    window.location.hash = '#/slow';
                }}
            >
                Slow
            </button>
            {route === '#/slow' ? <Chosen id="hash-slow" /> : null}
        </section>
    );
};

// A place a router draws in a transition that commits a while after Back, past the next frame.
const TransitionPlace = () => {
    const [place, setPlace] = useState(() => placeParam('tplace') ?? '1');
    useEffect(() => {
        const heard = () => {
            setTimeout(() => {
                startTransition(() => setPlace(placeParam('tplace') ?? '1'));
            }, 50);
        };
        window.addEventListener('popstate', heard);
        return () => {
            window.removeEventListener('popstate', heard);
        };
    }, []);
    const heading = useArrivalFocus<HTMLHeadingElement>(place);
    const asked = useAsked<HTMLElement>(place);
    return (
        <section ref={asked} id="tplace-view">
            <h2 id="tplace" ref={heading}>
                Place {place}
            </h2>
            <button
                id="next-tplace"
                type="button"
                onClick={() => {
                    const next = String(Number(place) + 1);
                    window.history.pushState(null, '', `?tplace=${next}`);
                    startTransition(() => setPlace(next));
                }}
            >
                Next
            </button>
        </section>
    );
};

// A place a data router draws only once its data loads, as long as the page sets after a link or
// Back goes to it, whose own link the next place's drawing removes.
const DataPlace = () => {
    const [place, setPlace] = useState(() => placeParam('dplace') ?? '1');
    useEffect(() => {
        const heard = () => {
            later(() => setPlace(placeParam('dplace') ?? '1'));
        };
        window.addEventListener('popstate', heard);
        return () => {
            window.removeEventListener('popstate', heard);
        };
    }, []);
    const heading = useArrivalFocus<HTMLHeadingElement>(place);
    const asked = useAsked<HTMLElement>(place);
    const next = String(Number(place) + 1);
    return (
        <section ref={asked} id="dplace-view">
            <h2 id="dplace" ref={heading}>
                Place {place}
            </h2>
            <a
                key={place}
                id="dplace-link"
                href={`?dplace=${next}`}
                onClick={(event) => {
                    event.preventDefault();
                    window.history.pushState(null, '', `?dplace=${next}`);
                    later(() => setPlace(next));
                }}
            >
                Place {next}
            </a>
        </section>
    );
};

// A heading whose key the address's pair changes, asked before the view below, which the page
// draws above it, where the address holds no pair.
const PairHeading = ({ pair }: { readonly pair: string }) => {
    const heading = useArrivalFocus<HTMLHeadingElement>(pair);
    const asked = useAsked<HTMLElement>(pair);
    return (
        <section ref={asked} id="pair-view">
            <h2 id="pair" ref={heading}>
                Pair {pair}
            </h2>
            <button
                id="next-pair"
                type="button"
                onClick={() => go((params) => params.set('pair', '1'))}
            >
                Next pair
            </button>
            <button id="after-pair" type="button">
                After
            </button>
        </section>
    );
};

const PairAbove = ({ pair, above }: { readonly pair: string; readonly above: Element | null }) =>
    above && pair === '0' ? createPortal(<Chosen id="pair-above" />, above) : null;

const Pair = () => {
    const pair = useSyncExternalStore(hearPlace, () => placeParam('pair') ?? '0');
    const [above, setAbove] = useState<Element | null>(null);
    return (
        <section>
            <div ref={setAbove} />
            <PairHeading pair={pair} />
            <PairAbove pair={pair} above={above} />
        </section>
    );
};

// A row whose Delete removes it at once and brings no view, beside a notice a poll draws later.
const Polled = () => {
    const [row, setRow] = useState(true);
    const [notice, setNotice] = useState(false);
    useEffect(() => {
        page.noticeLater = () => {
            setTimeout(() => setNotice(true), 1000);
        };
    }, []);
    return (
        <section>
            {row ? (
                <button id="delete-row" type="button" onClick={() => setRow(false)}>
                    Delete
                </button>
            ) : null}
            {notice ? <Chosen id="notice" /> : null}
        </section>
    );
};

// A send whose button a status line replaces at once, and whose view comes a second or six later.
const Sends = () => {
    const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
    return (
        <section>
            {state === 'idle' ? (
                <button
                    id="send"
                    type="button"
                    onClick={() => {
                        setState('sending');
                        later(() => setState('sent'));
                    }}
                >
                    Send
                </button>
            ) : null}
            {state === 'sending' ? <p>Sending</p> : null}
            {state === 'sent' ? <Chosen id="sent" /> : null}
        </section>
    );
};

// A file field in a frame holding a piece, which leaves focus on the frame's body once a file is
// chosen, and which the view the file brings six seconds later removes as it draws.
const FrameFile = () => {
    const [field, setField] = useState<HTMLInputElement | null>(null);
    const [gone, setGone] = useState(false);
    useLayoutEffect(() => {
        if (gone) field?.remove();
    }, [gone, field]);
    return (
        <section>
            <iframe
                title="Upload"
                onLoad={(event) => {
                    const inner = event.currentTarget.contentDocument;
                    const list = inner?.querySelector<HTMLInputElement>('#frame-list');
                    const help = inner?.querySelector<HTMLElement>('#frame-help');
                    if (!list || !help) return;
                    attachBusy(help);
                    list.addEventListener('change', () => {
                        list.blur();
                        setTimeout(() => setGone(true), 6000);
                    });
                    setField(list);
                    event.currentTarget.dataset['held'] = '';
                }}
                srcDoc='<input type="file" id="frame-list" aria-label="List"><button type="button" id="frame-help">Help</button>'
            />
            {gone ? <Chosen id="frame-file" /> : null}
        </section>
    );
};

// An overlay frame whose Continue holds a piece for as long as the frame is drawn, let go by its
// signal as the frame goes.
const OverlayFrame = ({ onContinue }: { readonly onContinue: () => void }) => {
    const [go, setGo] = useState<HTMLElement | null>(null);
    useEffect(() => {
        if (!go) return undefined;
        const off = new AbortController();
        attachBusy(go, { signal: off.signal });
        go.addEventListener('click', onContinue, { signal: off.signal });
        return () => {
            off.abort();
        };
    }, [go, onContinue]);
    return (
        <iframe
            title="Overlay"
            onLoad={(event) => {
                setGo(
                    event.currentTarget.contentDocument?.querySelector<HTMLElement>('#continue') ??
                        null
                );
                event.currentTarget.dataset['held'] = '';
            }}
            srcDoc='<button type="button" id="continue">Continue</button>'
        />
    );
};

// An overlay frame whose Continue removes it and draws a loading view in the same commit, and
// results in the loading view's place a second later.
const Overlay = () => {
    const [phase, start] = useSearch();
    return (
        <section>
            {phase === 'idle' ? <OverlayFrame onContinue={start} /> : null}
            {phase === 'loading' ? <Loading id="loading-overlay" /> : null}
            {phase === 'done' ? <Chosen id="results-overlay" /> : null}
        </section>
    );
};

// A file field and a drop zone that are off, each of which still draws a view.
const OffFiles = () => {
    const [chosen, setChosen] = useState(false);
    const [dropped, setDropped] = useState(false);
    return (
        <section>
            {chosen ? (
                <Chosen id="off-file" />
            ) : (
                <input
                    id="off-field"
                    type="file"
                    aria-label="List"
                    aria-disabled="true"
                    onChange={() => setChosen(true)}
                />
            )}
            {dropped ? (
                <Chosen id="off-dropped" />
            ) : (
                <div
                    id="off-drop"
                    aria-disabled="true"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDropped(true);
                    }}
                >
                    Drop <span id="off-drop-words">a list here</span>
                </div>
            )}
        </section>
    );
};

// A form sent by Enter from its one text field, and a button whose press is on an icon inside it,
// each of which the view it brings, as long after as the page sets, replaces.
const Sent = () => {
    const [sent, setSent] = useState(false);
    const [iconed, setIconed] = useState(false);
    return (
        <section>
            {sent ? (
                <Chosen id="form-sent" />
            ) : (
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        later(() => setSent(true));
                    }}
                >
                    <input id="sent-name" aria-label="Name" />
                </form>
            )}
            {iconed ? (
                <Chosen id="icon-sent" />
            ) : (
                <button id="icon-send" type="button" onClick={() => later(() => setIconed(true))}>
                    <svg width="24" height="24" aria-hidden="true">
                        <rect width="24" height="24" />
                    </svg>
                    Send
                </button>
            )}
        </section>
    );
};

// A form a file chosen in its field sends, beside which the summary it brings is drawn, as long
// after as the page sets.
const FileSent = () => {
    const [sent, setSent] = useState(false);
    return (
        <section>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    later(() => setSent(true));
                }}
            >
                <input
                    id="sent-file"
                    type="file"
                    aria-label="Photo"
                    onChange={(event) => event.currentTarget.form?.requestSubmit()}
                />
            </form>
            {sent ? <Chosen id="file-sent" /> : null}
        </section>
    );
};

// An editable area that takes a dropped picture, beside a view the drop draws.
const EditorDrop = () => {
    const [dropped, setDropped] = useState(false);
    return (
        <section>
            <div
                id="editor"
                contentEditable
                suppressContentEditableWarning
                aria-label="Note"
                onDrop={() => setDropped(true)}
            >
                A note
            </div>
            {dropped ? <Chosen id="editor-dropped" /> : null}
        </section>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <main>
            <Players />
            <Round />
            <Change />
            <LinkTitle />
            <Tabs />
            <Modes />
            <Late />
            <Brief />
            <Again />
            <Start />
            <Saving />
            <section>
                <SiblingSave />
                <SiblingNext />
            </section>
            <ShadowSave />
            <ShadowRound />
            <ShadowPanels />
            <Panels />
            <ChartPanels />
            <Rows how="click" />
            <Rows how="await" />
            <Rows how="timer" />
            <Rows how="transition" />
            <Leave named={false} />
            <Leave named />
            <Opener />
            <Owners />
            <Brisks />
            <FrameAsks />
            <FarRows />
            <Loads />
            <GoneLoads />
            <Files />
            <Choices />
            <SearchResults />
            <SearchFresh />
            <SearchError />
            <SearchBeside />
            <Product />
            <Place />
            <SearchGone />
            <HashRoutes />
            <Pair />
            <Polled />
            <Sends />
            <FrameFile />
            <Overlay />
            <OffFiles />
            <SpyHash />
            <SlowHash />
            <TransitionPlace />
            <DataPlace />
            <Sent />
            <FileSent />
            <EditorDrop />
        </main>
    );
