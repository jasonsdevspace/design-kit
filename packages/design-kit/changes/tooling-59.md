The Node version check reads the repository's shared setup action again.

- **Tests.** The repository check moves to 0.7.0, whose Node check holds a local action under
  `.github/actions` to the rule a workflow follows, so the setup action the CI jobs share fails the
  check if it names a Node version of its own rather than reading `.nvmrc`.
