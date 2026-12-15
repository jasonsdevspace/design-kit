# Security

## Reporting a vulnerability

Please report security issues privately through
[GitHub's private vulnerability reporting](https://github.com/jasonsdevspace/design-kit/security/advisories/new)
rather than in a public issue.

## Supported versions

Fixes land in a new version of `@jasonsdevspace/design-kit` on npm. Older versions and
prereleases are not patched, so upgrade to pick up a fix.

## What is in scope

This is a package of stylesheets, a theme script and the Vite plugin that writes it into a page, the
controls' module and React components, not a deployed service. Reports about the code are welcome,
especially a saved value that reaches the page as anything but one of the two themes, a script that
could end its own element once it is inline, or a hash that would let a policy admit a script other
than the one the plugin writes.

## Dependencies and licenses

The package depends on nothing at run time, and takes React and Vite as optional peers, which a page
that uses neither never installs. Everything the repository installs is a tool for checking the
code, and none of it ships. Among them, axe-core, the accessibility test engine, and Lightning CSS,
which Vite depends on, are under the Mozilla Public License, a video encoder the VoiceOver trial's
recorder depends on is under the GNU General Public License, and a package the Lighthouse audit
depends on is under the Functional Source License. All are accepted for tools that run only in
development.
