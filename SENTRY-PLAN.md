# DocDrift

> A local-first docs drift checker that verifies README/docs claims against the actual code, CLI help, env vars, and OpenAPI spec, with one engine shared by a CLI, a GitHub Action, and a VS Code plugin.

Task: DocDrift: local-first docs drift checker that compares README, docs and code and flags stale claims; better than docs linters by checking against the actual implementation and later a VS Code plugin #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- pallaprolus/drift: adds env-var, file-path, OpenAPI and i18n checks on top of signature/docstring drift
- CHAPAPOPA/driftfence: adds code-anchored signature/docstring checks and CLI-help/OpenAPI verification, not just README references
- zenggs05/docs-drift-radar: adds code-level anchors (signatures, docstrings) and env/file drift instead of only snippets and headings
- Arthur920/Staleguard: adds more check surfaces (OpenAPI, env, i18n, CLI help) while keeping deterministic zero-false-positive output
- funnyhcat-dotcom/config-drift-doctor: generalizes env-var drift into a full multi-surface checker
- YusufBeratZengin/readme-i18n-sync: adds structural i18n sync as one check among many rather than a standalone tool

## Features
- Signature/docstring drift: JSDoc/docstring @param/@returns vs actual function signatures
- README code fences: required commands present, stale commands gone, package scripts exist
- File path and Markdown link/image references resolve
- Env var drift across .env.example, README, source code, Docker Compose and GitHub Actions
- CLI help output verified against documented flags
- OpenAPI paths referenced in docs exist in the spec
- Structural i18n sync: translated docs match source-language structure
- Deterministic, zero-false-positive findings with ignore markers and review state
- One engine, three surfaces: CLI, GitHub Action, VS Code plugin
- Agent-friendly JSON output for CI and AI assistants

## Stack
TypeScript/Node (zero-dependency core, vitest for tests), plain web dashboard optional; VS Code extension wraps the same engine

## Becoming a plugin
VS Code extension (TypeScript) that imports the shared engine package and renders findings in the Problems panel, gutter marks, hovers and quick fixes; core logic stays in a separate npm package so it can also be wrapped as a GitHub Action or web app

## Steps
- [x] 1. Scaffold npm workspace (packages/core, packages/cli, packages/vscode-extension) with TypeScript, vitest and a demo fixture repo
- [x] 2. Implement core parsers: Markdown fences, headings, links, env vars, package.json scripts, .env.example, source env usage
- [x] 3. Implement signature/docstring analyzer for JS/TS (and Python docstrings) comparing @param/@returns to actual signatures
- [x] 4. Implement CLI-help and OpenAPI checks with outputFile fixtures for locked-down CI
- [x] 5. Implement structural i18n sync check comparing translated docs to source structure
- [x] 6. Add ignore markers, config file (docdrift.config.json), JSON reporter and exit codes
- [x] 7. Write vitest tests covering each check plus the demo fixture (clean and drifted)
- [x] 8. Build CLI (`docdrift check`) with human and JSON output and wire a GitHub Action
- [x] 9. Add VS Code extension: Problems panel, gutter marks, hovers, quick fixes, reusing the core engine
- [x] 10. Add optional local web dashboard (static HTML + JSON report) served by the CLI
- [x] 11. Write README with install, usage, config, plugin-wrapping notes and demo output
- [x] 12. Error with exit 2 on nonexistent --root and on unknown flags/invalid --port
- [x] 13. Include infos count in the human summary line
- [x] 14. Add tests covering the new CLI error paths
- [x] 15. Verify README exit-code docs match actual behavior
