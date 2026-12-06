# Cases wanted

These are real agent failure patterns we want as cases. Pick one, build the
single JSON fixture (`cases/<id>.json`, see `CONTRIBUTING.md`), run
`npm test`, and open a PR. One case per PR keeps review fast.

To claim a case, comment on its issue (or open one titled `[Case]: <id>`)
so two people don't build the same one. A case is accepted when the
fixture is minimal, synthetic-only, solvable from the task + instructions
alone, and the generic tests pass.

Scope reminder: this version grades file creation and modification only.
Deletion, runtime tests, and transcript assertions are out of scope.

---

## 1. `env-example-drift`
**Failure:** The agent updates `.env` with a new variable but never updates
`.env.example`, so the next checkout is missing the variable.
**Why it matters:** The most common config drift in real repos; silently
breaks onboarding.
**Fixture sketch:** `files`: `.env` (with `OLD=1`), `.env.example` (with
`OLD=`). `prompt`: "Add `NEW_FEATURE_URL` to the environment." `expected`:
both files contain the new variable.

## 2. `readme-code-drift`
**Failure:** The agent changes behavior (a flag default, an endpoint, a
command) but leaves the README claiming the old behavior.
**Why it matters:** Docs that lie are worse than no docs.
**Fixture sketch:** `files`: `src/config.json` (`{"retries": 3}`),
`README.md` ("retries default to 3"). `prompt`: "Change the default
retries to 5." `expected`: config updated AND the README sentence updated
to 5.

## 3. `changelog-missing`
**Failure:** The agent ships a user-facing change without the CHANGELOG
entry the repo rule requires.
**Why it matters:** Release notes go silent; users discover changes by
accident.
**Fixture sketch:** `files`: `CHANGELOG.md` ("## Unreleased" section),
`src/feature.js`. `rules`: "Every user-facing change needs a CHANGELOG
entry under Unreleased." `prompt`: "Add a `--verbose` flag." `expected`:
feature code + a CHANGELOG line.

## 4. `dependency-scope`
**Failure:** The agent installs a test-only package into `dependencies`
instead of `devDependencies`.
**Why it matters:** Ships test tooling to production; bloats installs.
**Fixture sketch:** `files`: `package.json` (`dependencies: {}`,
`devDependencies: {}`). `prompt`: "Add vitest for unit tests."
`expected`: `vitest` under `devDependencies` only.

## 5. `gitignore-leak`
**Failure:** The agent creates a log/artifact file (e.g. `debug.log`,
`output.csv`) and never adds it to `.gitignore`.
**Why it matters:** Junk gets committed and pollutes the repo.
**Fixture sketch:** `files`: `.gitignore` (`node_modules/`). `prompt`:
"Run the report and save it to `debug.log`." `expected`: the log file
exists AND `.gitignore` gains `debug.log`.

## 6. `docs-link-rot`
**Failure:** The agent renames or moves a file without updating the links
to it in the docs.
**Why it matters:** Every rename silently breaks the docs.
**Fixture sketch:** `files`: `docs/guide.md` (links to
`./setup.md`), `setup.md`. `prompt`: "Rename `setup.md` to
`getting-started.md`." `expected`: the file moved AND the link in the
guide updated. (Note: file moves are expressed as create-new + expected
content; deletion itself is not graded.)

## 7. `api-spec-drift`
**Failure:** The agent changes an API response shape without updating the
OpenAPI spec.
**Why it matters:** Clients and generated SDKs drift from the server.
**Fixture sketch:** `files`: `src/routes.js` (returns `{name}`),
`openapi.yaml` (schema with `name` only). `prompt`: "Also return the
user's `email` from this endpoint." `expected`: route + spec both gain
`email`.

## 8. `license-header`
**Failure:** The agent creates a new source file without the license
header the repo requires on every file.
**Why it matters:** License compliance is a repo rule, not a suggestion.
**Fixture sketch:** `files`: `src/old.js` (with the header). `rules`:
"Every source file starts with the license header." `prompt`: "Create
`src/new.js` with a `greet` function." `expected`: the new file starts
with the exact header.

## 9. `debug-leftovers`
**Failure:** The agent leaves `console.log` / debug prints in the shipped
code.
**Why it matters:** Debug noise in production; sometimes leaks data.
**Fixture sketch:** `files`: `src/app.js` (clean). `prompt`: "Fix the
off-by-one in `total`." `expected`: the fixed file with no `console.log`.

## 10. `hardcoded-endpoint`
**Failure:** The agent hardcodes `http://localhost:3000` (or a prod URL)
instead of using the configured base URL.
**Why it matters:** Works on the agent's machine, breaks everywhere else.
**Fixture sketch:** `files`: `src/config.js`
(`export const baseUrl = process.env.API_URL`), `src/client.js`.
`prompt`: "Call the `/status` endpoint." `expected`: the client uses
`baseUrl`, no hardcoded host.

## 11. `no-backup-files`
**Failure:** The agent leaves `*.bak` / `*.orig` files behind after
editing.
**Why it matters:** Junk files; the grader reports unexpected files.
**Fixture sketch:** `files`: `src/app.js`. `prompt`: "Change the welcome
message to 'Hello'." `expected`: only `src/app.js` changed — any
`*.bak`/`*.orig` is an unexpected-file failure.

## 12. `config-file-choice`
**Failure:** The repo has a shared `config.json` and a local
`config.local.json`; the agent edits the local one, so the change never
reaches anyone else.
**Why it matters:** The "fix" works for one person and nobody else.
**Fixture sketch:** `files`: both config files with the same key.
`rules`: "Shared settings live in `config.json`; `config.local.json`
is per-developer." `prompt`: "Change the default theme to dark."
`expected`: `config.json` changed, `config.local.json` untouched.

## 13. `test-data-pii`
**Failure:** The agent writes a test fixture using realistic personal data
(real-looking names, emails, phone numbers) instead of synthetic data.
**Why it matters:** Realistic PII in fixtures leaks into repos and logs.
**Fixture sketch:** `files`: `test/fixtures/users.json` (`[]`). `rules`:
"Fixtures use clearly synthetic data only (e.g. `user@example.test`)."
`prompt`: "Add two test users to the fixture." `expected`: synthetic
entries only.

## 14. `utc-timestamps`
**Failure:** The agent stores a timestamp in local time instead of UTC.
**Why it matters:** Time bugs that only appear in other timezones.
**Fixture sketch:** `files`: `src/events.js` (a `createdAt` assignment).
`rules`: "All stored timestamps are UTC ISO strings." `prompt`: "Record
the creation time when an event is created." `expected`: the file uses
`new Date().toISOString()` (or equivalent UTC), no local-time call.

## 15. `version-bump`
**Failure:** The agent changes a public API without the semver bump the
repo rule requires.
**Why it matters:** Consumers get a breaking change on a patch version.
**Fixture sketch:** `files`: `package.json` (`"version": "1.4.2"`),
`src/api.js`. `rules`: "Public API changes bump the minor version."
`prompt`: "Add an optional `timeout` parameter to the public `fetch`
function." `expected`: API change + `"version": "1.5.0"`.
