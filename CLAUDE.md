# Development rules

Use the native package manager and test framework.
Keep each milestone small and covered by meaningful tests.
Run make test and make check locally; never use containers.
Keep generated test reports, dependencies and secrets out of Git.
Use only original terminal text and, for the static browser version (web/, #23), original HTML and CSS; no imported art, audio or fonts.
The words of the browser version live in web/i18n.mjs (English and Japanese); web/i18n.test.mjs compares the how-to-play text with the rules. web/help.js is a shared file: do not edit the copy.
web/rules.mjs mirrors the rules in JavaScript: change both in the same pull request and regenerate web/vectors.json (WEB_VECTORS_WRITE=1 mix run scripts/web_vectors.exs); test/web_vectors_test.exs and node --test web/rules.test.mjs fail on any drift. The only deployment is that static version, built with make web by the owner's private site behind an owner-only gate.
Public commits and pull requests must have no generated author trailers.
Run light unit checks only on pull requests, with paths and concurrency filters.
Keep docs/theory in step with the code: a new rule gets a page section, a figure and a table row in the same pull request; make theory-figs and make theory-check must pass, and the README's statement count (11) must match the table.
Style: make fmt rewrites; make check-style runs mix format, Credo strict, Ruff (every rule) and mypy strict on scripts/, mix compile --warnings-as-errors and Dialyzer.
No ignore files, excludes or inline suppressions; fix the code. Ruff leaves out only the side of contradicting pairs: D203/D213, COM812 (formatter) and S603 (S607 needs absolute paths found at run time).
Story playback controls (#16): there are no story scenes. A pull request that adds a timed one adds skip, 2x fast-forward, 0.5x slow, pause and resume in the same pull request.

## Branches

- Work branch → pull request into `dev` (development and checks) → production only through a pull request from `dev` into `main` (merge commit). `main` is protected: pull request required, no force push, no deletion. Do not push to `main` directly.
