import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './index.js';

const here = dirname(fileURLToPath(import.meta.url));
const demoRepo = join(here, '../../../fixtures/demo-repo');

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'docdrift-pipe-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

function write(rel: string, content: string) {
  const p = join(dir, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
}

function rules(findings: { rule: string }[]) {
  return findings.map((f) => f.rule);
}

describe('demo fixture (clean)', () => {
  it('reports only the known env-drift warning', () => {
    const result = check({ root: demoRepo });
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].rule).toBe('env-drift');
    expect(result.findings[0].severity).toBe('warning');
  });
});

describe('demo fixture (drifted)', () => {
  it('flags readme-fence, link-resolve, cli-help, openapi, env-drift, i18n-sync and signature-docstring', () => {
    cpSync(demoRepo, dir, { recursive: true });
    write('README.md', [
      '# Demo',
      '',
      '```sh',
      'npm run bogus-script',
      '```',
      '',
      'See [missing](docs/nope.md).',
      '',
      'Use `--missing-flag` and `/missing-path`.',
      '',
      'Set `UNUSED_VAR`.',
      '',
    ].join('\n'));
    write('docdrift.config.json', JSON.stringify({
      cliHelpFile: 'fixtures/cli-help.txt',
      openapiFile: 'fixtures/openapi.json',
      i18n: { source: 'README.md', translations: ['docs/guide.md'] },
    }));
    write('docs/guide.md', '# Guide\n\n- only one item\n');
    write('src/index.ts', '/**\n * @param name\n */\nexport function greet(name: string, extra: number): string {\n  return `hello ${name}`;\n}\n');
    const result = check({ root: dir });
    const r = rules(result.findings);
    expect(r).toContain('readme-fence');
    expect(r).toContain('link-resolve');
    expect(r).toContain('cli-help');
    expect(r).toContain('openapi');
    expect(r).toContain('i18n-sync');
    expect(r).toContain('signature-docstring');
    expect(r).toContain('env-drift');
    expect(result.findings.some((f) => f.severity === 'error')).toBe(true);
  });
});

describe('readme-fence', () => {
  it('errors on missing package script', () => {
    write('package.json', JSON.stringify({ name: 'x', scripts: { build: 'tsc' } }));
    write('README.md', '```sh\nnpm run nope\n```\n');
    const result = check({ root: dir });
    expect(rules(result.findings)).toContain('readme-fence');
  });
  it('passes on existing script', () => {
    write('package.json', JSON.stringify({ name: 'x', scripts: { build: 'tsc' } }));
    write('README.md', '```sh\nnpm run build\n```\n');
    const result = check({ root: dir });
    expect(rules(result.findings)).not.toContain('readme-fence');
  });
});

describe('link-resolve', () => {
  it('errors on missing target and passes on existing', () => {
    write('README.md', '[a](docs/exists.md) [b](docs/missing.md)\n');
    write('docs/exists.md', '# ok\n');
    const result = check({ root: dir });
    const linkFindings = result.findings.filter((f) => f.rule === 'link-resolve');
    expect(linkFindings).toHaveLength(1);
    expect(linkFindings[0].message).toContain('docs/missing.md');
  });
});

describe('env-drift', () => {
  it('warns on .env.example var unused in source', () => {
    write('.env.example', 'UNUSED=1\n');
    write('src/index.ts', 'export const x = 1;\n');
    write('README.md', '# x\n');
    const result = check({ root: dir });
    expect(result.findings.some((f) => f.rule === 'env-drift' && f.message.includes('UNUSED'))).toBe(true);
  });
  it('warns on documented var missing everywhere', () => {
    write('README.md', 'Set `GHOST_VAR`.\n');
    const result = check({ root: dir });
    expect(result.findings.some((f) => f.rule === 'env-drift' && f.message.includes('GHOST_VAR'))).toBe(true);
  });
});

describe('cli-help', () => {
  it('errors on documented flag missing from help', () => {
    write('fixtures/cli-help.txt', 'Usage: demo\n  --verbose   Enable verbose\n');
    write('docdrift.config.json', JSON.stringify({ cliHelpFile: 'fixtures/cli-help.txt' }));
    write('README.md', 'Use `--verbose` and `--bogus`.\n');
    const result = check({ root: dir });
    const f = result.findings.filter((x) => x.rule === 'cli-help');
    expect(f).toHaveLength(1);
    expect(f[0].message).toContain('--bogus');
  });
});

describe('openapi', () => {
  it('errors on documented path missing from spec', () => {
    write('fixtures/openapi.json', JSON.stringify({ paths: { '/users': {} } }));
    write('docdrift.config.json', JSON.stringify({ openapiFile: 'fixtures/openapi.json' }));
    write('README.md', 'See `/users` and `/missing`.\n');
    const result = check({ root: dir });
    const f = result.findings.filter((x) => x.rule === 'openapi');
    expect(f).toHaveLength(1);
    expect(f[0].message).toContain('/missing');
  });
});

describe('i18n-sync', () => {
  it('errors on heading mismatch', () => {
    write('README.md', '# A\n\n## B\n');
    write('docs/guide.md', '# A\n');
    write('docdrift.config.json', JSON.stringify({ i18n: { source: 'README.md', translations: ['docs/guide.md'] } }));
    const result = check({ root: dir });
    expect(result.findings.some((f) => f.rule === 'i18n-sync' && f.severity === 'error')).toBe(true);
  });
});

describe('signature-docstring', () => {
  it('errors on documented-but-missing param', () => {
    write('src/index.ts', '/**\n * @param ghost\n */\nexport function f(a: string): void {}\n');
    write('README.md', '# x\n');
    const result = check({ root: dir });
    expect(result.findings.some((f) => f.rule === 'signature-docstring' && f.severity === 'error')).toBe(true);
  });
});

describe('ignore markers and checks filter', () => {
  it('suppresses findings on marked lines', () => {
    write('package.json', JSON.stringify({ name: 'x', scripts: {} }));
    write('README.md', '```sh docdrift-ignore\nnpm run nope\n```\n');
    const result = check({ root: dir });
    expect(result.findings.filter((f) => f.rule === 'readme-fence')).toHaveLength(0);
  });
  it('checks filter limits enabled rules', () => {
    write('package.json', JSON.stringify({ name: 'x', scripts: {} }));
    write('README.md', '```sh\nnpm run nope\n```\n');
    write('docdrift.config.json', JSON.stringify({ checks: ['link-resolve'] }));
    const result = check({ root: dir });
    expect(result.findings.every((f) => f.rule === 'link-resolve')).toBe(true);
  });
});
