import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseCliHelpFlags, extractDocumentedFlags, checkCliHelp } from './cliHelp.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = join(here, '../../../../fixtures/demo-repo/fixtures/cli-help.txt');

describe('cliHelp', () => {
  it('parses flags from help output fixture', () => {
    const out = readFileSync(fixture, 'utf8');
    const flags = parseCliHelpFlags(out);
    expect(flags).toContain('--verbose');
    expect(flags).toContain('--output');
    expect(flags).toContain('--help');
    expect(flags).toContain('-h');
  });

  it('extracts documented flags from markdown', () => {
    const md = 'Run `demo --verbose` and `demo --output out.txt`.\n```sh\ndemo --verbose\n```\n';
    const doc = extractDocumentedFlags(md);
    expect(doc.map(d => d.flag)).toContain('--verbose');
    expect(doc.map(d => d.flag)).toContain('--output');
  });

  it('flags stale documented flags as errors', () => {
    const out = readFileSync(fixture, 'utf8');
    const findings = checkCliHelp(out, [{ flag: '--verbose', line: 1 }, { flag: '--stale', line: 2 }]);
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toContain('--stale');
    expect(findings[0].severity).toBe('error');
  });

  it('passes when all documented flags exist', () => {
    const out = readFileSync(fixture, 'utf8');
    const findings = checkCliHelp(out, [{ flag: '--verbose' }, { flag: '--output' }]);
    expect(findings).toEqual([]);
  });
});
