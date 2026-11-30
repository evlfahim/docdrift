# DocDrift

**Local-first docs drift checker** — verifies README/docs claims against the actual code, CLI help, env vars and OpenAPI spec, with one engine shared by a CLI, a GitHub Action and a VS Code plugin.

Docs rot: commands get renamed, env vars get added, signatures change — and the README keeps lying. DocDrift checks the claims in your docs against the real implementation and flags the drift.

> Screenshots: none yet — drop images into `docs/screenshots/` and reference them here.

## Why DocDrift

Most docs linters check style or links. DocDrift checks the *claims* against the implementation, and reports only verifiable drift (zero false positives).

| Tool | What it checks | What it misses |
| --- | --- | --- |
| pallaprolus/drift | env vars, file paths, OpenAPI, i18n | signature/docstring drift |
| CHAPAPOPA/driftfence | code-anchored signatures/docstrings, CLI help, OpenAPI | README fences, env drift |
| zenggs05/docs-drift-radar | code-level anchors, env/file drift | CLI help, i18n structure |
| Arthur920/Staleguard | OpenAPI, env, i18n, CLI help | signature/docstring drift |
| funnyhcat-dotcom/config-drift-doctor | env-var drift, multi-surface | code-level anchors |
| YusufBeratZengin/readme-i18n-sync | structural i18n sync | everything else |
| **DocDrift** | **all of the above** — signatures, fences, links, env, CLI help, OpenAPI, i18n — in one deterministic engine | — |

## Features

- **Signature/docstring drift** — JSDoc/docstring `@param`/`@returns` vs actual function signatures (JS/TS and Python docstrings)
- **README code fences** — required commands present, stale commands gone, package scripts exist
- **File paths & Markdown links** — links/images resolve to real files
- **Env var drift** — `.env.example`, README, source code, Docker Compose and GitHub Actions
- **CLI help** — documented flags exist in the CLI help output
- **OpenAPI** — paths referenced in docs exist in the spec
- **Structural i18n sync** — translated docs match source-language structure
- **Deterministic** — zero-false-positive findings, ignore markers, review state
- **One engine, three surfaces** — CLI, GitHub Action, VS Code plugin
- **Agent-friendly JSON output** — for CI and AI assistants

## Install

Requires Node.js >= 20.

```sh
npm install
npm run build
```

The CLI is `packages/cli` (`@docdrift/cli`); the engine is `packages/core` (`@docdrift/core`); the VS Code extension is `packages/vscode-extension`.

## Run

```sh
docdrift check [--root <dir>] [--json]    # run the drift check (default command)
docdrift serve [--root <dir>] [--port <n>] # local web dashboard (default 127.0.0.1:4173)
docdrift --version
docdrift --help
```

From a checkout: `node packages/cli/dist/cli.js check --root .`

### Exit codes

- `0` — no error-severity findings
- `1` — error-severity findings found
- `2` — usage/config error (nonexistent `--root`, unknown flags, invalid `--port`)

### Human output

```sh
$ docdrift check --root fixtures/demo-repo
[WARNING] env-drift .env.example — Env var "API_KEY" in .env.example is never used in source code

1 finding(s): 0 error(s), 1 warning(s), 0 info(s)
```

### JSON output

`--json` emits `{ summary, findings }` for CI and AI assistants:

```json
{
  "summary": { "total": 1, "errors": 0, "warnings": 1, "infos": 0 },
  "findings": [
    {
      "rule": "env-drift",
      "severity": "warning",
      "message": "Env var \"API_KEY\" in .env.example is never used in source code",
      "file": ".env.example"
    }
  ]
}
```

### Web dashboard

`docdrift serve` starts a zero-dependency local server (default `127.0.0.1:4173`, `--port` to change) rendering a static HTML dashboard — summary cards, findings by rule, full findings table — plus `/report.json` and a `/health` probe. Open `http://127.0.0.1:4173/` in a browser.

## Checks

| Rule | What it verifies |
| --- | --- |
| `signature-docstring` | JSDoc/docstring `@param`/`@returns` vs actual function signatures (JS/TS and Python docstrings) |
| `readme-fence` | Fenced commands in docs reference existing package scripts |
| `link-resolve` | Markdown links/images resolve to real files |
| `env-drift` | Env vars in `.env.example` are used in source; source env usage is documented |
| `cli-help` | Documented CLI flags exist in the CLI help output (`cliHelpFile`) |
| `openapi` | OpenAPI paths referenced in docs exist in the spec (`openapiFile`) |
| `i18n-sync` | Translated docs match the source-language structure |

## Configuration

DocDrift reads `docdrift.config.json` from the repo root (all fields optional):

```json
{
  "ignoreMarkers": ["docdrift-ignore"],
  "ignoreRules": ["i18n-sync"],
  "checks": ["cli-help", "openapi"],
  "docs": ["README.md", "docs/guide.md"],
  "cliHelpFile": "fixtures/cli-help.txt",
  "openapiFile": "fixtures/openapi.json",
  "i18n": { "source": "README.md", "translations": ["docs/guide.md"] }
}
```

- `ignoreMarkers`: substrings that suppress findings on the line containing them (`docdrift-ignore` or `docdrift-ignore:<rule>`)
- `ignoreRules`: rule names to skip entirely
- `checks`: restrict to a subset of rules (empty = all)
- `docs`: explicit doc list (default: `README.md` + `docs/**/*.md`)
- `cliHelpFile` / `openapiFile`: fixture paths for the CLI-help and OpenAPI checks (locked-down CI)
- `i18n`: `{ source, translations }` for the structural i18n sync check

## Tests

```sh
npm test
```

Vitest across the workspace: core parsers/checks/pipeline, CLI error paths, dashboard HTTP endpoints, and the VS Code extension (mocked vscode API).

## GitHub Action

`action.yml` at the repo root provides a composite action:

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with: { node-version: 20 }
- run: npm ci && npm run build
- uses: ./
  with:
    root: .
    json: 'false'
```

Or run the CLI directly in CI: `node packages/cli/dist/cli.js check --root . --json`.

## VS Code extension

`packages/vscode-extension` (`docdrift-vscode`) wraps the same `@docdrift/core` engine. It activates on startup, runs `check()` against the workspace root, and surfaces findings in the Problems panel (gutter marks included), with hover details and quick fixes (`docdrift-ignore:<rule>` marker). Run `DocDrift: Check docs` from the Command Palette or save a file to refresh.

Build and test:

```sh
cd packages/vscode-extension
npm run build
npm test
```

## Becoming a plugin

The engine (`@docdrift/core`) is a plain TypeScript package with no runtime dependencies. Any surface can wrap it:

- **CLI** (`packages/cli`): parses args, calls `check()`, renders human/JSON output, exits with the right code
- **GitHub Action** (`action.yml`): composite action that builds and runs the CLI
- **VS Code extension** (`packages/vscode-extension`): imports `check()` from `@docdrift/core`, renders findings as diagnostics/hovers/quick fixes
- **Web dashboard** (`docdrift serve`): static HTML + JSON report served by the CLI

To add a new surface, depend on `@docdrift/core`, call `check({ root, config })`, and render the findings — no engine changes needed.

## Demo

The `fixtures/demo-repo` fixture is a small repo with one intentional warning (`API_KEY` in `.env.example` never used in source). Running the check against it prints the warning above and exits `0`. Editing a fenced command in its README to a nonexistent script (e.g. `npm run build-old`) adds an error and exits `1`.

## Layout

- `packages/core` — zero-dependency engine (`@docdrift/core`)
- `packages/cli` — `docdrift` CLI (`@docdrift/cli`)
- `packages/vscode-extension` — VS Code extension
- `fixtures/demo-repo` — demo fixture repo

## Develop

```sh
npm install
npm run build
npm test
```
