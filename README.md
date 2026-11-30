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
