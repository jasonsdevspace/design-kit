// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse, parseDocument } from 'yaml';

import { repositoryFiles } from './repository.mjs';

/*
 * What the workflows promise that only reading them can hold: a browser installed without the
 * system packages the runner already has, and within a time of its own, the token that can publish
 * or deploy held by no job in CI and by
 * the deploy workflow's deploy job alone, and the required Browser tests kept as a gate that passes
 * only where every browser job it waits on passed.
 */

const workflows = repositoryFiles(import.meta.url, (path) =>
    /^\.github\/workflows\/[^/]+\.ya?ml$/.test(path)
);

/** A map in a parsed workflow, such as the workflow itself, a job or a step. */
type Fields = Readonly<Record<string, unknown>>;

/** Whether a parsed value is a map. */
const isFields = (value: unknown): value is Fields =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

/** The value at a path of keys, or undefined where the path leaves the maps. */
const valueAt = (value: unknown, ...keys: readonly string[]): unknown =>
    keys.reduce<unknown>((at, key) => (isFields(at) ? at[key] : undefined), value);

/** The string at a path of keys, or an empty one where there is none. */
const textAt = (value: unknown, ...keys: readonly string[]): string => {
    const found = valueAt(value, ...keys);
    return typeof found === 'string' ? found : '';
};

/**
 * A workflow as GitHub reads it once it is parsed, so quotes, maps and lists on one line, anchors
 * and every other spelling YAML allows come to the same value, and no comment is left to be taken
 * for a key. It is read as YAML 1.2, where `on` is a key and not the boolean YAML 1.1 makes of it,
 * so a directive naming another version throws, as does any error or warning the parser gives,
 * text that holds no map, and a map without `on` or `jobs`, so a reading that finds nothing fails.
 */
const workflowOf = (text: string, where = 'the workflow'): Fields => {
    const document = parseDocument(text);
    const [problem] = [...document.errors, ...document.warnings];
    if (problem) throw new Error(`${where} does not parse: ${problem.message}`);
    if (document.directives.yaml.version !== '1.2') {
        throw new Error(`${where} is not read as YAML 1.2`);
    }
    const workflow: unknown = document.toJS();
    if (!isFields(workflow)) throw new Error(`no workflow read in ${where}`);
    for (const key of ['on', 'jobs'])
        if (!(key in workflow)) throw new Error(`${where} has no ${key}`);
    return workflow;
};

/** One job of a workflow: its id, its map, and its steps in order. */
interface Job {
    readonly id: string;
    readonly job: Fields;
    readonly steps: readonly Fields[];
}

/**
 * A workflow's jobs, each by its id with its map and its steps, read from the parsed workflow. A
 * workflow with no jobs, a job that is not a map, or steps that are not a list of maps throws.
 */
const jobsOf = (text: string, where = 'the workflow'): Job[] =>
    jobsFrom(workflowOf(text, where), where);

/** The jobs of a parsed workflow, as `jobsOf` reads them. */
const jobsFrom = (workflow: Fields, where: string): Job[] => {
    const { jobs } = workflow;
    if (!isFields(jobs) || Object.keys(jobs).length === 0) {
        throw new Error(`no jobs read in ${where}`);
    }
    return Object.entries(jobs).map(([id, job]) => {
        if (!isFields(job)) throw new Error(`job ${id} in ${where} is not a map`);
        const steps: unknown = job['steps'] ?? [];
        if (!Array.isArray(steps) || !steps.every(isFields)) {
            throw new Error(`job ${id} in ${where} has steps that are not a list of maps`);
        }
        return { id, job, steps };
    });
};

/** Every step of every job in a workflow. */
const stepsOf = (text: string, where?: string): Fields[] =>
    jobsOf(text, where).flatMap(({ steps }) => steps);

/**
 * A reading of the repository's workflows by path, made the first time a test asks for it and kept,
 * its error as well, so each file is parsed once and one that cannot be read fails each test that
 * reads it, by name, while the others run.
 */
const byPath = <T>(read: (path: string) => T) => {
    const found = new Map<string, { readonly value: T } | { readonly error: Error }>();
    return (path: string): T => {
        let entry = found.get(path);
        if (!entry) {
            try {
                entry = { value: read(path) };
            } catch (error) {
                entry = { error: error instanceof Error ? error : new Error(String(error)) };
            }
            found.set(path, entry);
        }
        if ('error' in entry) throw entry.error;
        return entry.value;
    };
};

/** The repository's workflow at a path, parsed. */
const workflowIn = byPath((path) => workflowOf(workflows.get(path) ?? '', path));

/** The jobs of the repository's workflow at a path. */
const jobsIn = byPath((path) => jobsFrom(workflowIn(path), path));

/** The job with an id in the repository's workflow at a path. */
const jobIn = (path: string, id: string): Job | undefined =>
    jobsIn(path).find((found) => found.id === id);

/** A map's keys and values but those under one key, such as a job without its steps. */
const without = (fields: Fields, key: string): Fields =>
    Object.fromEntries(Object.entries(fields).filter(([found]) => found !== key));

/**
 * Every key and every value under a part of a parsed workflow, so a check finds a word wherever the
 * workflow holds it, in a key, an input, an expression or a script.
 */
const wordsOf = (value: unknown): string[] =>
    Array.isArray(value)
        ? value.flatMap(wordsOf)
        : isFields(value)
          ? Object.entries(value).flatMap(([key, item]) => [key, ...wordsOf(item)])
          : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
            ? [String(value)]
            : [];

/** Whether any key or value under a part of a parsed workflow matches. */
const mentions = (value: unknown, pattern: RegExp): boolean =>
    wordsOf(value).some((word) => pattern.test(word));

/** Every key with its value in every map under a part of a parsed workflow. */
const entriesOf = (value: unknown): (readonly [string, unknown])[] =>
    Array.isArray(value)
        ? value.flatMap(entriesOf)
        : isFields(value)
          ? Object.entries(value).flatMap((entry) => [entry, ...entriesOf(entry[1])])
          : [];

/** The script a step runs, or an empty one. */
const runOf = (step: Fields): string => textAt(step, 'run');

/**
 * The action or workflow a step or a job uses, or an empty string, in lower case, since GitHub reads
 * owner and repository names without case, as its REST documentation says of both.
 */
const usesOf = (fields: Fields): string => textAt(fields, 'uses').toLowerCase();

/** The jobs a job needs, whether it names one or a list. */
const needsOf = (job: Fields | undefined): unknown[] => {
    const needs = job?.['needs'];
    return Array.isArray(needs) ? needs : needs === undefined ? [] : [needs];
};

/**
 * The name an `environment` value gives, on its own or as a map's name, trimmed and in lower case,
 * since GitHub compares environment names without case, or undefined where it gives none.
 */
const environmentName = (value: unknown): string | undefined => {
    const name = typeof value === 'string' ? value : valueAt(value, 'name');
    return typeof name === 'string' ? name.trim().toLowerCase() : undefined;
};

/** The environment a job runs in, as `environmentName` reads it. */
const environmentOf = (job: Fields): string | undefined => environmentName(job['environment']);

/** Whether a name is npm, or is built by an expression and so could be. */
const couldBeNpm = (name: string): boolean => name === 'npm' || name.includes('${{');

/**
 * Whether a job hands a workflow it calls an input that could name npm, which the called workflow
 * could take as its environment. A workflow of the repository's own counts only where one of its
 * environments reads that input, and a workflow of another repository counts for any such input.
 */
const handsNpm = (
    job: Fields,
    read: (path: string) => Fields | undefined = (path) =>
        workflows.has(path) ? workflowIn(path) : undefined
): boolean => {
    const given = job['with'];
    if (!('uses' in job) || !isFields(given)) return false;
    const could = Object.entries(given).filter(
        ([, value]) => typeof value === 'string' && couldBeNpm(value.trim().toLowerCase())
    );
    const uses = usesOf(job);
    const local = /^\.\/(\.github\/workflows\/[^@]+)$/.exec(uses)?.[1];
    if (local === undefined || could.length === 0) return could.length > 0;
    const called = read(local);
    if (called === undefined) return true;
    const environments = entriesOf(called)
        .filter(([key]) => key === 'environment')
        .map(([, value]) => environmentName(value) ?? '');
    return could.some(([input]) =>
        environments.some((name) =>
            [`inputs.${input}`, `inputs['${input}']`, `inputs["${input}"]`].some((form) =>
                name.replace(/\[\s+/g, '[').replace(/\s+\]/g, ']').includes(form.toLowerCase())
            )
        )
    );
};

/**
 * Whether a job names npm's environment: an `environment` key anywhere under it, its own or one it
 * hands a workflow it calls as an input, or an input it hands a workflow it calls that the called
 * workflow could take as its environment.
 */
const namesNpm = (job: Fields): boolean =>
    entriesOf(job).some(([key, value]) => {
        const name = environmentName(value);
        return key === 'environment' && name !== undefined && couldBeNpm(name);
    }) || handsNpm(job);

/** The events a workflow runs on, from its `on` as one name, a list or a map. */
const triggersOf = (text: string, where?: string): unknown[] => {
    const { on } = workflowOf(text, where);
    return typeof on === 'string'
        ? [on]
        : Array.isArray(on)
          ? on
          : isFields(on)
            ? Object.keys(on)
            : [];
};

/**
 * Whether the shell reads a quoted word the same with its quotes off: not empty, which the shell
 * passes as an empty argument, and no expansion, glob, escape, space, parenthesis, other quote,
 * operator, redirection, comment, tilde, brace or assignment inside it.
 */
const SAME_UNQUOTED = /^[^$`*?[\]\\\s'"();|&<>#~{}=]+$/;

/**
 * A script with the lines a backslash continues joined, and the quotes taken off a word they wrap
 * whole where the shell reads it the same without them, so `"npm" install \` over two lines reads
 * as `npm install`. The command patterns read a script through it.
 */
const commandText = (script: string): string =>
    script
        .replace(/\\\r?\n[ \t]*/g, ' ')
        .replace(/(["'])([^"'\s]*)\1/g, (quoted: string, _quote: string, word: string) =>
            SAME_UNQUOTED.test(word) ? word : quoted
        );

/**
 * Whether any value under a part of a parsed workflow matches a command pattern, read through
 * `commandText` or as it is written. Reading it as written keeps the check from passing what a
 * pattern on the plain text would refuse.
 */
const mentionsCommand = (value: unknown, pattern: RegExp): boolean =>
    wordsOf(value).some((word) => pattern.test(commandText(word)) || pattern.test(word));

/** A value naming an npm or npx command, which a variable could take into a script. */
const NAMED_NPM = /\b(?:npm|npx) \S/;

/**
 * npm's names for its install command, from its own command list (`lib/utils/cmd-list.js` in
 * npm/cli): the command, its shorthands, the misspellings it accepts, and the commands that install
 * and then test.
 */
const NPM_INSTALL_NAMES =
    'i|in|ins|inst|insta|instal|install|isnt|isnta|isntal|isntall|add|it|install-test|cit|sit|install-ci-test|clean-install-test';

/** The flags that make an npm install global. */
const NPM_GLOBAL = '(?:-g|--global|--location[= ]global)';

/** A global npm install, by any of its names, with the global flag before or after it. */
const NPM_INSTALL = new RegExp(
    `\\bnpm\\s+(?:${NPM_INSTALL_NAMES})\\b[^\\n]*\\s${NPM_GLOBAL}\\b|` +
        `\\bnpm\\s+(?:-\\S+\\s+)*${NPM_GLOBAL}(?:\\s+-\\S+)*\\s+(?:${NPM_INSTALL_NAMES})\\b`
);

/** The global install the plain text was read for, before npm's other names were. */
const PLAIN_NPM_INSTALL = /\bnpm install -g\b/;

/**
 * What would bring a release an npm other than the pinned one, by structure rather than by
 * spelling: any npm version spec, a configuration variable that changes where or how npm installs,
 * a change to npm's configuration, and npm run through `npm exec` or `npx`.
 */
const NPM_ELSEWHERE: readonly RegExp[] = [
    /\bnpm@/,
    /\bnpm_config_(?:global|location|prefix|ignore[-_]scripts)\b/i,
    /\bnpm\s+(?:config|c)\s+set\b|\bnpm\s+set\b/,
    /\bnpx\s+(?:-\S+\s+)*npm(?=[\s@]|$)|\bnpm\s+(?:exec|x)\b[^\n]*(?:--package[= ]npm(?=[\s@]|$)|\s--\s+npm(?=\s|$))/,
];

/**
 * The cache actions, unanchored and at any ref, so they widen what counts as a restore or a write.
 * The anchored forms a step must use, and the pin test, hold the commit.
 */
const RESTORE = /actions\/cache\/restore@/i;
const SAVE = /actions\/cache\/save@/i;

/** The action that restores and saves in one, which writes the cache as its job ends. */
const CACHE = /\bactions\/cache@/i;

/**
 * An install from the lockfile, by any of npm's names for ci in its command list
 * (`lib/utils/cmd-list.js` in npm/cli), those that test after it included, or as the plain text
 * was read for it.
 */
const INSTALL =
    /\bnpm\s+(?:ci|clean-install|ic|install-clean|isntall-clean|install-ci-test|cit|sit|clean-install-test)\b|\bnpm ci\b/;

/** Whether a step's own script installs from the lockfile, read as commands or as written. */
const installs = (step: Fields): boolean =>
    INSTALL.test(commandText(runOf(step))) || INSTALL.test(runOf(step));

/** The arguments an install from the lockfile may be given: the install scripts left out. */
const INSTALL_ARGUMENTS: readonly string[] = ['--ignore-scripts'];

/**
 * Whether a step's script is `npm ci` alone with exactly the arguments `INSTALL_ARGUMENTS` names,
 * each once, so no flag npm reads otherwise, such as an abbreviation or a later
 * `--no-ignore-scripts`, can turn the install scripts back on.
 */
const literalInstall = (run: string): boolean => {
    const [npm, ci, ...rest] = commandText(run).trim().split(/ +/);
    return (
        npm === 'npm' &&
        ci === 'ci' &&
        rest.length === INSTALL_ARGUMENTS.length &&
        INSTALL_ARGUMENTS.every((argument) => rest.includes(argument))
    );
};

/** The pinned npm install a release runs once the tarball's checksum matches. */
const PINNED_NPM = 'npm install -g --offline --ignore-scripts "$tarball"';

/**
 * What a release may not touch, whatever runs it: npm's settings, the files and paths it reads
 * them from, and the variables that choose which programs run and how.
 */
const RELEASE_REFUSED: readonly RegExp[] = [
    /npm_config_/i,
    /\.npmrc\b/,
    /\bGITHUB_(?:PATH|ENV)\b/,
    /(?:^|[\s;&|(])(?:export\s+)?(?:PATH|NODE_OPTIONS|NODE_PATH|BASH_ENV|ENV|COREPACK_\w*)\+?=/,
];

/** The flags that install a browser's system packages. */
const WITH_DEPS = /--with-deps|\binstall-deps\b/;

/**
 * A browser install, by the Playwright package or command that runs it, quoted or not, with any
 * flags between the command and `install`, or by the package's command line script, read within
 * one line, and the install as the plain text was read for it.
 */
const BROWSER_INSTALL =
    /(?:@playwright\/test|playwright(?:-core)?)['"]?(?:@[^\s'"]+['"]?)?(?:\s+-[-\w]*(?:=\S+)?)*\s+['"]?install\b|(?:@playwright\/test|playwright(?:-core)?)\/cli\.js['"]?(?:[ \t]+\S+)*?[ \t]+['"]?install\b|(?:@playwright\/test|playwright(?:-core)?)(?:@\S+)?\s+install\b/;

/** A step's or a job's keys and values but its name, which says what it does and runs nothing. */
const unnamed = (fields: Fields): Fields => without(fields, 'name');

/** A job's keys and values but its name and its steps. */
const jobAlone = (job: Fields): Fields => without(unnamed(job), 'steps');

/**
 * Whether a release may not set an environment key, which chooses which programs run and how: npm's
 * settings in any case, as npm reads them, and the shell's and Node's own.
 */
const refusedKey = (key: string): boolean =>
    /^npm_config_/i.test(key) ||
    /^(?:PATH|NODE_OPTIONS|NODE_PATH|BASH_ENV|ENV|COREPACK_\w*)$/.test(key);

/**
 * The parts of the repository's workflow at a path without their names: the workflow but its jobs,
 * each job but its steps, and each step.
 */
const partsOf = (path: string): Fields[] => [
    without(unnamed(workflowIn(path)), 'jobs'),
    ...jobsIn(path).flatMap(({ job, steps }) => [jobAlone(job), ...steps.map(unnamed)]),
];

/** Whether a step installs a browser, by the Playwright package or command it runs. */
const installsBrowser = (step: Fields) => mentionsCommand(unnamed(step), BROWSER_INSTALL);

/**
 * Whether a step uses a cache through an action's `cache` input, or is `actions/setup-node`, which
 * caches npm's downloads by itself unless `package-manager-cache` is false, as its README says.
 */
const caches = (step: Fields): boolean => {
    const cache = valueAt(step, 'with', 'cache');
    return (
        (cache !== undefined && cache !== null && cache !== '' && cache !== false) ||
        (usesOf(step).startsWith('actions/setup-node@') &&
            valueAt(step, 'with', 'package-manager-cache') !== false)
    );
};

/** Whether the step has a time limit of its own, as a key of the step and not of an input. */
const hasOwnTimeLimit = (step: Fields) => {
    const limit = step['timeout-minutes'];
    return (typeof limit === 'number' || typeof limit === 'string') && /^[1-5]$/.test(`${limit}`);
};

/**
 * Whether permissions grant what a publish or a deploy needs: `write-all`, or a map giving
 * `id-token` or `pages` write, as GitHub reads them once the workflow is parsed, so quotes, maps on
 * one line, anchors and every other spelling YAML allows come to the same value.
 */
const grantsDeploy = (permissions: unknown): boolean =>
    permissions === 'write-all' ||
    (typeof permissions === 'object' &&
        permissions !== null &&
        ['id-token', 'pages'].some(
            (scope) => (permissions as Record<string, unknown>)[scope] === 'write'
        ));

/**
 * What holds what a publish or a deploy needs in a workflow, read from the parsed workflow: the
 * workflow itself, by its own permissions, and each job by its own or by the workflow's, which
 * GitHub gives a job that sets none of its own. A workflow with no jobs, or a job that is not a map,
 * throws, so a reading that finds nothing fails.
 */
const holdingOf = (text: string, where = 'the workflow'): string[] => {
    const { permissions, jobs } = workflowOf(text, where);
    if (typeof jobs !== 'object' || jobs === null || Object.keys(jobs).length === 0) {
        throw new Error(`no jobs read in ${where}`);
    }
    const inherited = grantsDeploy(permissions);
    return [
        ...(inherited ? ['the workflow'] : []),
        ...Object.entries(jobs).flatMap(([id, job]: [string, unknown]) => {
            if (typeof job !== 'object' || job === null) {
                throw new Error(`job ${id} in ${where} is not a map`);
            }
            const own = 'permissions' in job;
            const holds = own ? grantsDeploy(job.permissions) : inherited;
            return holds ? [id] : [];
        }),
    ];
};

/**
 * What keeps CI's Browser tests from standing for every browser job in Chromium: the gate missing,
 * renamed or skipped where a job it needs fails, a job that runs Chromium's or the site's tests
 * left out of its needs, or a step that does not hold every needed job's result to success.
 */
const gateProblems = (text: string): string[] => {
    const jobs = jobsOf(text);
    const gate = jobs.find(({ id }) => id === 'browser')?.job;
    if (!gate) return ['no browser job'];
    const problems: string[] = [];
    if (gate['name'] !== 'Browser tests') problems.push('not named Browser tests');
    if (gate['if'] !== 'always()') problems.push('not run whatever its needs did');
    const needs = needsOf(gate);
    for (const { id, job } of jobs)
        if (
            id !== 'browser' &&
            mentions(job, /--project chromium|playwright test packages\/site/) &&
            !needs.includes(id)
        )
            problems.push(`does not need ${id}`);
    if (!mentions(gate, /\$\{\{ join\(needs\.\*\.result, ' '\) \}\}/))
        problems.push("does not read every needed job's result");
    if (!mentions(gate, /\[ "\$result" = success \] \|\| exit 1/))
        problems.push('does not hold each result to success');
    return problems;
};

/** The shell's own words and the commands a job holding a token may run. */
const ALLOWED = new Set([
    'git',
    'gh',
    'echo',
    'cp',
    'exit',
    '[',
    'test',
    'true',
    'if',
    'then',
    'else',
    'elif',
    'fi',
    'for',
    'do',
    'done',
]);

/** Words an allowed command may not be given, since with them it runs anything. */
const ESCAPES = /^(?:git\s+(?:-c\b|.*\balias\b)|gh\s+(?:extension|alias)\b)/;

/**
 * Each command a script runs, from its first word, those in a `$()`, a process substitution or
 * after a single `&` among them, with the assignments before a command left off.
 */
const commandsOf = (script: string): string[] =>
    script
        .replace(/\\\n\s*/g, ' ')
        .split(/&&|\|\||;|\||&|\$\(|[<>]\(|`|\n/)
        .map((command) =>
            command
                .trim()
                .replace(/^(?:(?:if|then|else|elif|do|!)\s+)+/, '')
                .replace(/^(?:[A-Za-z_]\w*=(?:"[^"]*"|'[^']*'|\S*)\s*)+/, '')
                .trim()
        )
        .filter((command) => command !== '' && !command.startsWith('#'));

/**
 * What a job runs beyond what `ALLOWED` names, read from the parsed job: the first word of each
 * command in its `run` scripts that is not allowed or is given a word that lets it run anything,
 * each action of the repository's own it uses, any script it hands `actions/github-script`, any
 * shell it names, and any write to the environment or the path later steps run with. A key is read
 * wherever it sits in the job, a job's defaults and an action's inputs included.
 */
const straysOf = (job: unknown, repository = 'jasonsdevspace/design-kit'): string[] =>
    entriesOf(job).flatMap(([key, value]) => {
        const text =
            typeof value === 'string'
                ? value
                : typeof value === 'number' || typeof value === 'boolean'
                  ? String(value)
                  : undefined;
        if (text === undefined) return [];
        // A script given to `actions/github-script` runs with the token too. Owner and repository
        // names are read without case, as GitHub reads them.
        if (key === 'uses') {
            const uses = text.toLowerCase();
            return uses.startsWith('.') ||
                uses.startsWith(`${repository.toLowerCase()}/`) ||
                uses.startsWith('actions/github-script@')
                ? [text]
                : [];
        }
        if (key === 'script') return ['script'];
        if (key === 'shell') return [`shell: ${text.trim().split(/\s+/)[0] ?? ''}`];
        if (key !== 'run') return [];
        const written = /\$\{?GITHUB_(?:ENV|PATH)\b/.test(text)
            ? ['GITHUB_ENV or GITHUB_PATH']
            : [];
        return [
            ...written,
            ...commandsOf(text).flatMap((command) => {
                const first = command.split(/\s+/)[0] ?? '';
                return !ALLOWED.has(first) || ESCAPES.test(command) ? [first] : [];
            }),
        ];
    });

/**
 * What a job in the repository's workflow at a path runs beyond what `ALLOWED` names, the
 * workflow's own defaults included, since GitHub gives them to every job.
 */
const straysIn = (path: string, job: Fields): string[] =>
    straysOf([workflowIn(path)['defaults'], job]);

/** Whether a job takes a token from an app, which can push and open pull requests. */
const takesAppToken = (job: Fields) => mentions(job, /actions\/create-github-app-token@/i);

/**
 * Every `run` value in a workflow, and every `script` input, which an `actions/github-script` step
 * runs, read from the parsed workflow, so a test can read what reaches a shell or a script and
 * nothing else.
 */
const runsIn = (text: string, where?: string): string[] =>
    entriesOf(workflowOf(text, where)).flatMap(([key, value]) =>
        (key === 'run' || key === 'script') && typeof value === 'string' ? [value] : []
    );

/** Pull request or event text pasted into an expression, which reaches a script as code. */
const PASTED = /\$\{\{(?:(?!\}\})[\s\S])*?\bgithub\.(?:event\b|head_ref)/;

/** Whether a workflow runs on a trigger that hands a pull request a privileged token. */
const runsPrivileged = (text: string, where?: string) =>
    triggersOf(text, where).some(
        (trigger) => trigger === 'pull_request_target' || trigger === 'workflow_run'
    );

describe('the workflows', () => {
    it('install a browser without the system packages the runner already has', () => {
        // The packages come from Ubuntu's mirror, which has been slow enough to run a job out
        // of time before its tests began. The flag is refused anywhere in a workflow, so one
        // handed to a step through a matrix or an environment variable fails too.
        expect([...workflows.keys()].filter((path) => mentions(partsOf(path), WITH_DEPS))).toEqual(
            []
        );
    });

    it('give each browser install a time limit of its own', () => {
        const installs = [...workflows.keys()].flatMap((path) =>
            jobsIn(path).flatMap(({ steps }) => steps.filter(installsBrowser))
        );
        expect(installs.length).toBeGreaterThan(0);
        expect(installs.filter((step) => !hasOwnTimeLimit(step))).toEqual([]);
        // An install named outside a step, in a matrix, an environment or defaults, could reach a
        // step that has no time limit, so it sits in a step alone.
        const outside = [...workflows.keys()].flatMap((path) => [
            ...(mentionsCommand(without(unnamed(workflowIn(path)), 'jobs'), BROWSER_INSTALL)
                ? [path]
                : []),
            ...jobsIn(path)
                .filter(({ job }) => mentionsCommand(jobAlone(job), BROWSER_INSTALL))
                .map(({ id }) => `${path} ${id}`),
        ]);
        expect(outside).toEqual([]);
    });

    // A workflow that can publish to npm, by the environment npm's trusted publisher is registered
    // against. Its publishing job holds the token trusted publishing issues, so what it installs is
    // what a release trusts most, and every such workflow is held to the same rules.
    const releases = () =>
        [...workflows.keys()].filter((path) => jobsIn(path).some(({ job }) => namesNpm(job)));

    // The kit releases through the one workflow, from its own tag.
    const RELEASE = '.github/workflows/release.yml';
    const PACKAGES = ['design-kit'] as const;
    const releaseJob = (id: string) => jobIn(RELEASE, id);

    it("publish to npm from one workflow, from the kit's tag", () => {
        expect(releases()).toEqual([RELEASE]);
        const tags = valueAt(workflowIn(RELEASE), 'on', 'push', 'tags');
        for (const name of PACKAGES) expect(tags).toEqual(expect.arrayContaining([`${name}-v*`]));
    });

    it('use no cache in any workflow that publishes to npm', () => {
        // Nor in any of its jobs, but the checks it calls, which read the cache alone.
        const found = releases();
        expect(found.filter((path) => workflowIn(path)['cache-mode'] !== 'none')).toEqual([]);
        expect(
            found.flatMap((path) =>
                jobsIn(path)
                    .filter(({ job }) => job['uses'] !== './.github/workflows/ci.yml')
                    .filter(
                        ({ job, steps }) =>
                            entriesOf(job).some(
                                ([key, value]) => key === 'cache-mode' && value !== 'none'
                            ) ||
                            mentions(job, RESTORE) ||
                            mentions(job, SAVE) ||
                            mentions(job, CACHE) ||
                            mentions(job, /cache-hit/) ||
                            steps.some(caches)
                    )
                    .map(({ id }) => `${path} ${id}`)
            )
        ).toEqual([]);
    });

    it('publish the tarball CI packed, from its artifact and the checksum the oldest Node check reported', () => {
        const carries = (action: string) => (step: Fields) =>
            usesOf(step).startsWith(`actions/${action}@`) &&
            valueAt(step, 'with', 'name') === 'design-kit-package';
        const publish = releaseJob('publish');
        expect(publish?.steps.some(carries('download-artifact'))).toBe(true);
        expect(valueAt(publish?.job, 'env', 'SHA256')).toBe(
            '${{ needs.checks.outputs.package-sha256 }}'
        );
        const ci = '.github/workflows/ci.yml';
        expect(jobIn(ci, 'floor')?.steps.some(carries('upload-artifact'))).toBe(true);
        expect(
            valueAt(workflowIn(ci), 'on', 'workflow_call', 'outputs', 'package-sha256', 'value')
        ).toBe('${{ jobs.floor.outputs.sha256 }}');
    });

    it('record only a stable release, and open the records only once they are recorded', () => {
        expect(releaseJob('records')?.job['if']).toBe("needs.agree.outputs.prerelease != 'true'");
        const opening = releaseJob('records-pull-request')?.job;
        expect(needsOf(opening)).toEqual(['agree', 'records']);
        expect(opening?.['if']).toBe("needs.records.result == 'success'");
    });

    it('stop a release while a change file is left beside its package', () => {
        for (const name of PACKAGES)
            expect(
                existsSync(new URL(`../packages/${name}/changes/README.md`, import.meta.url)),
                name
            ).toBe(true);
        const scripts = (releaseJob('agree')?.steps ?? []).map(runOf);
        expect(scripts).toContainEqual(expect.stringMatching(/^dir=packages\/design-kit\s*$/m));
        expect(scripts).toContainEqual(
            expect.stringMatching(
                /left=\$\(find "\$dir\/changes" ! -type d ! -path "\$dir\/changes\/README\.md"\)\n\s*if \[ -n "\$left" \]; then\n(?:\s+echo[^\n]*\n)+\s+exit 1\n/
            )
        );
    });

    it('install npm where a release publishes only from a tarball held to a pinned checksum', () => {
        const found = releases();
        // A step that names a global install anywhere, read as commands or as written, in an
        // environment variable its script runs included, is held to the pinned form below.
        const installsNpm = (step: Fields) =>
            mentionsCommand(unnamed(step), NPM_INSTALL) ||
            mentions(unnamed(step), PLAIN_NPM_INSTALL);
        for (const path of found)
            expect(stepsOf(workflows.get(path) ?? '', path).some(installsNpm), path).toBe(true);
        expect(
            found.flatMap((path) => [
                ...(mentionsCommand(without(unnamed(workflowIn(path)), 'jobs'), NPM_INSTALL)
                    ? [path]
                    : []),
                ...jobsIn(path)
                    .filter(({ job }) => mentionsCommand(jobAlone(job), NPM_INSTALL))
                    .map(({ id }) => `${path} ${id}`),
            ])
        ).toEqual([]);
        // Nothing in a release may bring it an npm but the pinned one.
        expect(
            found.flatMap((path) =>
                NPM_ELSEWHERE.filter((pattern) => mentionsCommand(partsOf(path), pattern)).map(
                    (pattern) => `${path} ${pattern.source}`
                )
            )
        ).toEqual([]);
        // Nor may a release name an npm command anywhere but a step's own script, from where a
        // variable could take it into one.
        expect(
            found.filter((path) =>
                mentionsCommand(
                    partsOf(path).map((part) => without(part, 'run')),
                    NAMED_NPM
                )
            )
        ).toEqual([]);
        // Nor may anything in a release change npm's settings or which programs run, or run a
        // script through a shell other than bash, which the checks here read scripts as.
        expect(
            found.flatMap((path) => [
                ...RELEASE_REFUSED.filter((pattern) => mentions(partsOf(path), pattern)).map(
                    (pattern) => `${path} ${pattern.source}`
                ),
                ...entriesOf(partsOf(path))
                    .filter(([key]) => refusedKey(key))
                    .map(([key]) => `${path} ${key}`),
                ...entriesOf(partsOf(path))
                    .filter(
                        ([key, value]) =>
                            key === 'shell' &&
                            !(typeof value === 'string' && /^bash(?:\s|$)/.test(value.trim()))
                    )
                    .map(([, value]) => `${path} shell: ${String(value)}`),
            ])
        ).toEqual([]);
        const installs = found.flatMap((path) =>
            stepsOf(workflows.get(path) ?? '', path).filter(installsNpm)
        );
        expect(installs.length).toBeGreaterThan(0);
        // The digest is compared with the pin, and a mismatch stops the step, before the install.
        const COMPARED = /if \[ "\$got" != "\$NPM_INTEGRITY" \]; then\n\s+echo[^\n]*\n\s+exit 1\n/;
        for (const step of installs) {
            expect(valueAt(step, 'env', 'NPM_INTEGRITY')).toMatch(/^sha512-[A-Za-z0-9+/]+=*$/);
            expect(mentionsCommand(without(unnamed(step), 'run'), NPM_INSTALL)).toBe(false);
            const written = runOf(step);
            const text = commandText(written);
            const compared = text.search(COMPARED);
            expect(text.indexOf('openssl dgst -sha512')).toBeGreaterThan(-1);
            expect(compared).toBeGreaterThan(text.indexOf('openssl dgst -sha512'));
            // Every global install the script runs is the pinned one, after the comparison.
            const lines = text.split('\n');
            const global = lines.flatMap((line, index) =>
                NPM_INSTALL.test(line) || PLAIN_NPM_INSTALL.test(line)
                    ? [{ line: line.trim(), index }]
                    : []
            );
            expect(global.length).toBeGreaterThan(0);
            const at = (index: number) =>
                lines.slice(0, index).reduce((sum, line) => sum + line.length + 1, 0);
            for (const { line, index } of global) {
                expect(line).toBe(PINNED_NPM);
                expect(at(index)).toBeGreaterThan(compared);
            }
            expect(text).not.toMatch(/\bnpm@/);
            // The same, read in the script as written.
            const plainCompared = written.search(COMPARED);
            expect(plainCompared).toBeGreaterThan(written.indexOf('openssl dgst -sha512'));
            expect(written.indexOf('npm install -g')).toBeGreaterThan(plainCompared);
            expect(written).toMatch(/npm install -g --offline --ignore-scripts "\$tarball"/);
            expect(written).not.toMatch(/npm install -g[^\n]*\bnpm@/);
            expect(written).not.toMatch(/\bnpm@/);
        }
    });

    it("find a global npm install by any of npm's names for it, and npm from elsewhere", () => {
        for (const run of [
            'npm install -g npm@latest',
            'npm i -g npm',
            'npm in -g npm',
            'npm isntall --global npm',
            'npm add --location=global npm',
            'npm install --location global npm',
            'npm -g i npm',
            'npm --global --offline install npm',
        ])
            expect(NPM_INSTALL.test(run), run).toBe(true);
        for (const run of [
            'npm install',
            'npm ci --ignore-scripts',
            'npm init -g',
            'npm --version',
        ])
            expect(NPM_INSTALL.test(run), run).toBe(false);
        for (const run of [
            'npm install \\\n    --global npm',
            '"npm" install -g npm',
            "npm 'it' -g npm",
        ])
            expect(NPM_INSTALL.test(commandText(run)), run).toBe(true);
        // A quoted word with an expansion in it keeps its quotes, since the shell reads it
        // differently without them.
        expect(commandText('npm install -g --offline --ignore-scripts "$tarball"')).toBe(
            PINNED_NPM
        );
        expect(commandText(`${PINNED_NPM} ""`).trim()).not.toBe(PINNED_NPM);
        expect(commandText("npm ci ''")).toBe("npm ci ''");
        expect(commandText('npm "a;b" "x=y" "~"')).toBe('npm "a;b" "x=y" "~"');
        expect(commandText('npm install -g --offline --ignore-scripts $tarball')).not.toBe(
            PINNED_NPM
        );
        expect(commandText('if [ "$got" != "$NPM_INTEGRITY" ]')).toBe(
            'if [ "$got" != "$NPM_INTEGRITY" ]'
        );
        for (const text of [
            'NPM_CONFIG_GLOBAL=true npm i npm',
            'npm_config_location',
            'NPM_CONFIG_PREFIX',
            'npm_config_ignore_scripts',
            'corepack prepare npm@11 --activate',
            'npx -y npm@11 publish',
            'npx npm publish',
            'npm config set location global',
            'npm c set prefix /tmp',
            'npm exec --package=npm -- npm publish',
            'npm x -- npm publish',
            'npm install npm@11 && ./node_modules/.bin/npm publish',
        ])
            expect(
                NPM_ELSEWHERE.some((pattern) => pattern.test(commandText(text))),
                text
            ).toBe(true);
        for (const text of ['npx npm-check', 'npm config get prefix', 'npm view x version'])
            expect(
                NPM_ELSEWHERE.some((pattern) => pattern.test(commandText(text))),
                text
            ).toBe(false);
    });

    it('grant only read access to the repository by default, in every workflow', () => {
        const readOnly = (permissions: unknown) =>
            isFields(permissions) &&
            Object.keys(permissions).length === 1 &&
            permissions['contents'] === 'read';
        expect(
            [...workflows.keys()].filter((path) => !readOnly(workflowIn(path)['permissions']))
        ).toEqual([]);
    });

    it('pin every action to a full commit, in every workflow', () => {
        const usesIn = (path: string) =>
            entriesOf(workflowIn(path)).flatMap(([key, value]) =>
                key === 'uses' && typeof value === 'string' ? [value] : []
            );
        const unpinned = [...workflows.keys()].flatMap((path) =>
            usesIn(path)
                .filter((use) => !use.startsWith('./') && !/@[0-9a-f]{40}$/.test(use))
                .map((use) => `${path} ${use}`)
        );
        expect(unpinned).toEqual([]);
        for (const path of ['.github/workflows/message.yml', '.github/workflows/release.yml'])
            expect(usesIn(path), path).toContainEqual(expect.stringMatching(/@[0-9a-f]{40}$/));
    });

    it('check out without keeping the token in the repository, in every workflow', () => {
        const checksOut = (step: Fields) => usesOf(step).startsWith('actions/checkout@');
        const keeping = [...workflows].flatMap(([path, text]) =>
            stepsOf(text, path)
                .filter(checksOut)
                .filter((step) => valueAt(step, 'with', 'persist-credentials') !== false)
                .map(() => path)
        );
        expect(keeping).toEqual([]);
        expect(jobsIn('.github/workflows/ci.yml').some(({ steps }) => steps.some(checksOut))).toBe(
            true
        );
    });

    it('publish a kit that runs no script of its own when it is installed', () => {
        const manifest: unknown = JSON.parse(
            readFileSync(new URL('../packages/design-kit/package.json', import.meta.url), 'utf8')
        );
        const scripts =
            typeof manifest === 'object' && manifest !== null && 'scripts' in manifest
                ? Object.keys(manifest.scripts ?? {})
                : [];
        expect(scripts.filter((name) => /^(?:pre|post)?install$/.test(name))).toEqual([]);
    });

    it('give the token that can publish or deploy to no job in CI, and to the deploy job alone where the site deploys', () => {
        // Called from a release, every job in CI runs as the release, so any of them holding the
        // token and naming the npm environment could publish to npm as the release does, and a
        // caller has to grant whatever a job in it asks for. The workflow's own permissions would
        // give it to every job, as write-all would give it to a job.
        const holdingIn = (path: string) => holdingOf(workflows.get(path) ?? '', path);
        expect(holdingIn('.github/workflows/ci.yml')).toEqual([]);
        expect(holdingIn(DEPLOY)).toEqual(['deploy']);
    });

    it("read a grant in every form GitHub takes, and a job without permissions of its own as holding the workflow's", () => {
        const workflow = (top: string, job: string) =>
            `on: push\n${top}jobs:\n    one:\n${job}        runs-on: ubuntu-latest\n`;
        const own = (lines: string) => workflow('', `        permissions:\n${lines}`);
        expect(holdingOf(own("            id-token: 'write'\n"))).toEqual(['one']);
        expect(holdingOf(own('            "pages": "write"\n'))).toEqual(['one']);
        expect(
            holdingOf(workflow('', '        permissions: { contents: read, id-token: write }\n'))
        ).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions: write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', "        permissions: 'write-all'\n"))).toEqual(['one']);
        expect(holdingOf(workflow('permissions:\n    pages: write\n', ''))).toEqual([
            'the workflow',
            'one',
        ]);
        expect(holdingOf(workflow('permissions: write-all\n', ''))).toEqual([
            'the workflow',
            'one',
        ]);
        expect(
            holdingOf(workflow('permissions: write-all\n', '        permissions: {}\n'))
        ).toEqual(['the workflow']);
        expect(holdingOf(own('            id-token: read\n            pages: none\n'))).toEqual([]);
        expect(holdingOf(workflow('', '        permissions: read-all\n'))).toEqual([]);
        expect(holdingOf(own('            contents: read  # pages: write\n'))).toEqual([]);
        expect(holdingOf(own('            id-token: write #publish\n'))).toEqual(['one']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n      permissions:\n        pages: write\n      runs-on: x\n'
            )
        ).toEqual(['one']);
        expect(holdingOf(workflow('', '        "permissions": write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions : write-all\n'))).toEqual(['one']);
        expect(holdingOf(workflow('', '        permissions: >-\n            write-all\n'))).toEqual(
            ['one']
        );
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        runs-on: x\n    two: { runs-on: x, permissions: write-all }\n'
            )
        ).toEqual(['two']);
        expect(
            holdingOf(
                "on: push\njobs:\n    one:\n        runs-on: x\n    'two':\n        permissions:\n            pages: write\n"
            )
        ).toEqual(['two']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        permissions: &grant\n            pages: write\n    two:\n        permissions: *grant\n'
            )
        ).toEqual(['one', 'two']);
        expect(
            holdingOf(
                'on: push\njobs:\n    one:\n        runs-on: x\npermissions:\n    id-token: write\n'
            )
        ).toEqual(['the workflow', 'one']);
        expect(holdingOf('on: push\njobs:\n  one:\n    permissions: write-all\n')).toEqual(['one']);
        expect(() => holdingOf('on: push\njobs: {}\n')).toThrow();
        expect(() => holdingOf('')).toThrow();
        expect(() => holdingOf('on: push\njobs:\n    one: x\n')).toThrow();
    });

    it("run only git, gh and the shell's own words in a job that holds a token that can write", () => {
        // A token from an app can push and open pull requests, so the job that takes one runs no
        // command but those it needs, rather than none of a list of runners, so a script, a package
        // or an action of the repository's own, which a dependency's code or a change on a branch
        // could reach it through, fails here whatever runs it.
        const holding = [...workflows.keys()].flatMap((path) =>
            jobsIn(path)
                .filter(({ job }) => takesAppToken(job))
                .map(({ id, job }) => ({ job: `${path} ${id}`, strays: straysIn(path, job) }))
        );
        expect(holding.map(({ job }) => job)).toEqual(
            expect.arrayContaining([
                '.github/workflows/release.yml records-pull-request',
                '.github/workflows/site-pages.yml record-pull-request',
            ])
        );
        expect(holding.filter(({ strays }) => strays.length > 0)).toEqual([]);
        // An artifact the build job made lands apart from the checkout, so none of its files, such
        // as a git setting, reaches the folder git runs in but those the job copies in by name.
        const landing = [...workflows.keys()].flatMap((path) =>
            jobsIn(path)
                .filter(({ job }) => takesAppToken(job))
                .flatMap(({ id, steps }) =>
                    steps
                        .filter((step) => mentions(unnamed(step), /actions\/download-artifact@/))
                        .filter(
                            (step) =>
                                !/^\$\{\{\s*runner\.temp\s*\}\}\//.test(
                                    textAt(step, 'with', 'path')
                                )
                        )
                        .map(() => `${path} ${id}`)
                )
        );
        expect(landing).toEqual([]);
        const stray = (step: string) => straysOf(parse(`steps:\n    - ${step}\n`));
        expect(stray('run: npx something')).toEqual(['npx']);
        expect(stray('run: ./scripts/release.sh')).toEqual(['./scripts/release.sh']);
        expect(stray('run: .github/scripts/x.sh')).toEqual(['.github/scripts/x.sh']);
        expect(stray('run: source x.sh')).toEqual(['source']);
        expect(stray('run: . x.sh')).toEqual(['.']);
        expect(stray('run: NODE_OPTIONS=x npm ci')).toEqual(['npm']);
        expect(stray('run: git status & npm ci')).toEqual(['npm']);
        expect(stray('run: echo <(npm ci)')).toEqual(['npm']);
        expect(stray("run: git -c alias.x='!npm ci' x")).toEqual(['git']);
        expect(stray('run: gh extension install x')).toEqual(['gh']);
        expect(stray('run: echo "$PWD/scripts" >> "$GITHUB_PATH"')).toEqual([
            'GITHUB_ENV or GITHUB_PATH',
        ]);
        expect(stray('uses: ./.github/actions/x')).toEqual(['./.github/actions/x']);
        expect(stray("uses: './.github/actions/x'")).toEqual(['./.github/actions/x']);
        expect(stray('uses: jasonsdevspace/design-kit/.github/actions/x@main')).toEqual([
            'jasonsdevspace/design-kit/.github/actions/x@main',
        ]);
        expect(stray('run: echo hi\n      shell: node {0}')).toEqual(['shell: node']);
        expect(straysOf(parse('defaults:\n    run:\n        shell: python\n'))).toEqual([
            'shell: python',
        ]);
        expect(stray('{ name: Build, run: npm run build }')).toEqual(['npm']);
        expect(stray('uses: actions/github-script@v8')).toEqual(['actions/github-script@v8']);
        expect(stray('uses: JasonsDevSpace/Design-Kit/.github/actions/x@main')).toEqual([
            'JasonsDevSpace/Design-Kit/.github/actions/x@main',
        ]);
        expect(stray('uses: Actions/GitHub-Script@v8')).toEqual(['Actions/GitHub-Script@v8']);
        expect(
            stray('uses: someone/script@v1\n      with:\n          script: core.info(1)')
        ).toEqual(['script']);
        const job = parse('steps:\n    - run: git status\n') as Fields;
        expect(
            straysOf([
                valueAt(parse('defaults:\n    run:\n        shell: python\n'), 'defaults'),
                job,
            ])
        ).toEqual(['shell: python']);
        expect(stray('run: |-\n          gh pr list')).toEqual([]);
        expect(stray('run: |\n          open="$(gh pr list)"\n          git push')).toEqual([]);
    });

    it('name no secret but in a job that holds the records token, and none for a whole workflow', () => {
        // A secret named in a job is sent to that job's runner, where any code the job runs can
        // read it, so only the jobs that run nothing but git and gh name one, and a secret named
        // outside the jobs, which every job would take, is refused outright.
        // A workflow whose jobs cannot be read fails here naming its path, as jobsIn throws.
        const naming = [...workflows.keys()].flatMap((path) => {
            const jobs = jobsIn(path);
            return [
                ...(mentions(without(workflowIn(path), 'jobs'), /\bsecrets\b/)
                    ? [`${path} outside its jobs`]
                    : []),
                ...jobs
                    .filter(({ job }) => mentions(job, /\bsecrets\b(?!\.GITHUB_TOKEN\b)/))
                    .filter(({ job }) => !takesAppToken(job) || straysIn(path, job).length > 0)
                    .map(({ id }) => `${path} ${id}`),
            ];
        });
        expect(naming).toEqual([]);
    });

    // Ubuntu, but for CI's jobs that draw in WebKit, on a Mac, where it needs no system packages,
    // and the job that keeps their installed dependencies. Firefox starts on what the Ubuntu image
    // has, which leaves the Mac runners an account may use at once to WebKit's shards.
    it('run every job on a named image, with a name and a time limit of its own', () => {
        const unready = [...workflows.keys()].flatMap((path) =>
            jobsIn(path)
                // A job that calls another workflow takes the image and the time limits of the
                // jobs in it.
                .filter(({ job }) => !('uses' in job))
                .filter(
                    ({ id, job }) =>
                        typeof job['name'] !== 'string' ||
                        !/\S/.test(job['name']) ||
                        !Number.isInteger(job['timeout-minutes']) ||
                        job['runs-on'] !==
                            ((path === '.github/workflows/ci.yml' && id === 'webkit') ||
                            (path === '.github/workflows/dependencies.yml' &&
                                id === 'dependencies-mac')
                                ? 'macos-26'
                                : 'ubuntu-26.04')
                )
                .map(({ id }) => `${path} ${id}`)
        );
        expect([...workflows.keys()].length).toBeGreaterThan(0);
        expect(unready).toEqual([]);
    });

    it('keep the required Browser tests as a gate on every browser job in Chromium', () => {
        expect(gateProblems(workflows.get('.github/workflows/ci.yml') ?? '')).toEqual([]);
    });

    // WebKit and Firefox run the specs slower than Chromium, so each takes more shards to end well
    // inside a job's time limit. Each job reads how many from the strategy's total, for
    // its name as for what it runs, so the matrix's list is the one place the number is set.
    it('run WebKit and Firefox in more shards than Chromium, each counted from its matrix alone', () => {
        const jobs = jobsIn('.github/workflows/ci.yml');
        const jobOf = (engine: string) => jobs.find(({ id }) => id === engine);
        const shardsOf = (engine: string) => {
            const shards = valueAt(jobOf(engine)?.job, 'strategy', 'matrix', 'shard');
            return Array.isArray(shards) ? shards.map((shard) => Number(shard)) : [];
        };
        const chromium = shardsOf('chromium');
        expect(chromium.length).toBeGreaterThan(0);
        for (const engine of ['chromium', 'webkit', 'firefox']) {
            const { job, steps }: Job = jobOf(engine) ?? { id: engine, job: {}, steps: [] };
            const shards = shardsOf(engine);
            expect(shards, engine).toEqual(shards.map((_, index) => index + 1));
            if (engine !== 'chromium')
                expect(shards.length, engine).toBeGreaterThan(chromium.length);
            expect(job['name'], engine).toMatch(
                /shard \$\{\{ matrix\.shard \}\} of \$\{\{ strategy\.job-total \}\}$/
            );
            expect(
                [job, ...steps].some(
                    (fields) => valueAt(fields, 'env', 'SHARDS') === '${{ strategy.job-total }}'
                ),
                engine
            ).toBe(true);
            expect(wordsOf(job), engine).toContainEqual(
                expect.stringContaining(`--project ${engine} --shard "$SHARD/$SHARDS"`)
            );
        }
    });

    // The dependencies workflow alone writes the cache of installed dependencies, on a push to main
    // alone, and its jobs run nothing but the install. Every CI job reads it and installs afresh on
    // a miss, the jobs that build what is published or deployed always install afresh, and a
    // release reads it only in the checks it calls, which ask for no more than that, so the run
    // starts.
    describe('the cache of installed dependencies', () => {
        const CI = '.github/workflows/ci.yml';
        const WRITER = '.github/workflows/dependencies.yml';
        const WRITERS = ['dependencies', 'dependencies-mac'];
        const FRESH = ['floor'];
        const KEY =
            /^deps-\$\{\{ runner\.os \}\}-\$\{\{ runner\.arch \}\}-node-\$\{\{ steps\.node\.outputs\.node-version \}\}-\$\{\{ hashFiles\('package-lock\.json'\) \}\}$/;
        const PATHS = 'node_modules\npackages/*/node_modules\n';
        const RESTORE_USES = /^actions\/cache\/restore@[0-9a-f]{40}$/;
        const SAVE_USES = /^actions\/cache\/save@[0-9a-f]{40}$/;
        const ON_A_MISS =
            /^(?:steps\.deps\.outputs\.cache-hit != 'true'|\$\{\{\s*steps\.deps\.outputs\.cache-hit != 'true'\s*\}\})$/;
        const WRITES = /^write\b/;
        const writes = (mode: unknown) => typeof mode === 'string' && WRITES.test(mode);
        const restores = (step: Fields) => RESTORE_USES.test(usesOf(step));
        const saves = (step: Fields) => SAVE_USES.test(usesOf(step));
        // A step's `cache` input saves as well as restores, where the workflow and job let it.
        const mayWrite = (path: string, job: Fields) => {
            const mode = job['cache-mode'] ?? workflowIn(path)['cache-mode'];
            return mode !== 'read' && mode !== 'none';
        };
        // An install named outside a step's own script, which a variable could hand it.
        const namesInstallElsewhere = ({ job, steps }: Job) =>
            mentionsCommand(jobAlone(job), INSTALL) ||
            steps.some((step) => mentionsCommand(without(unnamed(step), 'run'), INSTALL));

        it('reads it in CI and on the site pages, and in a release only in the checks it calls', () => {
            expect(workflowIn(CI)['cache-mode']).toBe('read');
            // A called workflow that asks for more than its caller allows never starts.
            expect(
                entriesOf(workflowIn(CI)).filter(
                    ([key, value]) => key === 'cache-mode' && writes(value)
                )
            ).toEqual([]);
            expect(workflowIn('.github/workflows/site-pages.yml')['cache-mode']).toBe('read');
            expect(workflowIn(DEPLOY)['cache-mode']).toBe('read');
            const found = releases();
            expect(found.length).toBe(1);
            for (const path of found) {
                expect(workflowIn(path)['cache-mode'], path).toBe('none');
                const checks = jobsIn(path).find(
                    ({ job }) => job['uses'] === './.github/workflows/ci.yml'
                );
                expect(checks?.job['cache-mode'], path).toBe('read');
            }
        });

        it('writes it from the dependencies workflow alone, on a push to main, straight after the install', () => {
            const writing = [...workflows.keys()].flatMap((path) =>
                writes(workflowIn(path)['cache-mode'])
                    ? jobsIn(path).map(({ id }) => `${path} ${id}`)
                    : jobsIn(path)
                          .filter(
                              ({ job, steps }) =>
                                  writes(job['cache-mode']) ||
                                  mentions(job, SAVE) ||
                                  mentions(job, CACHE) ||
                                  (mayWrite(path, job) && steps.some(caches))
                          )
                          .map(({ id }) => `${path} ${id}`)
            );
            expect(writing.sort()).toEqual(WRITERS.map((id) => `${WRITER} ${id}`).sort());
            expect(workflowIn(WRITER)['on']).toEqual({ push: { branches: ['main'] } });
            for (const id of WRITERS) {
                const found = jobIn(WRITER, id);
                const steps = found?.steps ?? [];
                expect(found !== undefined && namesInstallElsewhere(found), id).toBe(false);
                const install = steps.findIndex(installs);
                const save = steps[steps.findIndex(saves)];
                expect(literalInstall(runOf(steps[install] ?? {})), id).toBe(true);
                expect(install, id).toBeGreaterThan(steps.findIndex(restores));
                expect(steps.findIndex(saves), id).toBe(install + 1);
                expect(valueAt(save, 'with', 'key'), id).toBe(
                    '${{ steps.deps.outputs.cache-primary-key }}'
                );
                expect(valueAt(save, 'with', 'path'), id).toBe(PATHS);
                expect(textAt(steps[steps.findIndex(restores)], 'with', 'key'), id).toMatch(KEY);
                // Nothing but the install runs in it.
                expect(
                    steps.filter((step) => entriesOf(step).some(([key]) => key === 'run')),
                    id
                ).toHaveLength(1);
            }
        });

        it('restores it before each other install, keyed on the system, Node and the lockfile, and installs only on a miss', () => {
            const jobs = jobsIn(CI);
            const unready = jobs
                .filter(
                    (found) =>
                        (found.steps.some(installs) || namesInstallElsewhere(found)) &&
                        !FRESH.includes(found.id)
                )
                .flatMap((found) => {
                    const { id, steps } = found;
                    const problems: string[] = [];
                    if (namesInstallElsewhere(found))
                        problems.push("names npm ci outside a step's own script");
                    if (
                        steps.find((step) => usesOf(step).startsWith('actions/setup-node@'))?.[
                            'id'
                        ] !== 'node'
                    )
                        problems.push('names no Node version for its key');
                    const at = steps.flatMap((step, index) => (installs(step) ? [index] : []));
                    // Each install, not only the first, follows a restore and runs only on a miss.
                    for (const install of at) {
                        const restore = steps.slice(0, install).findLastIndex(restores);
                        if (restore < 0) problems.push('restores nothing before it installs');
                        else {
                            if (steps[restore]?.['id'] !== 'deps') problems.push('reads no hit');
                            if (!KEY.test(textAt(steps[restore], 'with', 'key')))
                                problems.push('keys its restore on something else');
                            if (valueAt(steps[restore], 'with', 'path') !== PATHS)
                                problems.push('restores other paths');
                        }
                        if (!ON_A_MISS.test(textAt(steps[install], 'if')))
                            problems.push('installs on a hit');
                        if (!literalInstall(runOf(steps[install] ?? {})))
                            problems.push('runs npm ci from something but its own script');
                    }
                    return problems.map((problem) => `${id} ${problem}`);
                });
            expect(jobs.filter(({ steps }) => steps.some(installs)).length).toBeGreaterThan(
                FRESH.length
            );
            expect(unready).toEqual([]);
        });

        it("reads an install as its step's own npm ci without install scripts", () => {
            expect(literalInstall('npm ci --ignore-scripts')).toBe(true);
            expect(literalInstall('npm ci --ignore-scripts\n')).toBe(true);
            expect(literalInstall('npm ci  --ignore-scripts')).toBe(true);
            expect(literalInstall('npm ci --prefer-offline --ignore-scripts')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts false')).toBe(false);
            expect(literalInstall("npm ci --ignore-scripts ''")).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts ""')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts --no-ign')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts <(echo x)')).toBe(false);
            expect(literalInstall('npm ci "--ignore-scripts"')).toBe(true);
            expect(literalInstall('npm ci')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts=false')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts $FLAGS')).toBe(false);
            expect(literalInstall('$CMD')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts && npm run x')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts --no-ignore-scripts')).toBe(false);
            expect(literalInstall('npm ci --ignore-scripts --ignore-scripts')).toBe(false);
            expect(literalInstall('npm \\\n    ci --ignore-scripts')).toBe(true);
            expect(installs({ name: 'npm ci', run: 'echo hi' })).toBe(false);
            expect(installs({ run: '"npm" ci --ignore-scripts' })).toBe(true);
        });

        it('installs afresh where a job builds what is published or deployed', () => {
            const built = [...FRESH.map((id) => jobIn(CI, id)), jobIn(DEPLOY, 'site')];
            for (const [index, found] of built.entries()) {
                const id = found?.id ?? String(index);
                expect(found?.steps.some(installs), id).toBe(true);
                expect(mentions(found?.job, RESTORE), id).toBe(false);
                expect(mentions(found?.job, CACHE), id).toBe(false);
                expect(mentions(found?.job, /cache-hit/), id).toBe(false);
                // An action's `cache` input, or setup-node's own, restores what a run on main
                // kept, as the cache does.
                expect(found?.steps.filter(caches).map(usesOf), id).toEqual([]);
                expect(found !== undefined && namesInstallElsewhere(found), id).toBe(false);
                for (const step of found?.steps.filter(installs) ?? [])
                    expect(literalInstall(runOf(step)), id).toBe(true);
            }
        });
    });

    // The WebKit shards name their workers, and the job's comment says why.
    it('run the WebKit shards with two workers on their Mac runners', () => {
        const webkit = jobIn('.github/workflows/ci.yml', 'webkit')?.job;
        expect(wordsOf(webkit)).toContainEqual(
            expect.stringMatching(/npm run e2e -- --project webkit\b[^\n]*--workers 2\b/)
        );
    });

    // The Chromium shards run the site's tests against its pinned release only where the site
    // tests script says, which needs the pull request's merge and its base, and the site's tests
    // over the commit's kit run on every change in a job of their own.
    it('run the site tests against the pinned release where the script says, and over the kit always', () => {
        const jobs = jobsIn('.github/workflows/ci.yml');
        const steps = jobs.find(({ id }) => id === 'chromium')?.steps ?? [];
        const checkout = steps.find((step) => usesOf(step).startsWith('actions/checkout@'));
        expect(valueAt(checkout, 'with', 'fetch-depth')).toBe(2);
        const decide = steps.findIndex((step) =>
            /node scripts\/site-tests\.mjs "\$EVENT"/.test(runOf(step))
        );
        const run = steps.findIndex((step) =>
            /npm run e2e -- --project chromium\b/.test(runOf(step))
        );
        expect(decide).toBeGreaterThan(-1);
        expect(steps[decide]?.['id']).toBe('site');
        expect(valueAt(steps[decide], 'env', 'EVENT')).toBe('${{ github.event_name }}');
        expect(run).toBeGreaterThan(decide);
        expect(valueAt(steps[run], 'env', 'SKIP_SITE')).toBe(
            "${{ steps.site.outputs.tests == 'skip' && '1' || '' }}"
        );
        // Set outside the jobs, it would reach every job, so it is refused there.
        const skipping = [...workflows.keys()].flatMap((path) => [
            ...(mentions(without(workflowIn(path), 'jobs'), /\bSKIP_SITE\b/)
                ? [`${path} outside its jobs`]
                : []),
            ...jobsIn(path)
                .filter(({ job }) => mentions(job, /\bSKIP_SITE\b/))
                .map(({ id }) => `${path} ${id}`),
        ]);
        expect(skipping).toEqual(['.github/workflows/ci.yml chromium']);
        const siteKit = jobs.find(({ id }) => id === 'site-kit')?.job;
        expect(wordsOf(siteKit)).toContainEqual(
            expect.stringMatching(
                /npx --no-install playwright test packages\/site --project chromium/
            )
        );
        expect(siteKit).not.toHaveProperty('if');
    });

    it('find a gate that stops checking a job it needs', () => {
        const ci = workflows.get('.github/workflows/ci.yml') ?? '';
        expect(
            gateProblems(ci.replace('needs: [chromium, site-kit]', 'needs: [chromium]'))
        ).toEqual(['does not need site-kit']);
        expect(
            gateProblems(ci.replace('join(needs.*.result', 'join(needs.chromium.result'))
        ).toEqual(["does not read every needed job's result"]);
        expect(gateProblems(ci.replace('        if: always()\n', ''))).toEqual([
            'not run whatever its needs did',
        ]);
    });

    it("read a workflow's jobs by their ids, each with its own keys and steps", () => {
        const jobs = jobsOf(
            [
                'on: push',
                'jobs:',
                '    build:',
                '        name: Build',
                '        runs-on: ubuntu-26.04',
                '        timeout-minutes: 5',
                '    checks:',
                '        uses: ./.github/workflows/ci.yml',
                '    Lint_All:',
                '        runs-on: ubuntu-26.04 # a comment after the value',
                '        steps:',
                '            - run: npm run lint',
            ].join('\n')
        );
        expect(jobs.map(({ id }) => id)).toEqual(['build', 'checks', 'Lint_All']);
        expect(jobs[2]?.job['runs-on']).toBe('ubuntu-26.04');
        expect(jobs[0]?.job['timeout-minutes']).toBe(5);
        expect(jobs[1]?.job).not.toHaveProperty('runs-on');
        expect(jobs[1]?.steps).toEqual([]);
        expect(jobs[2]?.steps).toEqual([{ run: 'npm run lint' }]);
        expect(() => jobsOf('on: push\njobs: {}\n')).toThrow();
        expect(() => jobsOf('')).toThrow();
        expect(() => jobsOf('on: push\njobs:\n    one: x\n')).toThrow();
        expect(() => jobsOf('on: push\njobs:\n    one:\n        steps: [npm ci]\n')).toThrow();
    });

    it("count an input handed to this repository's workflow as npm only where it is taken as an environment", () => {
        const called = (environment: string) => () =>
            workflowOf(
                `on: workflow_call\njobs:\n    a:\n        runs-on: x\n        environment: ${environment}\n`
            );
        const job = (value: string): Fields => ({
            uses: './.github/workflows/called.yml',
            with: { target: value },
        });
        for (const form of [
            '${{ inputs.target }}',
            "${{ inputs['target'] }}",
            '${{ inputs["target"] }}',
            "${{ inputs[ 'Target' ] }}",
        ])
            expect(handsNpm(job('npm'), called(form)), form).toBe(true);
        expect(handsNpm(job('npm'), called('${{ inputs.other }}'))).toBe(false);
        expect(handsNpm(job('${{ github.sha }}'), called('github-pages'))).toBe(false);
        expect(handsNpm(job('npm'), () => undefined)).toBe(true);
        expect(
            handsNpm({
                uses: 'someone/x/.github/workflows/y.yml@v1',
                with: { ref: '${{ github.sha }}' },
            })
        ).toBe(true);
    });

    it('read a job or a step written another way YAML allows as its plain form', () => {
        const plain = [
            'on: push',
            'jobs:',
            '    records:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - uses: actions/create-github-app-token@v3',
            '            - run: npm ci',
            '    shards:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - run: npx playwright install --with-deps chromium',
            '    install:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - name: Install Chromium',
            '              run: npx playwright install chromium',
            '    first:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - run: echo "${{ github.head_ref }}"',
            '    again:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - run: echo "${{ github.head_ref }}"',
        ].join('\n');
        // A quoted job id, a job on one line, a step as a map on one line, and an anchor a job
        // reuses.
        const spelled = [
            'on: push',
            'jobs:',
            "    'records':",
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - uses: actions/create-github-app-token@v3',
            '            - run: npm ci',
            '    shards: { runs-on: ubuntu-26.04, steps: [{ run: npx playwright install --with-deps chromium }] }',
            '    install:',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - { name: Install Chromium, run: npx playwright install chromium }',
            '    first: &job',
            '        runs-on: ubuntu-26.04',
            '        steps:',
            '            - run: echo "${{ github.head_ref }}"',
            '    again: *job',
        ].join('\n');
        expect(jobsOf(spelled)).toEqual(jobsOf(plain));
        for (const text of [plain, spelled]) {
            const jobs = jobsOf(text);
            const job = (id: string) => jobs.find((found) => found.id === id);
            expect(jobs.map(({ id }) => id)).toEqual([
                'records',
                'shards',
                'install',
                'first',
                'again',
            ]);
            expect(straysOf(job('records')?.job)).toEqual(['npm']);
            expect(job('shards')?.steps.filter((step) => mentions(step, WITH_DEPS))).toHaveLength(
                1
            );
            expect(
                job('install')?.steps.filter(
                    (step) => installsBrowser(step) && !hasOwnTimeLimit(step)
                )
            ).toHaveLength(1);
            expect(runsIn(text).filter((run) => PASTED.test(run))).toHaveLength(2);
        }
    });

    it('read a step the way GitHub does, whatever the step looks like', () => {
        const [step] = stepsOf(
            [
                'on: push',
                'jobs:',
                '    one:',
                '        steps:',
                '            - run: npx @playwright/test install chromium # not --with-deps',
                '              with:',
                '                  timeout-minutes: 3',
            ].join('\n')
        );
        if (!step) throw new Error('expected a step');
        expect(installsBrowser(step)).toBe(true);
        expect(mentions(step, WITH_DEPS)).toBe(false);
        // A time limit given to an action's input is not the step's own.
        expect(hasOwnTimeLimit(step)).toBe(false);
        const [quoted] = stepsOf(
            "on: push\njobs:\n    one:\n        steps:\n            - run: npx playwright install\n              timeout-minutes: '3'"
        );
        if (!quoted) throw new Error('expected a step');
        expect(hasOwnTimeLimit(quoted)).toBe(true);
        for (const run of [
            'npm exec playwright -- install chromium',
            'npx playwright --quiet install chromium',
            'node node_modules/playwright/cli.js install chromium',
            'npx playwright@1.50.0 install',
        ])
            expect(installsBrowser({ run }), run).toBe(true);
        expect(installsBrowser({ run: 'npx playwright test --project chromium' })).toBe(false);
        for (const run of [
            'node node_modules/@playwright/test/cli.js install chromium',
            'npx "playwright" install chromium',
            "npx 'playwright' 'install' chromium",
        ])
            expect(installsBrowser({ run }), run).toBe(true);
        expect(
            installsBrowser({ run: 'node node_modules/playwright/cli.js test\necho install' })
        ).toBe(false);
        // A step's name says what it does and runs nothing.
        expect(installsBrowser({ name: 'npx playwright install chromium', run: 'echo hi' })).toBe(
            false
        );
    });
});

const DEPLOY = '.github/workflows/deploy.yml';

describe('the deploy workflow', () => {
    const job = (id: string) => jobIn(DEPLOY, id)?.job ?? {};

    it('runs on a push to main alone, and CI runs only on pull requests and when called', () => {
        expect(workflowIn(DEPLOY)['on']).toEqual({ push: { branches: ['main'] } });
        expect(
            triggersOf(workflows.get('.github/workflows/ci.yml') ?? '', '.github/workflows/ci.yml')
        ).toEqual(['pull_request', 'workflow_call']);
    });

    it('builds the site only once every check in CI has passed, and deploys only what it built', () => {
        expect(job('checks')['uses']).toBe('./.github/workflows/ci.yml');
        expect(job('checks')['permissions']).toEqual({ contents: 'read' });
        expect(needsOf(job('site'))).toEqual(['checks']);
        expect(jobIn(DEPLOY, 'site')?.steps.map(usesOf)).toContainEqual(
            expect.stringMatching(/^actions\/upload-pages-artifact@[0-9a-f]{40}$/)
        );
        expect(needsOf(job('deploy'))).toEqual(['site']);
        expect(job('deploy')['permissions']).toEqual({ pages: 'write', 'id-token': 'write' });
        expect(environmentOf(job('deploy'))).toBe('github-pages');
    });

    it('runs one deploy at a time, never canceling one under way', () => {
        expect(workflowIn(DEPLOY)['concurrency']).toEqual({
            group: 'deploy',
            'cancel-in-progress': false,
        });
    });
});

describe('the release workflow', () => {
    const RELEASE = '.github/workflows/release.yml';
    const job = (id: string) => jobIn(RELEASE, id);
    const scripts = (id: string) => (job(id)?.steps ?? []).map(runOf);

    it('runs one release at a time for a tag, never canceling one under way', () => {
        expect(workflowIn(RELEASE)['concurrency']).toEqual({
            group: 'release-${{ github.ref }}',
            'cancel-in-progress': false,
        });
    });

    it('releases only a commit on main', () => {
        expect(scripts('agree')).toContainEqual(
            expect.stringMatching(
                /^if ! git merge-base --is-ancestor "\$GITHUB_SHA" origin\/main; then\n {4}echo "the tagged commit is not on main"\n {4}exit 1\n/m
            )
        );
    });

    it('grants the checks it calls read access alone', () => {
        expect(job('checks')?.job['permissions']).toEqual({ contents: 'read' });
    });

    it('holds the npm environment and its publishing token in the publish job alone', () => {
        expect(
            jobsIn(RELEASE)
                .filter(({ job: found }) => namesNpm(found))
                .map(({ id }) => id)
        ).toEqual(['publish']);
        expect(job('publish')?.job['permissions']).toEqual({
            contents: 'read',
            'id-token': 'write',
        });
    });

    it('stages with provenance, under next for a version with a hyphen and latest otherwise', () => {
        expect(scripts('publish')).toContainEqual(
            expect.stringMatching(
                /^tag=latest\n\[ "\$PRERELEASE" = "true" \] && tag=next\nnpm stage publish "\$tarball" --provenance --access public --tag "\$tag"$/m
            )
        );
        expect(scripts('agree')).toContainEqual(
            expect.stringMatching(/^ {4}\*-\*\) echo "prerelease=true" >> "\$GITHUB_OUTPUT" ;;$/m)
        );
    });

    it("leaves each kit release the repository's latest, as GitHub marks it", () => {
        expect(wordsOf(workflowIn(RELEASE))).not.toContainEqual(expect.stringMatching(/--latest/));
    });
});

describe('the message workflow', () => {
    const MESSAGE = '.github/workflows/message.yml';
    const message = workflows.get(MESSAGE) ?? '';
    const jobs = () => jobsIn(MESSAGE);
    const PR_MESSAGE =
        'jasonsdevspace\\/tooling\\/\\.github\\/workflows\\/pr-message\\.yml@[0-9a-f]{40}';

    it('calls the shared check pinned to a commit, with the version it was tagged beside it', () => {
        expect(jobs().map(({ job }) => job['uses'])).toContainEqual(
            expect.stringMatching(new RegExp(`^${PR_MESSAGE}$`))
        );
        // The version sits in a comment beside the pin, which only the text keeps.
        expect(message).toMatch(
            new RegExp(`^ {8}uses: ${PR_MESSAGE} # pr-message-v\\d+\\.\\d+\\.\\d+\\s*$`, 'm')
        );
        expect(
            jobs()
                .filter(({ job }) => 'steps' in job)
                .map(({ id }) => id)
        ).toEqual([]);
    });

    it('hands the shared check no secret', () => {
        expect(mentions(workflowIn(MESSAGE), /\bsecrets\b/)).toBe(false);
    });

    it('grants the shared check read access to the repository alone', () => {
        expect(workflowIn(MESSAGE)['permissions']).toEqual({ contents: 'read' });
        expect(
            jobs()
                .filter(({ job }) => 'permissions' in job)
                .map(({ id }) => id)
        ).toEqual([]);
    });

    it('runs on pull requests alone, and again on an edit to the title or body', () => {
        expect(workflowIn(MESSAGE)['on']).toEqual({
            pull_request: { types: ['opened', 'edited', 'reopened', 'synchronize'] },
        });
    });
});

describe('what reaches a script', () => {
    /** ci.yml's text. */
    const ci = () => workflows.get('.github/workflows/ci.yml') ?? '';

    it('passes no pull request or event text into a script, only through env', () => {
        const pasted = [...workflows].flatMap(([path, text]) =>
            runsIn(text, path)
                .filter((run) => PASTED.test(run))
                .map(() => path)
        );
        expect(pasted).toEqual([]);
        expect(runsIn(ci(), '.github/workflows/ci.yml').length).toBeGreaterThan(0);
    });

    it('runs on no trigger that hands a pull request a privileged token', () => {
        expect(
            [...workflows]
                .filter(([path, text]) => runsPrivileged(text, path))
                .map(([path]) => path)
        ).toEqual([]);
    });

    it('finds event text in a script however it is written, and a privileged trigger however it is named', () => {
        const pasted = (steps: string) =>
            runsIn(`on: push\njobs:\n  one:\n    steps:\n${steps}`).some((run) => PASTED.test(run));
        expect(pasted('      - run: echo "${{ github.event.pull_request.title }}"\n')).toBe(true);
        expect(pasted('      - run: |\n          printf %s "${{ toJSON(github.event) }}"\n')).toBe(
            true
        );
        expect(
            pasted('      - run: echo start &&\n          echo "${{ github.head_ref }}"\n')
        ).toBe(true);
        expect(
            pasted(
                "      - uses: actions/github-script@v8\n        with:\n          script: |\n            core.info('${{ format('{0}', github.event.issue.title) }}')\n"
            )
        ).toBe(true);
        expect(pasted('      - { run: "echo ${{ github.event.issue.title }}" }\n')).toBe(true);
        expect(
            pasted(
                '      - run: echo "$TITLE"\n        env:\n          TITLE: ${{ github.event.pull_request.title }}\n'
            )
        ).toBe(false);
        for (const on of [
            'on: pull_request_target\n',
            'on: [push, workflow_run]\n',
            'on:\n    - pull_request_target\n',
            'on:\n    workflow_run:\n        workflows: [CI]\n',
            "'on': { pull_request_target: { types: [opened] } }\n",
        ])
            expect(runsPrivileged(`${on}jobs:\n    one:\n        runs-on: x\n`), on).toBe(true);
        expect(
            runsPrivileged('on: [push, pull_request]\njobs:\n    one:\n        runs-on: x\n')
        ).toBe(false);
        // YAML 1.1 reads `on` as the boolean true, which would hide the trigger, so a workflow
        // read that way, or one with no `on` at all, throws rather than passes.
        expect(() =>
            runsPrivileged(
                '%YAML 1.1\n---\non: pull_request_target\njobs:\n    one:\n        runs-on: x\n'
            )
        ).toThrow(/YAML 1\.2/);
        expect(() => runsPrivileged('true: pull_request_target\njobs: {}\n')).toThrow(/no on/);
        expect(() => runsPrivileged('on: push\non: pull_request_target\njobs: {}\n')).toThrow();
    });
});

/**
 * The names of the checks that no item meets in order, each search starting after the item the
 * check before it found.
 */
const inOrder = <T>(
    items: readonly T[],
    checks: readonly (readonly [string, (item: T) => boolean])[]
): string[] => {
    let from = 0;
    return checks.flatMap(([name, meets]) => {
        const found = items.findIndex((item, index) => index >= from && meets(item));
        if (found < 0) return [name];
        from = found + 1;
        return [];
    });
};

describe('the oldest Node job', () => {
    const SETUP = /^actions\/setup-node@[0-9a-f]{40}$/;
    const CONSUMER = '${{ runner.temp }}/consumer';
    const setsUp = (file: string) => (step: Fields) =>
        SETUP.test(usesOf(step)) && valueAt(step, 'with', 'node-version-file') === file;
    const usesPackage = (step: Fields) =>
        step['working-directory'] === CONSUMER && /\bnode consumer\.mjs\b/.test(runOf(step));

    it('proves the tarball it reports a checksum for, on the oldest Node and the project Node, before uploading that same tarball', () => {
        const floor = jobIn('.github/workflows/ci.yml', 'floor')?.steps ?? [];
        expect(floor.length).toBeGreaterThan(0);
        expect(
            inOrder(floor, [
                [
                    'packs it and reports its checksum',
                    (step) =>
                        step['id'] === 'pack' &&
                        /sha256sum "\$\{tarballs\[0\]\}"[\s\S]*?echo "sha256=\$sum" >> "\$GITHUB_OUTPUT"/.test(
                            runOf(step)
                        ),
                ],
                [
                    'finds the oldest Node',
                    (step) =>
                        /floorOf\(require\('\.\/packages\/design-kit\/package\.json'\)\.engines\.node\)[\s\S]*?> package-floor/.test(
                            runOf(step)
                        ),
                ],
                ['sets up the oldest Node', setsUp('package-floor')],
                [
                    'installs the tarball',
                    (step) =>
                        /npm install --engine-strict --ignore-scripts --allow-git=none --allow-remote=none "\$RUNNER_TEMP"\/jasonsdevspace-design-kit-\*\.tgz/.test(
                            runOf(step)
                        ),
                ],
                ['uses it on the oldest Node', usesPackage],
                ['sets up the project Node', setsUp('.nvmrc')],
                ['uses it on the project Node', usesPackage],
                [
                    'uploads that tarball',
                    (step) =>
                        /^actions\/upload-artifact@[0-9a-f]{40}$/.test(usesOf(step)) &&
                        valueAt(step, 'with', 'path') ===
                            '${{ runner.temp }}/jasonsdevspace-design-kit-*.tgz',
                ],
            ])
        ).toEqual([]);
    });
});
