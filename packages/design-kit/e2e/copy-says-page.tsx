import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';

import { attachCopyButton, attachDialog, attachProgress } from '../src/controls.js';
import { CopyButton, Progress, StatusProvider, useStatus } from '../src/react.js';

/*
 * The page copy-says.spec.tsx draws with React: two copy buttons, a message of the page's own and a
 * progress bar on one provider's line, each speaking through a `useStatus` call of its own, and a
 * copy button inside a dialog on the line of the provider in it.
 */

const Command = ({ name }: { readonly name: string }) => {
    const block = useRef<HTMLPreElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const say = useStatus();
    useEffect(() => {
        const source = block.current;
        if (!source || !button.current) return undefined;
        return attachCopyButton(button.current, { source: () => source, say });
    }, [say]);
    return (
        <div>
            <pre className="dk-code" role="region" aria-label={name} tabIndex={0} ref={block}>
                <code>{name}</code>
            </pre>
            <CopyButton name={name} ref={button} />
        </div>
    );
};

/** A message of the page's own, said through a call of its own for the spec to make. */
const Message = () => {
    const say = useStatus();
    useEffect(() => {
        Object.assign(window, { say });
    }, [say]);
    return null;
};

const Import = () => {
    const say = useStatus();
    const holder = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const bar = holder.current?.querySelector('progress');
        return bar ? attachProgress(bar, { say, done: 'Imported 40 products.' }) : undefined;
    }, [say]);
    return (
        <div ref={holder}>
            <Progress id="import" label="Importing" value={0} max={40} words="0 of 40" />
        </div>
    );
};

const Share = () => {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        if (dialog.current) Object.assign(window, { openShare: attachDialog(dialog.current) });
    }, []);
    return (
        <dialog ref={dialog} id="share" className="dk-dialog" aria-labelledby="share-title">
            <h2 className="dk-dialog-title" id="share-title" tabIndex={-1}>
                Share
            </h2>
            <StatusProvider>
                <Command name="share link" />
            </StatusProvider>
        </dialog>
    );
};

const root = document.querySelector('#root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <main>
                <Command name="install command" />
                <Command name="build command" />
                <Message />
                <Import />
            </main>
            <Share />
        </StatusProvider>
    );
