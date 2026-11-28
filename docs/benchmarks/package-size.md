# Package size

Run `npm run bench:package` to reproduce it. The raw results are in [package-size.json](package-size.json).

What a demo installs when it adds the kit, measured from the tarball `npm pack` makes, which is what npm publishes. Each file is shown as it sits in the package and gzipped, as a server would send it. A page loads the sheets it imports, and each sheet is also shown gzipped without its comments and blank lines, which is most of what a page's minifier takes out, and which the sheets' budget holds for the three together. Of the modules, the plugin in `vite.js` runs only in a build, the theme script from `theme.js` goes inline in the page's head, `react.js` reaches a visitor only on a page that renders React in the browser, and `controls.js` reaches one on a page that attaches a control.

| Recorded   | Commit    | Machine                                  | Node     |
| ---------- | --------- | ---------------------------------------- | -------- |
| 2026-11-28 | `b0612f9` | INTEL(R) XEON(R) PLATINUM 8573C, 4 cores | v24.22.3 |

`@jasonsdevspace/design-kit@0.9.5`, 182.4 KB packed. The sheets a page loads come to 12.9 KB gzipped together without their comments, the figure their budget holds. Since the record of version 0.9.4 on 2026-11-25 at `cb3b2c0`, it packs 182.4 KB where it packed 165.0 KB, and the sheets together came to 12.8 KB.

The sheets a page loads:

| File                | Raw      | Gzipped | Without comments |
| ------------------- | -------- | ------- | ---------------- |
| dist/base.css       | 9.3 KB   | 3.1 KB  | 1.1 KB           |
| dist/components.css | 164.6 KB | 37.5 KB | 10.5 KB          |
| dist/tokens.css     | 25.3 KB  | 6.9 KB  | 1.9 KB           |

The modules a page's build imports:

| File                   | Raw     | Gzipped |
| ---------------------- | ------- | ------- |
| dist/after-commit.js   | 4.0 KB  | 1.3 KB  |
| dist/busy-hook.js      | 1.0 KB  | 0.5 KB  |
| dist/busy.js           | 4.4 KB  | 1.8 KB  |
| dist/button.js         | 1.8 KB  | 0.9 KB  |
| dist/callout.js        | 2.7 KB  | 1.2 KB  |
| dist/checkbox-field.js | 1.6 KB  | 0.7 KB  |
| dist/chrome.js         | 2.8 KB  | 1.0 KB  |
| dist/controls.js       | 2.3 KB  | 1.0 KB  |
| dist/copy.js           | 4.7 KB  | 1.7 KB  |
| dist/dialog.js         | 11.7 KB | 3.9 KB  |
| dist/fields.js         | 11.7 KB | 3.5 KB  |
| dist/find.js           | 8.1 KB  | 3.0 KB  |
| dist/focus-hooks.js    | 8.4 KB  | 3.0 KB  |
| dist/focus.js          | 15.1 KB | 4.9 KB  |
| dist/form-hook.js      | 5.1 KB  | 1.9 KB  |
| dist/form.js           | 24.0 KB | 7.5 KB  |
| dist/hook-ref.js       | 2.0 KB  | 0.8 KB  |
| dist/hooks.js          | 1.5 KB  | 0.7 KB  |
| dist/line.js           | 8.9 KB  | 2.8 KB  |
| dist/marks.js          | 1.3 KB  | 0.6 KB  |
| dist/panel.js          | 26.3 KB | 8.0 KB  |
| dist/progress-hook.js  | 1.9 KB  | 0.8 KB  |
| dist/progress.js       | 5.1 KB  | 2.0 KB  |
| dist/react-parts.js    | 1.7 KB  | 0.8 KB  |
| dist/react.js          | 1.9 KB  | 0.9 KB  |
| dist/request.js        | 12.1 KB | 4.1 KB  |
| dist/roving-hook.js    | 2.3 KB  | 0.9 KB  |
| dist/roving.js         | 12.0 KB | 4.0 KB  |
| dist/state.js          | 18.5 KB | 5.9 KB  |
| dist/status-hooks.js   | 5.2 KB  | 1.8 KB  |
| dist/status-views.js   | 1.7 KB  | 0.7 KB  |
| dist/status.js         | 2.8 KB  | 1.1 KB  |
| dist/stepper-field.js  | 2.9 KB  | 1.1 KB  |
| dist/stepper.js        | 24.8 KB | 7.6 KB  |
| dist/table.js          | 3.3 KB  | 1.4 KB  |
| dist/teardown.js       | 6.6 KB  | 2.4 KB  |
| dist/theme-choice.js   | 2.0 KB  | 0.9 KB  |
| dist/theme-switch.js   | 11.6 KB | 3.6 KB  |
| dist/theme.js          | 4.8 KB  | 1.7 KB  |
| dist/toast-view.js     | 0.8 KB  | 0.4 KB  |
| dist/toast.js          | 24.7 KB | 7.6 KB  |
| dist/vite.js           | 2.9 KB  | 1.3 KB  |
| dist/words.js          | 8.8 KB  | 3.3 KB  |

Every other file the package carries, which a page never loads:

| File                      | Raw     | Gzipped |
| ------------------------- | ------- | ------- |
| dist/after-commit.d.ts    | 2.2 KB  | 0.9 KB  |
| dist/busy-hook.d.ts       | 0.6 KB  | 0.4 KB  |
| dist/busy.d.ts            | 1.8 KB  | 0.8 KB  |
| dist/button.d.ts          | 4.0 KB  | 1.4 KB  |
| dist/callout.d.ts         | 2.1 KB  | 0.9 KB  |
| dist/checkbox-field.d.ts  | 1.8 KB  | 0.7 KB  |
| dist/chrome.d.ts          | 4.6 KB  | 1.6 KB  |
| dist/controls.d.ts        | 1.1 KB  | 0.4 KB  |
| dist/copy.d.ts            | 1.2 KB  | 0.6 KB  |
| dist/dialog.d.ts          | 4.0 KB  | 1.6 KB  |
| dist/fields.d.ts          | 8.8 KB  | 2.6 KB  |
| dist/find.d.ts            | 4.1 KB  | 1.5 KB  |
| dist/focus-hooks.d.ts     | 4.1 KB  | 1.7 KB  |
| dist/focus.d.ts           | 9.0 KB  | 3.0 KB  |
| dist/form-hook.d.ts       | 2.6 KB  | 1.2 KB  |
| dist/form.d.ts            | 5.9 KB  | 2.2 KB  |
| dist/hook-ref.d.ts        | 1.3 KB  | 0.6 KB  |
| dist/hooks.d.ts           | 0.4 KB  | 0.2 KB  |
| dist/line.d.ts            | 4.8 KB  | 1.8 KB  |
| dist/marks.d.ts           | 0.6 KB  | 0.4 KB  |
| dist/panel.d.ts           | 3.5 KB  | 1.4 KB  |
| dist/progress-hook.d.ts   | 0.8 KB  | 0.4 KB  |
| dist/progress.d.ts        | 2.3 KB  | 1.0 KB  |
| dist/react-parts.d.ts     | 1.3 KB  | 0.7 KB  |
| dist/react.d.ts           | 1.2 KB  | 0.4 KB  |
| dist/request.d.ts         | 5.0 KB  | 1.9 KB  |
| dist/roving-hook.d.ts     | 0.7 KB  | 0.4 KB  |
| dist/roving.d.ts          | 2.9 KB  | 1.2 KB  |
| dist/state.d.ts           | 6.2 KB  | 2.3 KB  |
| dist/status-hooks.d.ts    | 1.8 KB  | 0.8 KB  |
| dist/status-views.d.ts    | 3.4 KB  | 1.2 KB  |
| dist/status.d.ts          | 2.8 KB  | 1.2 KB  |
| dist/stepper-field.d.ts   | 2.4 KB  | 1.1 KB  |
| dist/stepper.d.ts         | 4.9 KB  | 2.0 KB  |
| dist/table.d.ts           | 0.9 KB  | 0.5 KB  |
| dist/teardown.d.ts        | 4.9 KB  | 1.8 KB  |
| dist/theme-choice.d.ts    | 1.8 KB  | 0.8 KB  |
| dist/theme-switch.d.ts    | 1.7 KB  | 0.8 KB  |
| dist/theme.d.ts           | 4.8 KB  | 1.7 KB  |
| dist/toast-view.d.ts      | 0.9 KB  | 0.5 KB  |
| dist/toast.d.ts           | 5.8 KB  | 2.2 KB  |
| dist/tokens.resolver.json | 31.1 KB | 2.0 KB  |
| dist/vite.d.ts            | 2.2 KB  | 1.0 KB  |
| dist/words.d.ts           | 1.8 KB  | 0.9 KB  |
| LICENSE                   | 1.0 KB  | 0.6 KB  |
| package.json              | 2.3 KB  | 0.8 KB  |
| README.md                 | 14.9 KB | 5.0 KB  |

What each piece costs the three sheets, as what they save sent together without their comments and gzipped once its rules are taken out, the costliest first. A rule belongs to the piece it draws. The costs add up to less than the whole, since a piece that repeats another saves little once taken out. The costliest are app frame, the page's own elements and tokens.

| Piece                   | Rules | Costs  |
| ----------------------- | ----- | ------ |
| app frame               | 53    | 1252 B |
| the page's own elements | 31    | 1048 B |
| tokens                  | 6     | 982 B  |
| button                  | 34    | 942 B  |
| field                   | 31    | 708 B  |
| button grid             | 19    | 696 B  |
| strip                   | 20    | 581 B  |
| rows                    | 33    | 532 B  |
| explainer               | 23    | 480 B  |
| table                   | 18    | 424 B  |
| stepper                 | 14    | 360 B  |
| theme switch            | 14    | 284 B  |
| panel                   | 14    | 279 B  |
| choice                  | 16    | 270 B  |
| tab bar                 | 16    | 247 B  |
| toast                   | 10    | 233 B  |
| content page            | 6     | 198 B  |
| pills                   | 12    | 191 B  |
| band-hero               | 7     | 183 B  |
| dialog                  | 9     | 183 B  |
| progress                | 10    | 182 B  |
| animations              | 6     | 179 B  |
| tabs                    | 9     | 177 B  |
| callout                 | 11    | 157 B  |
| footer                  | 6     | 123 B  |
| icon                    | 3     | 111 B  |
| skip link               | 2     | 91 B   |
| code block              | 5     | 90 B   |
| site header             | 5     | 90 B   |
| steps                   | 5     | 83 B   |
| fields                  | 3     | 69 B   |
| eyebrow                 | 2     | 63 B   |
| numeral                 | 1     | 56 B   |
| sections                | 1     | 52 B   |
| copy button             | 3     | 51 B   |
| stack                   | 4     | 49 B   |
| band                    | 2     | 35 B   |
| loading line            | 2     | 34 B   |
| empty                   | 2     | 30 B   |
| picture                 | 1     | 22 B   |
| visually hidden         | 1     | 18 B   |
| split                   | 2     | 13 B   |
| note                    | 1     | 4 B    |
| actions                 | 1     | 0 B    |

What each function of the controls costs a page, as its bundler takes them without comments and gzipped: alone, on a page that imports only that one, and added, to a page that imports every other. The costliest added are `attachForm` and `attachPanel`.

| Function            | Alone   | Added  |
| ------------------- | ------- | ------ |
| `attachForm`        | 11075 B | 5256 B |
| `attachPanel`       | 7068 B  | 2881 B |
| `attachStepper`     | 7765 B  | 2664 B |
| `attachToast`       | 7115 B  | 2225 B |
| `attachRoving`      | 5175 B  | 1729 B |
| `attachDialog`      | 5155 B  | 1050 B |
| `attachThemeSwitch` | 4792 B  | 683 B  |
| `attachCopyButton`  | 3992 B  | 664 B  |
| `attachProgress`    | 4452 B  | 635 B  |
| `focusOnArrival`    | 5154 B  | 557 B  |
| `attachBusy`        | 4040 B  | 518 B  |
| `attachTable`       | 3175 B  | 447 B  |
| `attachStatus`      | 3606 B  | 124 B  |
| `activeOf`          | 1981 B  | 52 B   |
| `moveFocus`         | 4394 B  | 6 B    |
| `chooseTheme`       | 2554 B  | 4 B    |
