# Contributing

design-kit is a portfolio project, and it is held to the checks below whoever opens a pull request.
Everyone taking part follows the [code of
conduct](https://github.com/jasonsdevspace/.github/blob/main/CODE_OF_CONDUCT.md).

## Setting up and running the checks

[Dev setup](../README.md#dev-setup) in the README says how to install and what each check covers.
Before a pull request, run these checks, which CI runs too:

```bash
npm run verify
npm run e2e
npm run lighthouse
```

`npm run e2e` needs `npx playwright install chromium webkit firefox` the first time. A change to a
piece's markup also needs `npm run examples`, which writes the blocks the package's reference prints
from the examples. CI also builds and packs the package and installs it on the oldest Node it
supports, as [The workflows](#the-workflows) describes.

### Running the browser tests in a worktree

`npm run e2e` serves the site on port 4180 and stops when another run holds that port, as a run in
a second worktree of the repository does. `E2E_PORT` names another port for the web server, the
address the tests open and the origin the site's policy is written for:

```bash
E2E_PORT=4390 npm run e2e
```

Unset or empty, it leaves the run on 4180. Any other value must be a whole number from 1024 to
65535, and a run with anything else, such as `4390x` or `80`, stops at once with an error that
names `E2E_PORT` and the value, so a mistyped port never lands on 4180.

`npm run e2e:free-port` picks the first port from 4190 to 4289 that nothing holds on `localhost`,
where the preview listens, and passes it to the run the same way, so a worktree needs no number of
its own. The range sits clear of 4180, of the Lighthouse run's 4181 and of the ports the system
hands out by itself. The site is built between the pick and the preview's start, so two runs
started in the same moment can pick the same port, and the second then stops with the port named.
Start it again and it takes the next one. The script takes what `npm run e2e` takes after `--`,
such as `npm run e2e:free-port -- --project chromium`, and a `SIGTERM` sent to it stops the run
and its preview. Each run still builds and serves its own checkout, and never tests a server
another run left up. Two runs in one checkout share the build's output, so run one at a time
there.

### Running the browser tests as CI's Linux does

CI runs the Chromium and Firefox tests on Ubuntu, where text sets at different widths than on a Mac,
so a test that measures words can pass locally and fail only in CI. This runs them in
Playwright's own image at the version the lockfile pins, on the Ubuntu release CI uses, with the
DejaVu fonts the CI runner draws `system-ui` in:

```bash
V=$(node -p "require('./package-lock.json').packages['node_modules/@playwright/test'].version")
git ls-files -z --cached --others --exclude-standard | COPYFILE_DISABLE=1 tar --no-mac-metadata --null -T - -cf - |
    docker run --rm -i --ipc=host -e CI=1 "mcr.microsoft.com/playwright:v$V-resolute" bash -c 'set -e
        apt-get update -qq </dev/null && apt-get install -y -qq fonts-dejavu-core </dev/null >/dev/null
        mkdir /work && cd /work && tar --no-same-owner -xf -
        git init -q && git -c user.name=local -c user.email=local@localhost commit -q --allow-empty -m local
        npm ci --ignore-scripts --no-audit --no-fund
        npx playwright test packages/design-kit --project chromium --project firefox --workers 2'
```

It needs Docker running. The files git tracks, and new ones it does not ignore, are copied into the
container without the Mac's metadata, so the Mac's `node_modules` and builds are never shared with
Linux, and the empty commit gives the site's build the revision it reads. `CI` is set, so a test
gets CI's one retry and fails where it passes only on that retry. The image's own Node runs the
tests, not the version `.nvmrc` names, which changes nothing a test measures. Writing a spec's path
in place of `packages/design-kit` inside the quotes, or `-g` and part of a test's name after it,
narrows the run. WebKit runs on a Mac in CI, so `npm run e2e -- --project webkit` checks it.

## The workflows

Each is in `.github/workflows`, and the Actions tab lists it by the name here.

| Workflow                                       | What it does                                                    | When it runs                                                    | A merge waits | When it fails                                                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [CI](workflows/ci.yml)                         | Checks, builds and tests the package and the site               | Each push to a pull request, and inside Deploy and Release      | Yes           | Fix what the run's page names, and push. For a test that failed by chance, see [A flaky test](#a-flaky-test)                              |
| [Pull request message](workflows/message.yml)  | Checks the title and body against the writing rules             | Each push to a pull request, and each edit of its title or body | Yes           | Edit the title or body as the run's page says, and it runs again                                                                          |
| [Deploy](workflows/deploy.yml)                 | Runs CI's checks, then puts the site on design-kit.dev          | Each push to main                                               | No            | The site stays as it was. Use "Re-run failed jobs" for a failure by chance, or merge a fix, which deploys                                 |
| [Release](workflows/release.yml)               | Runs CI, stages the package on npm and makes the GitHub release | A `design-kit-v` tag                                            | No            | See [When a release run fails](#when-a-release-run-fails)                                                                                 |
| [Quarantined tests](workflows/quarantine.yml)  | Runs the tests held out for being flaky                         | Each push to main                                               | No            | Re-run it, since only listing the tests turns the run red. A test that fails marks its own job. See [A flaky test](#a-flaky-test)         |
| [VoiceOver tests](workflows/voiceover.yml)     | Hears two pages in VoiceOver on a Mac                           | Each push to main, or by hand                                   | No            | Compare what VoiceOver said in the log with a passing run's                                                                               |
| [Dependency cache](workflows/dependencies.yml) | Saves the installed packages for other runs                     | Each push to main                                               | No            | Re-run it. A job that finds no cache installs its own                                                                                     |
| [Nightly focus test](workflows/kept-model.yml) | Tries kept focus on random cases                                | Once a day, or by hand                                          | No            | Put the last `KEPT_MODEL_` settings in the log before `npx vitest run packages/design-kit/src/kept-model.test.ts`                         |
| [Repeat a test](workflows/repeat.yml)          | Runs one spec or one test up to 20 times                        | By hand                                                         | No            | The test is still flaky, unless the run's page names an input or the time limit. See [Repeating a test](#repeating-a-test-on-cis-runners) |

- **Where to look.** The run's page names each failed test at its line, and a failed browser job's
  summary links its report with the command that opens it. The Browser tests check fails when any
  browser or site job does, and names which.
- **What only CI checks.** Lint, test and build also audits the workflows, compares the lockfile
  with the manifests and checks the Markdown's links and heading anchors. Package on oldest Node
  installs the packed package in an empty project and type-checks a page's use of it. The site's
  tests run a second time, over the package packed from the commit.
- **What a deploy leaves out.** Where a pull request passed every check over the same files, a
  deploy skips CI's jobs, all but Package on oldest Node, and a notice on the run's page names the
  run that passed. Browser tests then passes because the jobs it waits on were skipped.
- **A deploy to re-run.** The run keeps the built site for one day. After that, use "Re-run all
  jobs".

## A flaky test

CI fails a browser test's shard where the test passes only on its retry, so a flaky test is named
rather than hidden. A test goes into quarantine in the engine it is flaky in when it has passed only
on a retry in CI twice, or when it has failed with the code unchanged and shows nothing a person
could notice. It is tagged `@quarantine-` and that engine's name, such as `@quarantine-webkit`,
which leaves it out of that engine's blocking run, keeps it blocking in the other engines, and runs
it in that engine in a job that reports and does not block. That job runs in the Quarantined tests
workflow on each push to main, not on a pull request, so its results are read from main's runs.
The workflow lists the tagged tests first, and starts a job only for an engine that has one. A push
that lands while an earlier push's run is waiting its turn replaces that run, so the earlier commit
has no result of its own. Each quarantined test has an issue of its own that names the test, its
engine and an end date. It is settled, never made to pass by widening a tolerance, a timeout or a
retry. On its end date it leaves quarantine, fixed with its assertions, tolerances and timeouts as
they were, or back in the blocking run with its issue still open.

### Repeating a test on CI's runners

A test that fails only in CI, most often WebKit on the Mac runners, can be run again and again there
to show a fix holds. In the Actions tab, open Repeat a test, choose Run workflow, and give the
engine, the spec's path from the repository's root, such as
`packages/design-kit/e2e/status-heard.spec.tsx`, the test's title or part of it to run one test
rather than the whole spec, and a count from 1 to 20. The run uses the runner and worker count of
that engine's CI shards, with retries off, so it passes only where every repeat passed, and a test
quarantined in that engine runs too. Its log lists each repeat's result, and a failed run keeps its
Playwright report and traces as a shard does. It runs from the branch chosen, and refuses a spec
outside a package's `e2e` folder or a count outside 1 to 20 before it installs anything. A large
spec repeated 20 times can outrun the 30 minute limit, so give it a title or fewer repeats.

## Writing

Every file is held to one style, which the prose check enforces: no em dashes, no semicolons joining
clauses, American spelling, no issue numbers in comments, and no notes about the process, such as a
list of what is left to do, in anything a reader sees. The prose check lives in
[jasonsdevspace/tooling](https://github.com/jasonsdevspace/tooling), where a rule that flags a line
it should not is raised as an issue. A commit message says what changed and why in plain sentences,
with no em dash or semicolon, and names the work rather than whatever tool wrote it, which the prose
check's `check-commit-message` command enforces. `npm run prepare` sets that check up as a hook on
each commit, and CI runs it on a pull request's title and body.

## Issues

Issues follow the repository's templates, for a piece of work, a parent issue that holds several,
and a bug. Each piece of work says what is wrong or missing, what is already settled, and criteria a
test or a look can check. A bug says what happens, what should happen and how to see it.

## Pull requests

A pull request follows the template. Pull requests are squashed, so the title becomes the commit on
main, and the title and the body both pass the commit message check. The body opens with "Closes
#N", or "Part of #N" when the issue has more to do, then says what changed and why in a sentence and
a What changed list, with no counts, no checklist and no notes to the reviewer. A pull request that
changes what the package gives a page, its tokens, sheets, controls, React components, theme script,
Vite entry, reference, README or package metadata, writes its changelog text in a file of its own
under `packages/design-kit/changes`, as the README there says, rather than in `CHANGELOG.md`. One
that changes only tests, CI, the site or the repository's own docs writes none. Every check in CI
passes before a pull request is merged, the browser tests and the Lighthouse audit among them.

## Releasing

[Dev setup](../README.md#dev-setup) in the README says how a release reaches npm, under "How a
release reaches npm". Around it, in this order, a maintainer:

1. releases `VERSION-rc.0` first, by these same steps, when the release changes code a person checks
   by hand on a device, walks the [steps to check by
   hand](../docs/hand-checks/README.md#steps-to-check-by-hand) of each piece the release changes
   with [the readers each release walks](../docs/hand-checks/README.md#which-readers-walk), and
   keeps each walk in `docs/hand-checks`. The stable version's entry then names the prerelease that
   holds its code, as `0.1.0` does. A prerelease takes `-rc.N`, which replaces the `-next.N` of the
   versions before `0.1.0`
2. bumps the version in `packages/design-kit/package.json`, runs `npm install --package-lock-only`
   so the lockfile carries it, turns the `## Unreleased` heading in its `CHANGELOG.md` into
   `## VERSION`, or adds that heading where there is none, and points every link in the package
   README pinned to a tag at the new version's tag, in a pull request of its own. The entry folds
   in every change file under `packages/design-kit/changes`, which that pull request deletes, opens
   with an **Upgrading.** bullet when a page has to change anything, and files the rest under the
   lead-ins the entries before it use
3. tags main with `design-kit-vVERSION` once that merges, which starts the release workflow
4. reads the run's summary for "Staged on npm", since a run that finds the version already
   published passes without staging anything
5. promotes the staged version on the package's npm page
6. moves npm's `next` tag to a stable version once it is promoted and no newer prerelease is
   staged, with `npm dist-tag add @jasonsdevspace/design-kit@VERSION next`, so `next` is never
   older than `latest`
7. moves the site's pin in `packages/site/package.json` to the promoted version, in a pull request,
   as a demo's pin moves
8. for a prerelease, walks the [steps to check by
   hand](../docs/hand-checks/README.md#steps-to-check-by-hand) of each piece it changes on the site,
   on both phones, so a bug found is fixed before the stable version ships
9. runs `npm run bench:package` on main at the `design-kit-vVERSION` tag, and `npm run bench:pages`
   on main once the pin move merges, since the site builds from its pin, and lands the records in a
   follow-up pull request. A record taken on a release pull request's branch would name a commit
   the squash takes off main. The README's What was measured gives figures from the site
   pages record, so it changes in the same pull request
10. reads the Status line of each [decision record](../docs/decisions/README.md) the release
    touched against the code
11. sets the date the [accessibility statement](../docs/ACCESSIBILITY.md) was last checked, and
    the version it was checked against, in its opening paragraph

The release workflow stages nothing for a version npm has already published, and passes, with its
summary saying so. It stops on a version that is staged and not yet promoted, since npm's lookup does
not show a staged version and the workflow cannot tell one staged by an earlier run from one staged
from other code.

### When a release run fails

Look first at which job failed, and at whether the package's npm page holds the version as staged. A
re-run uses the same commit, and GitHub allows one for 30 days.

- **The tag or the commit is wrong.** The tag may name a commit from before the version bump, or a
  check may have found a real fault. A re-run fails the same way. If npm holds the version as
  staged, reject it there. If the run made the release on GitHub, delete that too, since the next
  run leaves a release it finds as it is. Merge any fix, then delete the tag and push it again on
  the right commit, which starts a new run. Never move the tag of a version that is already
  promoted.
- **A check failed by chance.** Use "Re-run failed jobs". It runs that check again, then the staging
  and the GitHub release.
- **Stage on npm failed.** If npm holds the version as staged, reject it there first, since the job
  stops at a staged version and a failed job does not prove what npm holds. Then use "Re-run failed
  jobs", which stages the tarball the checks proved. The run keeps that tarball for seven days.
  After that, use "Re-run all jobs", which packs it again.
- **Only Release on GitHub failed.** Leave the staged version as it is and use "Re-run failed jobs",
  not "Re-run all jobs", which would stop at the staged version. It makes the GitHub release,
  whether or not the version is promoted yet.

## Security and accessibility

Report a security issue privately, as the [security policy](SECURITY.md) says, not in a public
issue. Report a barrier to using design-kit or its site as the [accessibility
statement](../docs/ACCESSIBILITY.md) says.
