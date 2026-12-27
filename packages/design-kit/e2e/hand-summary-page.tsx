import { type FormEvent, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Button, InputField, StatusProvider, useFormRefusal } from '../src/react.js';

/*
 * The page error-summary.spec.tsx draws with a summary built by hand, as the reference of 0.9.23
 * wrote one, with a second field so the summary lists more than one failure. It keeps what a page
 * written for that release does.
 */

type Listed = { readonly key: string; readonly href: string; readonly words: string };

const PlayerForm = () => {
    const summary = useRef<HTMLDivElement>(null);
    const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
    const [listed, setListed] = useState<readonly Listed[]>([]);
    const [form] = useFormRefusal<HTMLFormElement>({
        errorWords: { valueMissing: 'Enter your name.' },
        summary: () => (listed.length > 0 ? summary.current : null),
        onInvalid: (failures, shown) => {
            setErrors(Object.fromEntries(failures.map(({ field, words }) => [field.id, words])));
            setListed(
                shown.map(({ field, control, words }) => ({
                    key: field.id,
                    href: `#${control.id || field.id}`,
                    words,
                }))
            );
        },
    });
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrors({});
        setListed([]);
    };
    return (
        <form ref={form} onSubmit={submit}>
            <div ref={summary} id="summary" tabIndex={-1} hidden={listed.length === 0}>
                <h2>There is a problem</h2>
                <ul>
                    {listed.map(({ key, href, words }) => (
                        <li key={key}>
                            <a href={href}>{words}</a>
                        </li>
                    ))}
                </ul>
            </div>
            <InputField id="player" label="Name" name="player" required error={errors['player']} />
            <InputField id="team" label="Team" name="team" required error={errors['team']} />
            <Button type="submit">Add the player</Button>
        </form>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <PlayerForm />
        </StatusProvider>
    );
