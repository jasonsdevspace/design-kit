import { type FormEvent, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import {
    Button,
    ChoiceField,
    ErrorSummary,
    InputField,
    StatusProvider,
    type SummaryError,
    useFormRefusal,
} from '../src/react.js';

/*
 * The page error-summary.spec.tsx draws with React: a form refused through `useFormRefusal`, with
 * an `ErrorSummary` first inside it that lists every failure the hook hands the page, and a check
 * of the page's own, two addresses that must differ, listed by each field's id with a name the page
 * gives.
 */

const Invite = () => {
    const summary = useRef<HTMLDivElement>(null);
    const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
    const [listed, setListed] = useState<readonly SummaryError[]>([]);
    const [sent, setSent] = useState(0);
    const [form, refuse] = useFormRefusal<HTMLFormElement>({
        summary: () => summary.current,
        onInvalid: (failures, shown) => {
            setErrors(Object.fromEntries(failures.map(({ field, words }) => [field.id, words])));
            setListed(shown);
        },
    });
    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const given = new FormData(event.currentTarget);
        if (given.get('from') === given.get('to')) {
            const words = 'Enter two different addresses.';
            setErrors({ from: words, to: words });
            setListed([
                { field: 'from', name: 'From', words },
                { field: 'to', name: 'To', words },
            ]);
            refuse();
            return;
        }
        setErrors({});
        setListed([]);
        setSent(sent + 1);
    };
    return (
        <form ref={form} onSubmit={submit}>
            <ErrorSummary ref={summary} id="problems" errors={listed} />
            <InputField id="from" name="from" label="From" required error={errors['from']} />
            <InputField id="to" name="to" label="To" required error={errors['to']} />
            <div className="room" />
            <ChoiceField
                id="game"
                name="game"
                label="Game"
                choices={[
                    { value: 'chess', label: 'Chess', required: true },
                    { value: 'go', label: 'Go', required: true },
                ]}
                error={errors['game']}
            />
            <Button type="submit">Send</Button>
            <p id="sent">{sent}</p>
        </form>
    );
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <Invite />
        </StatusProvider>
    );
