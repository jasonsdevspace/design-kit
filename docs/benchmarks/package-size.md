# Package size

Run `npm run bench:package` to reproduce it. The raw results are in [package-size.json](package-size.json).

What a demo installs when it adds the kit, measured from the tarball `npm pack` makes, which is what npm publishes. Each file is shown as it sits in the package and gzipped, as a server would send it. A page loads the sheets it imports, and each sheet is also shown gzipped without its comments and blank lines, which is most of what a page's minifier takes out. Of the modules, the plugin in `vite.js` runs only in a build, the theme script from `theme.js` goes inline in the page's head, `react.js` reaches a visitor only on a page that renders React in the browser, and `controls.js` reaches one on a page that attaches a control.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-16 | `9d60c220` | Apple M2 Max, 12 cores | v24.22.2 |

`@jasonsdevspace/design-kit@0.9.16`, 240.3 KB packed. The sheets a page loads come to 21.0 KB gzipped together without their comments. Since the record of version 0.9.9 on 2026-12-05 at `6a00adb1`, it packs 240.3 KB where it packed 201.1 KB, and the sheets together came to 15.2 KB.

The sheets a page loads:

| File                | Raw      | Gzipped | Without comments |
| ------------------- | -------- | ------- | ---------------- |
| dist/base.css       | 11.2 KB  | 3.7 KB  | 1.3 KB           |
| dist/components.css | 284.2 KB | 55.4 KB | 17.7 KB          |
| dist/tokens.css     | 39.5 KB  | 8.6 KB  | 2.9 KB           |

The modules a page's build imports:

| File                    | Raw     | Gzipped |
| ----------------------- | ------- | ------- |
| dist/after-commit.js    | 4.0 KB  | 1.3 KB  |
| dist/arrival-hook.js    | 5.1 KB  | 1.9 KB  |
| dist/arrival-presses.js | 0.4 KB  | 0.2 KB  |
| dist/arrival.js         | 8.9 KB  | 3.1 KB  |
| dist/busy-hook.js       | 1.0 KB  | 0.5 KB  |
| dist/busy.js            | 4.6 KB  | 1.8 KB  |
| dist/button.js          | 3.2 KB  | 1.3 KB  |
| dist/callout.js         | 4.7 KB  | 1.9 KB  |
| dist/checkbox-field.js  | 1.7 KB  | 0.7 KB  |
| dist/chrome.js          | 3.3 KB  | 1.2 KB  |
| dist/contents.js        | 7.8 KB  | 2.9 KB  |
| dist/controls.js        | 3.3 KB  | 1.3 KB  |
| dist/copy.js            | 5.0 KB  | 1.8 KB  |
| dist/dialog.js          | 14.7 KB | 4.9 KB  |
| dist/fields.js          | 12.0 KB | 3.6 KB  |
| dist/find.js            | 15.6 KB | 5.2 KB  |
| dist/focus-hook.js      | 4.4 KB  | 1.7 KB  |
| dist/focus.js           | 13.6 KB | 4.5 KB  |
| dist/form-hook.js       | 5.1 KB  | 1.9 KB  |
| dist/form.js            | 24.3 KB | 7.6 KB  |
| dist/frames-held.js     | 3.9 KB  | 1.4 KB  |
| dist/hold-hook.js       | 2.8 KB  | 1.1 KB  |
| dist/hook-ref.js        | 2.0 KB  | 0.8 KB  |
| dist/hooks.js           | 1.8 KB  | 0.8 KB  |
| dist/kept-hook.js       | 1.9 KB  | 0.8 KB  |
| dist/kept.js            | 17.2 KB | 5.5 KB  |
| dist/line.js            | 12.6 KB | 3.9 KB  |
| dist/live-callout.js    | 0.8 KB  | 0.4 KB  |
| dist/marks.js           | 1.3 KB  | 0.6 KB  |
| dist/out-of-sight.js    | 1.3 KB  | 0.7 KB  |
| dist/page-window.js     | 1.4 KB  | 0.7 KB  |
| dist/panel.js           | 26.4 KB | 8.1 KB  |
| dist/presses.js         | 17.6 KB | 5.7 KB  |
| dist/progress-hook.js   | 1.9 KB  | 0.8 KB  |
| dist/progress.js        | 5.1 KB  | 2.0 KB  |
| dist/put-in.js          | 0.4 KB  | 0.3 KB  |
| dist/react-parts.js     | 2.0 KB  | 0.9 KB  |
| dist/react.js           | 2.0 KB  | 0.9 KB  |
| dist/request.js         | 8.9 KB  | 3.2 KB  |
| dist/roving-hook.js     | 2.3 KB  | 0.9 KB  |
| dist/roving.js          | 12.0 KB | 4.1 KB  |
| dist/said-hook.js       | 1.7 KB  | 0.8 KB  |
| dist/site-header.js     | 4.0 KB  | 1.7 KB  |
| dist/site-pages.js      | 4.4 KB  | 1.7 KB  |
| dist/state.js           | 4.3 KB  | 1.7 KB  |
| dist/status-hooks.js    | 5.9 KB  | 2.0 KB  |
| dist/status-views.js    | 1.8 KB  | 0.8 KB  |
| dist/status.js          | 3.0 KB  | 1.2 KB  |
| dist/stepper-field.js   | 2.9 KB  | 1.1 KB  |
| dist/stepper.js         | 31.2 KB | 9.2 KB  |
| dist/table.js           | 4.2 KB  | 1.7 KB  |
| dist/teardown.js        | 6.6 KB  | 2.3 KB  |
| dist/theme-choice.js    | 2.0 KB  | 0.9 KB  |
| dist/theme-switch.js    | 12.7 KB | 4.0 KB  |
| dist/theme.js           | 4.8 KB  | 1.7 KB  |
| dist/toast-view.js      | 0.9 KB  | 0.4 KB  |
| dist/toast.js           | 25.3 KB | 7.8 KB  |
| dist/vite.js            | 3.0 KB  | 1.4 KB  |
| dist/watches.js         | 1.0 KB  | 0.4 KB  |
| dist/words.js           | 8.8 KB  | 3.3 KB  |

Every other file the package carries, which a page never loads:

| File                      | Raw     | Gzipped |
| ------------------------- | ------- | ------- |
| dist/after-commit.d.ts    | 2.2 KB  | 0.9 KB  |
| dist/arrival-hook.d.ts    | 2.0 KB  | 0.9 KB  |
| dist/arrival-presses.d.ts | 0.0 KB  | 0.0 KB  |
| dist/arrival.d.ts         | 3.6 KB  | 1.5 KB  |
| dist/busy-hook.d.ts       | 0.6 KB  | 0.4 KB  |
| dist/busy.d.ts            | 1.8 KB  | 0.8 KB  |
| dist/button.d.ts          | 6.0 KB  | 1.9 KB  |
| dist/callout.d.ts         | 2.8 KB  | 1.2 KB  |
| dist/checkbox-field.d.ts  | 1.8 KB  | 0.7 KB  |
| dist/chrome.d.ts          | 6.2 KB  | 2.0 KB  |
| dist/contents.d.ts        | 1.2 KB  | 0.6 KB  |
| dist/controls.d.ts        | 1.4 KB  | 0.5 KB  |
| dist/copy.d.ts            | 1.3 KB  | 0.6 KB  |
| dist/dialog.d.ts          | 4.1 KB  | 1.6 KB  |
| dist/fields.d.ts          | 9.8 KB  | 2.9 KB  |
| dist/find.d.ts            | 9.6 KB  | 3.2 KB  |
| dist/focus-hook.d.ts      | 2.6 KB  | 1.1 KB  |
| dist/focus.d.ts           | 9.3 KB  | 3.1 KB  |
| dist/form-hook.d.ts       | 2.6 KB  | 1.2 KB  |
| dist/form.d.ts            | 5.9 KB  | 2.2 KB  |
| dist/frames-held.d.ts     | 1.1 KB  | 0.5 KB  |
| dist/hold-hook.d.ts       | 1.1 KB  | 0.5 KB  |
| dist/hook-ref.d.ts        | 1.3 KB  | 0.6 KB  |
| dist/hooks.d.ts           | 0.5 KB  | 0.2 KB  |
| dist/kept-hook.d.ts       | 0.9 KB  | 0.5 KB  |
| dist/kept.d.ts            | 3.0 KB  | 1.2 KB  |
| dist/line.d.ts            | 5.7 KB  | 2.0 KB  |
| dist/live-callout.d.ts    | 0.7 KB  | 0.4 KB  |
| dist/marks.d.ts           | 0.6 KB  | 0.4 KB  |
| dist/out-of-sight.d.ts    | 0.3 KB  | 0.2 KB  |
| dist/page-window.d.ts     | 0.7 KB  | 0.4 KB  |
| dist/panel.d.ts           | 3.5 KB  | 1.4 KB  |
| dist/presses.d.ts         | 2.3 KB  | 1.0 KB  |
| dist/progress-hook.d.ts   | 0.8 KB  | 0.4 KB  |
| dist/progress.d.ts        | 2.3 KB  | 1.0 KB  |
| dist/put-in.d.ts          | 0.2 KB  | 0.2 KB  |
| dist/react-parts.d.ts     | 1.6 KB  | 0.8 KB  |
| dist/react.d.ts           | 1.2 KB  | 0.4 KB  |
| dist/request.d.ts         | 5.4 KB  | 2.0 KB  |
| dist/roving-hook.d.ts     | 0.7 KB  | 0.4 KB  |
| dist/roving.d.ts          | 2.9 KB  | 1.2 KB  |
| dist/said-hook.d.ts       | 0.8 KB  | 0.4 KB  |
| dist/site-header.d.ts     | 0.7 KB  | 0.4 KB  |
| dist/site-pages.d.ts      | 0.9 KB  | 0.5 KB  |
| dist/state.d.ts           | 3.2 KB  | 1.3 KB  |
| dist/status-hooks.d.ts    | 2.6 KB  | 1.1 KB  |
| dist/status-views.d.ts    | 3.6 KB  | 1.3 KB  |
| dist/status.d.ts          | 3.2 KB  | 1.3 KB  |
| dist/stepper-field.d.ts   | 2.4 KB  | 1.1 KB  |
| dist/stepper.d.ts         | 6.8 KB  | 2.6 KB  |
| dist/table.d.ts           | 1.0 KB  | 0.5 KB  |
| dist/teardown.d.ts        | 5.2 KB  | 1.9 KB  |
| dist/theme-choice.d.ts    | 2.2 KB  | 1.0 KB  |
| dist/theme-switch.d.ts    | 1.7 KB  | 0.8 KB  |
| dist/theme.d.ts           | 4.8 KB  | 1.7 KB  |
| dist/toast-view.d.ts      | 0.9 KB  | 0.5 KB  |
| dist/toast.d.ts           | 5.8 KB  | 2.2 KB  |
| dist/tokens.resolver.json | 32.0 KB | 2.0 KB  |
| dist/vite.d.ts            | 2.3 KB  | 1.1 KB  |
| dist/watches.d.ts         | 0.6 KB  | 0.3 KB  |
| dist/words.d.ts           | 1.8 KB  | 0.9 KB  |
| LICENSE                   | 1.0 KB  | 0.6 KB  |
| package.json              | 2.5 KB  | 0.8 KB  |
| README.md                 | 16.0 KB | 5.6 KB  |
