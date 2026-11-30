# DocDrift

Local-first docs drift checker. Verifies README/docs claims against the actual code, CLI help, env vars and OpenAPI spec — one engine shared by a CLI, a GitHub Action and a VS Code plugin.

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

## CLI

```sh
node packages/cli/dist/cli.js
```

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
- `docs`: explicit doc list (default: README.md + docs/**/*.md).

## CLI

```sh
docdrift [--root <dir>] [--json]
```

Exit code is `1` when any error-severity finding exists, else `0`. `--json` emits a machine-readable report (`{ summary, findings }`).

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

## CLI

```sh
docdrift check [--root <dir>] [--json]
docdrift serve [--root <dir>] [--port <n>]   # local web dashboard
docdrift --version
docdrift --help
```

### Web dashboard

`docdrift serve` starts a zero-dependency local server (default `127.0.0.1:4173`) that renders a static HTML dashboard (summary cards, findings by rule, full findings table) plus a JSON report at `/report.json` and a `/health` probe. Open `http://127.0.0.1:4173/` in a browser.

## VS Code extension

`packages/vscode-extension` (`docdrift-vscode`) wraps the same `@docdrift/core` engine. It activates on startup, runs `check()` against the workspace root, and surfaces findings in the Problems panel (gutter marks included), with hover details and quick fixes (`docdrift-ignore:<rule>` marker). Run `DocDrift: Check docs` from the Command Palette or save a file to refresh.

Build and test:

```sh
cd packages/vscode-extension
npm run build
npm test
```

To try it locally, open the repo in VS Code and press `F5` (or install the built extension). The extension is plain TypeScript with no runtime dependencies beyond `@docdrift/core`; the same engine powers the CLI and GitHub Action.
