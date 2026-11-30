import { describe, it, expect } from 'vitest';
import { check } from './index.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const cliPath = join(here, '..', 'dist', 'cli.js');
const demoRoot = join(here, '..', '..', '..', 'fixtures', 'demo-repo');

describe('cli', () => {
  it('re-exports the core check', () => {
    expect(typeof check).toBe('function');
  });

  it('prints help', () => {
    const out = execFileSync(process.execPath, [cliPath, '--help'], { encoding: 'utf8' });
    expect(out).toContain('Usage: docdrift');
  });

  it('prints version', () => {
    const out = execFileSync(process.execPath, [cliPath, '--version'], { encoding: 'utf8' });
    expect(out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('runs check on the demo fixture (human output)', () => {
    const out = execFileSync(process.execPath, [cliPath, 'check', '--root', demoRoot], { encoding: 'utf8' });
    expect(out).toContain('finding');
  });

  it('emits JSON with summary', () => {
    const out = execFileSync(process.execPath, [cliPath, 'check', '--root', demoRoot, '--json'], { encoding: 'utf8' });
    const report = JSON.parse(out);
    expect(report.summary).toBeDefined();
    expect(report.summary.total).toBe(report.findings.length);
  });
});

describe('cli error paths', () => {
  function run(args: string[]): { code: number; out: string; err: string } {
    try {
      const out = execFileSync(process.execPath, [cliPath, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return { code: 0, out, err: '' };
    } catch (e: any) {
      return { code: e.status ?? 1, out: e.stdout ?? '', err: e.stderr ?? '' };
    }
  }

  it('exits 2 on nonexistent --root', () => {
    const r = run(['check', '--root', '/nonexistent-dir-xyz']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('root not found');
  });

  it('exits 2 on unknown flag', () => {
    const r = run(['check', '--bogus']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('unknown flag');
  });

  it('exits 2 on invalid --port', () => {
    const r = run(['serve', '--port', 'abc']);
    expect(r.code).toBe(2);
    expect(r.err).toContain('invalid --port');
  });

  it('exits 2 on out-of-range --port', () => {
    const r = run(['serve', '--port', '70000']);
    expect(r.code).toBe(2);
  });

  it('exits 2 on missing --root value', () => {
    const r = run(['check', '--root']);
    expect(r.code).toBe(2);
  });
});
