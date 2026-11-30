The Node version check runs from the shared repository check package in place of a copy kept here.

- **Tests.** `npm run node-check` calls the `check-node` command from
  `@jasonsdevspace/repo-check` 0.7.0, which holds `engines.node`, `@types/node`, the workflows, the
  setup action the CI jobs share, any Dockerfile and the root README to the Node major in `.nvmrc`.
  The repository's own copy of the check and its tests are gone. `npm run installs` now holds only
  each package root's `.npmrc` and the oldest npm that reads its settings, since the shared package
  no longer reads the install commands in workflows, scripts and Dockerfiles.
