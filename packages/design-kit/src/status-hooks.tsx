'use client';

import {
    createContext,
    type ReactNode,
    useCallback,
    useContext,
    useLayoutEffect,
    useRef,
    useState,
} from 'react';

import { useLiveRef } from './hook-ref.js';
import { type Part, sayOn, type Spoken } from './line.js';
import { attachStatus, type Say, type SayOptions } from './status.js';

/*
 * The status line the hooks that speak say their words on: the provider that draws it, the
 * function that says on it, and what a hook that speaks hands its attach. A page that keeps only a
 * status line sends this module and the ref it attaches through, and none of the other hooks.
 */

/**
 * How a status provider says a message on its line for a part of the page under it, or, given null,
 * drops the part's words held for a line not yet drawn. It returns the line drawn, for a part to
 * take its words off, so only a hook that drops its words sends the code that does.
 */
type Speak = (part: Part, message: Spoken | null, options?: SayOptions) => HTMLElement | null;

/** What a status provider hands the parts of the page under it. */
export const Speaker = createContext<Speak | null>(null);

/** The props of a status provider. */
export type StatusProviderProps = {
    /** The part of the page that speaks on this line. */
    readonly children?: ReactNode;
};

/**
 * Draws a page's status line, out of sight and on the page from the first draw, and hands every
 * part of the page under it a function that says a message on it, through `useStatus`. The line
 * is the markup `StatusLine` draws, attached by `attachStatus` as it lands, before the effects of
 * the parts under it run, so their first effects are heard. Words said before the line is in the
 * page are held, the last firm and the last polite words of each part, and said in order once it
 * is, so polite words wait behind firm words as they would on the line, and words said once it has
 * gone are dropped. A
 * provider inside another, as inside a dialog, takes the calls of the parts under it on a line of
 * its own, so the provider sits inside the dialog element itself.
 */
export const StatusProvider = ({ children }: StatusProviderProps) => {
    const handle = useRef<Say | null>(null);
    const held = useRef<[part: Part, message: Spoken, options?: SayOptions | undefined][]>([]);
    const gone = useRef(false);
    const drawn = useRef<HTMLDivElement | null>(null);
    // The moments set to say held words, called off if the line goes before they come.
    const later = useRef<number[]>([]);
    const attachLine = useCallback((element: HTMLDivElement, signal: AbortSignal) => {
        gone.current = false;
        drawn.current = element;
        // React's second run in development aborts the line's signal and attaches it again in one
        // commit, so the attach joins the line's control before its takedown lands and returns the
        // same function, its words kept.
        handle.current = attachStatus(element, { signal });
        const [first, ...rest] = held.current;
        held.current = [];
        if (first) sayOn(element, ...first);
        // Each later message in a moment of its own, as each was said apart from the first, so
        // polite words wait behind firm words rather than giving way as to a result said with them.
        later.current = [
            ...later.current,
            ...rest.map((call) =>
                window.setTimeout(() => {
                    if (handle.current && drawn.current) sayOn(drawn.current, ...call);
                })
            ),
        ];
        return () => {
            drawn.current = null;
            handle.current = null;
            held.current = [];
            gone.current = true;
            // The moments set for held words say them on whichever line is attached as they come,
            // so they outlast the second run, which draws a line again in the same commit, and are
            // called off a microtask later where no line is drawn by then.
            queueMicrotask(() => {
                if (drawn.current) return;
                for (const timer of later.current) window.clearTimeout(timer);
                later.current = [];
            });
        };
    }, []);
    const [line] = useLiveRef(attachLine);
    // Said on the line the attach holds, as the part that speaks, while that attach is live, so a
    // part's words reach the line through no function of the page's.
    const speak = useCallback<Speak>((part, message, options) => {
        if (message === null) held.current = held.current.filter(([own]) => own !== part);
        else if (handle.current && drawn.current) sayOn(drawn.current, part, message, options);
        else if (!gone.current) {
            // The last firm and the last polite words of each part alone, in the order said, since
            // each takes the place of the part's own before it of its kind as it would on the line.
            const polite = Boolean(options?.polite);
            held.current = [
                ...held.current.filter(
                    ([own, , given]) => own !== part || Boolean(given?.polite) !== polite
                ),
                [part, message, options],
            ];
        }
        return drawn.current;
    }, []);
    return (
        <Speaker.Provider value={speak}>
            <div ref={line} className="dk-visually-hidden" role="log" aria-relevant="additions" />
            {children}
        </Speaker.Provider>
    );
};

/**
 * A function of the component's own, the same across renders, that says a message on the status
 * line of the nearest `StatusProvider` above as a part of the page, so its words replace only its
 * own earlier words. A part of a page with no provider above it throws, since its words would reach
 * no one.
 */
export const useStatus = (): Say => {
    const speak = useContext(Speaker);
    const [part] = useState<Part>({});
    if (!speak) throw new Error('useStatus needs a StatusProvider above it');
    return useCallback<Say>(
        (message, options) => {
            speak(part, message, options);
        },
        [speak, part]
    );
};

/**
 * The function a hook that speaks hands its attach, the same across renders, which says through the
 * page's `say` where it gives one, as that function's part, else on the status line of the nearest
 * `StatusProvider` as a part of the hook's own. Both are kept current in a layout effect, since a
 * form's refusal is made in one and speaks through the latest. A hook with neither throws, naming
 * itself, since its words would reach no one.
 */
export const useSpeaker = (name: string, say: Say | undefined): Say => {
    const speaker = useContext(Speaker);
    if (!speaker && !say)
        throw new Error(`${name} needs a StatusProvider above it, or a say of its own`);
    const [part] = useState<Part>({});
    const latest = useRef({ say, speaker });
    useLayoutEffect(() => {
        latest.current = { say, speaker };
    });
    return useCallback<Say>(
        (words, how) => {
            const { say: own, speaker: line } = latest.current;
            if (own) own(words, how);
            else line?.(part, words, how);
        },
        [part]
    );
};
