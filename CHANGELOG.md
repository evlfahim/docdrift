# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-11-30

### Added

- Core engine (`@docdrift/core`): zero-dependency TypeScript package with a deterministic `check()` pipeline.
- Signature/docstring drift check (JSDoc/docstring `@param`/`@returns` vs actual signatures, JS/TS and Python docstrings).
- README code-fence check (commands reference existing package scripts).
- Markdown link/image resolution check.
- Env-var drift check across `.env.example`, README, source code, Docker Compose and GitHub Actions.
- CLI-help check (documented flags verified against `cliHelpFile`).
- OpenAPI check (paths referenced in docs verified against `openapiFile`).
- Structural i18n sync check (translated docs match source-language structure).
- Ignore markers (`docdrift-ignore`, `docdrift-ignore:<rule>`), `docdrift.config.json` config file, JSON reporter, exit codes (0/1/2).
- CLI (`docdrift`): `check` and `serve` subcommands, human and JSON output, `--root`/`--port`/`--json` flags, error handling with exit 2 on bad input.
- Local web dashboard (`docdrift serve`): static HTML summary, `/report.json`, `/health` probe.
- GitHub Action (`action.yml`) and workflow.
- VS Code extension (`docdrift-vscode`): Problems panel, gutter marks, hovers, quick fixes, reusing the core engine.
- Demo fixture repo (`fixtures/demo-repo`) with clean and drifted states.
