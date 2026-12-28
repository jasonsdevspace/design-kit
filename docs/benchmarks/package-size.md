# Package size

Run `npm run bench:package` to reproduce it. The raw results are in [package-size.json](package-size.json).

What a demo installs when it adds the kit, measured from the tarball `npm pack` makes, which is what npm publishes. Each file is shown as it sits in the package and gzipped, as a server would send it. A page loads the sheets it imports, which ship without their comments or indentation, and the sheets together are also shown gzipped as one, joined in the order a page loads them. Of the modules, the plugin in `vite.js` runs only in a build, the theme script from `theme.js` goes inline in the page's head, `react.js` reaches a visitor only on a page that renders React in the browser, and `controls.js` reaches one on a page that attaches a control.

| Recorded   | Commit     | Machine                | Node     |
| ---------- | ---------- | ---------------------- | -------- |
| 2026-12-28 | `3b9b6571` | Apple M2 Max, 12 cores | v24.22.2 |

`@jasonsdevspace/design-kit@0.9.24`, 120.7 KB packed. The sheets a page loads come to 19.3 KB gzipped together. Since the record of version 0.9.23 on 2026-12-27 at `bdbd0a52`, it packs 120.7 KB where it packed 118.5 KB, and the sheets together came to 19.1 KB.

The sheets a page loads:

| File                | Raw      | Gzipped |
| ------------------- | -------- | ------- |
| dist/base.css       | 4.8 KB   | 1.5 KB  |
| dist/components.css | 126.2 KB | 16.0 KB |
| dist/tokens.css     | 14.8 KB  | 2.7 KB  |

The modules a page's build imports:

| File                    | Raw     | Gzipped |
| ----------------------- | ------- | ------- |
| dist/after-commit.js    | 2.0 KB  | 0.5 KB  |
| dist/arrival-hook.js    | 1.5 KB  | 0.6 KB  |
| dist/arrival-presses.js | 0.0 KB  | 0.0 KB  |
| dist/arrival.js         | 3.3 KB  | 1.1 KB  |
| dist/busy-hook.js       | 0.4 KB  | 0.2 KB  |
| dist/busy.js            | 2.3 KB  | 0.9 KB  |
| dist/button.js          | 2.0 KB  | 0.7 KB  |
| dist/callout.js         | 2.9 KB  | 1.2 KB  |
| dist/checkbox-field.js  | 1.7 KB  | 0.7 KB  |
| dist/chrome.js          | 2.9 KB  | 1.0 KB  |
| dist/contents.js        | 7.1 KB  | 2.4 KB  |
| dist/controls.js        | 0.9 KB  | 0.3 KB  |
| dist/copy.js            | 3.1 KB  | 1.1 KB  |
| dist/dialog.js          | 6.0 KB  | 1.9 KB  |
| dist/error-summary.js   | 1.3 KB  | 0.6 KB  |
| dist/fields.js          | 7.7 KB  | 2.1 KB  |
| dist/find.js            | 6.6 KB  | 2.2 KB  |
| dist/focus-hook.js      | 1.3 KB  | 0.5 KB  |
| dist/focus.js           | 5.0 KB  | 1.6 KB  |
| dist/form-hook.js       | 2.0 KB  | 0.7 KB  |
| dist/form.js            | 16.6 KB | 4.9 KB  |
| dist/frames-held.js     | 1.6 KB  | 0.6 KB  |
| dist/hold-hook.js       | 1.1 KB  | 0.5 KB  |
| dist/hook-ref.js        | 1.0 KB  | 0.4 KB  |
| dist/hooks.js           | 0.5 KB  | 0.2 KB  |
| dist/kept-hook.js       | 0.8 KB  | 0.3 KB  |
| dist/kept.js            | 9.5 KB  | 2.8 KB  |
| dist/leaving.js         | 1.1 KB  | 0.5 KB  |
| dist/line.js            | 6.1 KB  | 1.6 KB  |
| dist/live-callout.js    | 0.2 KB  | 0.1 KB  |
| dist/marks.js           | 0.7 KB  | 0.3 KB  |
| dist/out-of-sight.js    | 0.3 KB  | 0.2 KB  |
| dist/page-window.js     | 0.7 KB  | 0.4 KB  |
| dist/panel.js           | 11.5 KB | 3.4 KB  |
| dist/popover-hook.js    | 0.3 KB  | 0.2 KB  |
| dist/popover.js         | 1.1 KB  | 0.5 KB  |
| dist/presses.js         | 6.8 KB  | 2.0 KB  |
| dist/progress-hook.js   | 1.0 KB  | 0.4 KB  |
| dist/progress.js        | 2.7 KB  | 1.0 KB  |
| dist/put-in.js          | 0.0 KB  | 0.1 KB  |
| dist/react-parts.js     | 1.2 KB  | 0.5 KB  |
| dist/react.js           | 0.8 KB  | 0.4 KB  |
| dist/request.js         | 2.8 KB  | 1.1 KB  |
| dist/roving-hook.js     | 1.4 KB  | 0.5 KB  |
| dist/roving.js          | 7.1 KB  | 2.2 KB  |
| dist/said-hook.js       | 0.8 KB  | 0.4 KB  |
| dist/site-header.js     | 2.2 KB  | 0.9 KB  |
| dist/site-pages.js      | 1.4 KB  | 0.6 KB  |
| dist/state.js           | 0.7 KB  | 0.4 KB  |
| dist/status-hooks.js    | 3.1 KB  | 1.0 KB  |
| dist/status-views.js    | 1.4 KB  | 0.6 KB  |
| dist/status.js          | 0.8 KB  | 0.3 KB  |
| dist/stepper-field.js   | 2.1 KB  | 0.8 KB  |
| dist/stepper.js         | 13.3 KB | 3.6 KB  |
| dist/table.js           | 2.3 KB  | 0.9 KB  |
| dist/teardown.js        | 2.6 KB  | 0.8 KB  |
| dist/theme-choice.js    | 1.7 KB  | 0.7 KB  |
| dist/theme-switch.js    | 7.0 KB  | 1.9 KB  |
| dist/theme.js           | 2.5 KB  | 0.8 KB  |
| dist/toast-view.js      | 0.9 KB  | 0.4 KB  |
| dist/toast.js           | 10.4 KB | 3.0 KB  |
| dist/vite.js            | 1.2 KB  | 0.6 KB  |
| dist/watches.js         | 0.2 KB  | 0.1 KB  |
| dist/words.js           | 5.8 KB  | 2.1 KB  |

Every other file the package carries, which a page never loads:

| File                      | Raw     | Gzipped |
| ------------------------- | ------- | ------- |
| dist/after-commit.d.ts    | 2.2 KB  | 0.9 KB  |
| dist/arrival-hook.d.ts    | 1.1 KB  | 0.6 KB  |
| dist/arrival-presses.d.ts | 0.0 KB  | 0.0 KB  |
| dist/arrival.d.ts         | 2.3 KB  | 1.0 KB  |
| dist/busy-hook.d.ts       | 0.6 KB  | 0.4 KB  |
| dist/busy.d.ts            | 1.2 KB  | 0.6 KB  |
| dist/button.d.ts          | 4.7 KB  | 1.5 KB  |
| dist/callout.d.ts         | 2.9 KB  | 1.2 KB  |
| dist/checkbox-field.d.ts  | 2.5 KB  | 0.9 KB  |
| dist/chrome.d.ts          | 7.1 KB  | 2.0 KB  |
| dist/contents.d.ts        | 0.7 KB  | 0.4 KB  |
| dist/controls.d.ts        | 1.5 KB  | 0.5 KB  |
| dist/copy.d.ts            | 2.1 KB  | 0.8 KB  |
| dist/dialog.d.ts          | 2.0 KB  | 0.8 KB  |
| dist/error-summary.d.ts   | 2.1 KB  | 0.9 KB  |
| dist/fields.d.ts          | 10.7 KB | 2.8 KB  |
| dist/find.d.ts            | 9.7 KB  | 3.2 KB  |
| dist/focus-hook.d.ts      | 1.1 KB  | 0.5 KB  |
| dist/focus.d.ts           | 9.6 KB  | 3.2 KB  |
| dist/form-hook.d.ts       | 1.1 KB  | 0.6 KB  |
| dist/form.d.ts            | 4.7 KB  | 1.6 KB  |
| dist/frames-held.d.ts     | 1.1 KB  | 0.5 KB  |
| dist/hold-hook.d.ts       | 1.1 KB  | 0.5 KB  |
| dist/hook-ref.d.ts        | 1.2 KB  | 0.6 KB  |
| dist/hooks.d.ts           | 0.5 KB  | 0.2 KB  |
| dist/kept-hook.d.ts       | 0.8 KB  | 0.5 KB  |
| dist/kept.d.ts            | 2.6 KB  | 1.1 KB  |
| dist/leaving.d.ts         | 0.8 KB  | 0.4 KB  |
| dist/line.d.ts            | 5.7 KB  | 2.0 KB  |
| dist/live-callout.d.ts    | 0.8 KB  | 0.4 KB  |
| dist/marks.d.ts           | 0.6 KB  | 0.4 KB  |
| dist/out-of-sight.d.ts    | 0.3 KB  | 0.2 KB  |
| dist/page-window.d.ts     | 0.8 KB  | 0.4 KB  |
| dist/panel.d.ts           | 1.9 KB  | 0.8 KB  |
| dist/popover-hook.d.ts    | 0.5 KB  | 0.3 KB  |
| dist/popover.d.ts         | 0.7 KB  | 0.4 KB  |
| dist/presses.d.ts         | 2.3 KB  | 1.0 KB  |
| dist/progress-hook.d.ts   | 0.6 KB  | 0.4 KB  |
| dist/progress.d.ts        | 1.6 KB  | 0.7 KB  |
| dist/put-in.d.ts          | 0.2 KB  | 0.2 KB  |
| dist/react-parts.d.ts     | 1.9 KB  | 0.9 KB  |
| dist/react.d.ts           | 1.3 KB  | 0.5 KB  |
| dist/request.d.ts         | 4.2 KB  | 1.7 KB  |
| dist/roving-hook.d.ts     | 0.6 KB  | 0.4 KB  |
| dist/roving.d.ts          | 1.9 KB  | 0.8 KB  |
| dist/said-hook.d.ts       | 0.5 KB  | 0.4 KB  |
| dist/site-header.d.ts     | 0.6 KB  | 0.4 KB  |
| dist/site-pages.d.ts      | 0.6 KB  | 0.4 KB  |
| dist/state.d.ts           | 3.2 KB  | 1.3 KB  |
| dist/status-hooks.d.ts    | 2.4 KB  | 1.0 KB  |
| dist/status-views.d.ts    | 4.4 KB  | 1.3 KB  |
| dist/status.d.ts          | 1.8 KB  | 0.8 KB  |
| dist/stepper-field.d.ts   | 2.3 KB  | 1.0 KB  |
| dist/stepper.d.ts         | 2.4 KB  | 1.0 KB  |
| dist/table.d.ts           | 0.6 KB  | 0.4 KB  |
| dist/teardown.d.ts        | 5.0 KB  | 1.9 KB  |
| dist/theme-choice.d.ts    | 1.7 KB  | 0.8 KB  |
| dist/theme-switch.d.ts    | 1.0 KB  | 0.5 KB  |
| dist/theme.d.ts           | 4.3 KB  | 1.3 KB  |
| dist/toast-view.d.ts      | 0.9 KB  | 0.5 KB  |
| dist/toast.d.ts           | 1.2 KB  | 0.5 KB  |
| dist/tokens.resolver.json | 32.0 KB | 2.0 KB  |
| dist/vite.d.ts            | 2.7 KB  | 1.1 KB  |
| dist/watches.d.ts         | 0.6 KB  | 0.3 KB  |
| dist/words.d.ts           | 1.9 KB  | 0.9 KB  |
| LICENSE                   | 1.0 KB  | 0.6 KB  |
| package.json              | 2.5 KB  | 0.8 KB  |
| README.md                 | 23.7 KB | 7.8 KB  |
