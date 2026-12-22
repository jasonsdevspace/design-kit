import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { StatusProvider, useFormRefusal } from '../src/react.js';
import { FORMS, OneForm } from './form-view.js';

/*
 * The page form.spec.tsx draws with React to find a refused field in view: the forms of
 * form-view.tsx, each refused through `useFormRefusal`, which hands the page the failure it draws
 * as the field's error.
 */

const Refused = (props: (typeof FORMS)[number]) => {
    const [error, setError] = useState('');
    const [form] = useFormRefusal<HTMLFormElement>({
        invalid: (failures) => {
            setError(failures[0]?.words ?? '');
        },
    });
    return <OneForm {...props} form={form} error={error} />;
};

const root = document.getElementById('root');
if (root)
    createRoot(root).render(
        <StatusProvider>
            <div className="room" />
            {FORMS.map((one) => (
                <Refused key={one.id} {...one} />
            ))}
        </StatusProvider>
    );
