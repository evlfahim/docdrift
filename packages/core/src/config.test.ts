import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, DEFAULT_CONFIG } from './config.js';
import { applyIgnoreMarkers, filterByRules } from './ignore.js';
import { toJsonString, toHumanString, exitCodeFor } from './reporter.js';
import { check } from './index.js';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'docdrift-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

describe('loadConfig', () => {
  it('returns defaults when no config file', () => {
    expect(loadConfig(dir)).toEqual(DEFAULT_CONFIG);
  });
  it('parses docdrift.config.json', () => {
    writeFileSync(join(dir, 'docdrift.config.json'), JSON.stringify({
      ignoreMarkers: ['skip'], ignoreRules: ['i18n-sync'], checks: ['cli-help'],
      docs: ['README.md'], cliHelpFile: 'fixtures/cli-help.txt',
      openapiFile: 'fixtures/openapi.json',
      i18n: { source: 'README.md', translations: ['docs/guide.md'] },
    }));
    const cfg = loadConfig(dir);
    expect(cfg.ignoreMarkers).toEqual(['skip']);
    expect(cfg.ignoreRules).toEqual(['i18n-sync']);
    expect(cfg.checks).toEqual(['cli-help']);
    expect(cfg.cliHelpFile).toBe('fixtures/cli-help.txt');
    expect(cfg.i18n?.translations).toEqual(['docs/guide.md']);
  });
  it('throws on invalid JSON', () => {
    writeFileSync(join(dir, 'docdrift.config.json'), '{bad');
    expect(() => loadConfig(dir)).toThrow();
  });
});

describe('ignore markers', () => {
  it('suppresses findings on lines with marker', () => {
    const lines = new Map([['a.md', ['line one', 'line two docdrift-ignore']]]);
    const findings = [
      { rule: 'r', severity: 'error' as const, message: 'm', file: 'a.md', line: 1 },
      { rule: 'r', severity: 'error' as const, message: 'm', file: 'a.md', line: 2 },
    ];
    expect(applyIgnoreMarkers(findings, lines, ['docdrift-ignore'])).toHaveLength(1);
  });
  it('supports rule-specific markers', () => {
    const lines = new Map([['a.md', ['x docdrift-ignore:other']]]);
    const findings = [{ rule: 'r', severity: 'error' as const, message: 'm', file: 'a.md', line: 1 }];
    expect(applyIgnoreMarkers(findings, lines, ['docdrift-ignore'])).toHaveLength(1);
    const findings2 = [{ rule: 'other', severity: 'error' as const, message: 'm', file: 'a.md', line: 1 }];
    expect(applyIgnoreMarkers(findings2, lines, ['docdrift-ignore'])).toHaveLength(0);
  });
});

describe('filterByRules', () => {
  it('drops ignored rules', () => {
    const findings = [
      { rule: 'a', severity: 'error' as const, message: 'm' },
      { rule: 'b', severity: 'error' as const, message: 'm' },
    ];
    expect(filterByRules(findings, ['a'])).toHaveLength(1);
  });
});

describe('reporter', () => {
  it('produces JSON with summary', () => {
    const out = JSON.parse(toJsonString([{ rule: 'r', severity: 'error', message: 'm' }]));
    expect(out.summary.errors).toBe(1);
    expect(out.findings).toHaveLength(1);
  });
  it('human output mentions findings', () => {
    expect(toHumanString([{ rule: 'r', severity: 'error', message: 'm', file: 'f.md', line: 3 }])).toContain('f.md:3');
  });
  it('exit code 1 on error, 0 otherwise', () => {
    expect(exitCodeFor([{ rule: 'r', severity: 'error', message: 'm' }])).toBe(1);
    expect(exitCodeFor([{ rule: 'r', severity: 'warning', message: 'm' }])).toBe(0);
  });
});

describe('check pipeline', () => {
  it('runs against a fixture repo', () => {
    const result = check({ root: join(__dirname, '../../../fixtures/demo-repo') });
    expect(result.findings).toBeDefined();
    expect(result.config).toBeDefined();
  });
});
