The Node version check runs from the shared repository check package in place of a copy kept here.

- **Tests.** `npm run node-check` calls the `check-node` command from
  `@jasonsdevspace/repo-check` 0.6.0, which holds `engines.node`, `@types/node`, the workflows,
  any Dockerfile and the root README to the Node major in `.nvmrc`. The repository's own copy of the
  check and its tests are gone. The shared command reads the workflows but not the composite setup
  action, which reads `.nvmrc` itself. `npm run installs` now holds only each package root's
  `.npmrc` and the oldest npm that reads its settings, since 0.6.0 no longer reads the install
  commands in workflows, scripts and Dockerfiles.
