/*
 * The values of a page's own that the plain JavaScript the documents show leans on, where declaring
 * one in the example would only add noise. A block sees a value only where its opening comment
 * names it in backticks, so none hides a declaration another block is missing.
 */

/** The element a widget is drawn in, and the text of the sheets it loads. */
export declare const host: HTMLElement;
export declare const tokens: string;
export declare const base: string;
export declare const components: string;

/** What a round's other players bid, and the tricks it holds. */
export declare const othersBid: number;
export declare const tricks: number;

/** Applies a picture's quality, from 1 to 4. */
export declare const applyQuality: (quality: number) => void;

/** Ends the game. */
export declare const endGame: () => void;

/** Asks the store for a product, and gives its answer. */
export declare const ask: () => Promise<{ readonly taken: boolean; readonly words: string }>;

/** Sends a key to the other computer, pressed or let go. */
export declare const sendKey: (key: {
    readonly down: boolean;
    readonly code: string;
    readonly key: string;
}) => void;

/** Sends the pointer to the other computer, at a place in its picture or with only its movement. */
export declare const sendPointer: (pointer: {
    readonly type: 'pointerdown' | 'pointermove' | 'pointerup' | 'wheel';
    readonly x: number | null;
    readonly y: number | null;
    readonly buttons: number;
    readonly dx: number;
    readonly dy: number;
    readonly mode: number;
}) => void;
