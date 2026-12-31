import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { CheckboxField, ChoiceField } from '../src/react.js';

/*
 * The page choice-off.spec.tsx draws with React: choices that are off, by the page's own guards
 * as the last release's reference wrote them and by `off`, controlled and uncontrolled, as
 * checkboxes and as radios, each with the reason in its gloss and counting its onChange calls on
 * the window, and a button that turns them all on. Where the head sets `offLast`, the off radio of
 * each group comes last.
 */

type Counted = Window & { changes: Record<string, number>; offLast?: boolean };
const counted = window as unknown as Counted;
counted.changes = {};
const count = (name: string) => {
    counted.changes[name] = (counted.changes[name] ?? 0) + 1;
};

const RADIOS = counted.offLast === true ? ['pin', 'nail', 'peg'] : ['pin', 'peg', 'nail'];
const WHY = 'None with Acme';

const Page = () => {
    const [off, setOff] = useState(true);
    const [guarded, setGuarded] = useState(false);
    const [guardedRadio, setGuardedRadio] = useState('pin');
    const [offBox, setOffBox] = useState(false);
    const [offRadio, setOffRadio] = useState('pin');
    const [offSetting, setOffSetting] = useState(false);
    const why = off ? WHY : undefined;
    return (
        <>
            <ChoiceField
                label="Boxes"
                name="boxes"
                type="checkbox"
                choices={[
                    {
                        value: 'guarded',
                        label: 'Guarded box',
                        hint: why,
                        checked: guarded,
                        'aria-disabled': off,
                        onClick: (event) => {
                            if (off) event.preventDefault();
                        },
                        onChange: (event) => {
                            count('guarded');
                            if (!off) setGuarded(event.currentTarget.checked);
                        },
                    },
                    {
                        value: 'offBox',
                        label: 'Off box',
                        hint: why,
                        checked: offBox,
                        off,
                        onChange: (event) => {
                            count('offBox');
                            setOffBox(event.currentTarget.checked);
                        },
                    },
                    {
                        value: 'offLoose',
                        label: 'Off uncontrolled box',
                        hint: why,
                        defaultChecked: false,
                        off,
                        onChange: () => {
                            count('offLoose');
                        },
                    },
                    {
                        value: 'kept',
                        label: 'Kept box',
                        hint: why,
                        checked: true,
                        off,
                        onChange: () => {
                            count('kept');
                        },
                    },
                ]}
            />
            <ChoiceField
                label="Guarded radios"
                name="guardedRadio"
                choices={RADIOS.map((value) => ({
                    value,
                    label: `Guarded ${value}`,
                    checked: guardedRadio === value,
                    ...(value === 'peg' ? { hint: why, 'aria-disabled': off } : {}),
                    onClick: (event) => {
                        if (value === 'peg' && off) event.preventDefault();
                    },
                    onChange: () => {
                        count(`guardedRadio-${value}`);
                        if (!(value === 'peg' && off)) setGuardedRadio(value);
                    },
                }))}
            />
            <ChoiceField
                label="Off radios"
                name="offRadio"
                choices={RADIOS.map((value) => ({
                    value,
                    label: `Off ${value}`,
                    checked: offRadio === value,
                    ...(value === 'peg' ? { hint: why, off } : {}),
                    onChange: () => {
                        count(`offRadio-${value}`);
                        setOffRadio(value);
                    },
                }))}
            />
            <ChoiceField
                label="Loose radios"
                name="looseRadio"
                choices={RADIOS.map((value) => ({
                    value,
                    label: `Loose ${value}`,
                    defaultChecked: value === 'pin',
                    ...(value === 'peg' ? { hint: why, off } : {}),
                    onChange: () => {
                        count(`looseRadio-${value}`);
                    },
                }))}
            />
            <CheckboxField
                id="offSetting"
                label="Off setting"
                hint={why}
                checked={offSetting}
                off={off}
                onChange={(event) => {
                    count('offSetting');
                    setOffSetting(event.currentTarget.checked);
                }}
            />
            <button type="button" onClick={() => setOff(false)}>
                Turn on
            </button>
        </>
    );
};

createRoot(document.getElementById('root') ?? document.body).render(<Page />);
