# DocDrift

Local-first docs drift checker. Verifies README/docs claims against the actual code, CLI help, env vars and OpenAPI spec — one engine shared by a CLI, a GitHub Action and a VS Code plugin.

Zero-dependency core (`@docdrift/core`), TypeScript/Node, deterministic output with zero false positives (findings are only reported when a claim is verifiably wrong).

## Why

Docs rot: commands get renamed, env vars get added, signatures change — and the README keeps lying. DocDrift checks the claims in your docs against the real implementation and flags the drift.

## Install

```sh
npm install
npm run build
```

Requires Node.js >= 20.

The CLI is `packages/cli` (`@docdrift/cli`); the engine is `packages/core` (`@docdrift/core`); the VS Code extension is `packages/vscode-extension`.

## Usage

```sh
docdrift check [--root <dir>] [--json]   # run the drift check (default command)
docdrift serve [--root <dir>] [--port <n>] # local web dashboard (default 127.0.0.1:4173)
docdrift --version
docdrift --help
```

From a checkout, run `node packages/cli/dist/cli.js check --root .`.

### Exit codes

- `0` — no error-severity findings
- `1` — error-severity findings found
- `2` — usage/config error

### Human output

```sh
$ docdrift check --root fixtures/demo-repo
[WARNING] env-drift .env.example — Env var "API_KEY" in .env.example is never used in source code

1 finding(s): 0 error(s), 1 warning(s), 0 info(s)
```

### JSON output

`--json` emits a machine-readable report (`{ summary, findings }`) for CI and AI assistants:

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

`docdrift serve` starts a zero-dependency local server (default `127.0.0.1:4173`, `--port` to change) that renders a static HTML dashboard — summary cards, findings by rule, full findings table with severity badges — plus `/report.json` and a `/health` probe. Open `http://127.0.0.1:4173/` in a browser.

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

- `ignoreMarkers`: substrings that suppress findings on the line containing them (`docdrift-ignore` or `docdrift-ignore:<rule>`).
- `ignoreRules`: rule names to skip entirely.
- `checks`: restrict to a subset of rules (empty = all).
- `docs`: explicit doc list (default: `README.md` + `docs/**/*.md`).
- `cliHelpFile` / `openapiFile`: fixture paths for the CLI-help and OpenAPI checks (locked-down CI).
- `i18n`: `{ source, translations }` for the structural i18n sync check.

## GitHub Action

`action.yml` at the repo root provides a composite action:

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with: { node-version: 20 }
- run: npm ci && npm run build
- uses: ./  # or your published action path
  with:
    root: .
    json: 'false'
```

Or run the CLI directly in CI:

```sh
node packages/cli/dist/cli.js check --root . --json
```

Exit codes: `0` = no errors, `1` = errors found, `2` = usage/config error.

## VS Code extension

`packages/vscode-extension` (`docdrift-vscode`) wraps the same `@docdrift/core` engine. It activates on startup, runs `check()` against the workspace root, and surfaces findings in the Problems panel (gutter marks included), with hover details and quick fixes (`docdrift-ignore:<rule>` marker). Run `DocDrift: Check docs` from the Command Palette or save a file to refresh.

Build and test:

```sh
cd packages/vscode-extension
npm run build
npm test
```

To try it locally, open the repo in VS Code and press `F5` (or install the built extension).

## Plugin-wrapping notes

The engine (`@docdrift/core`) is a plain TypeScript package with no runtime dependencies. Any surface can wrap it:

- **CLI** (`packages/cli`): parses args, calls `check()`, renders human/JSON output, exits with the right code.
- **GitHub Action** (`action.yml`): composite action that builds and runs the CLI; `.github/workflows/docdrift.yml` runs the check on push/PR.
- **VS Code extension** (`packages/vscode-extension`): imports `check()` from `@docdrift/core`, renders findings as diagnostics/hovers/quick fixes.
- **Web dashboard** (`docdrift serve`): static HTML + JSON report served by the CLI.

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
