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
