import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parseOpenApiPaths, extractDocumentedPaths, checkOpenApiPaths } from './openapi.js';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = join(here, '../../../../fixtures/demo-repo/fixtures/openapi.json');

describe('openapi', () => {
  it('parses paths from spec fixture', () => {
    const spec = JSON.parse(readFileSync(fixture, 'utf8'));
    const paths = parseOpenApiPaths(spec);
    expect(paths).toContain('/users');
    expect(paths).toContain('/users/{id}');
  });

  it('extracts documented paths from markdown', () => {
    const md = 'See `/users` and `/users/{id}` for details.\n';
    const doc = extractDocumentedPaths(md);
    expect(doc.map(d => d.path)).toContain('/users');
    expect(doc.map(d => d.path)).toContain('/users/{id}');
  });

  it('flags stale documented paths as errors', () => {
    const spec = JSON.parse(readFileSync(fixture, 'utf8'));
    const findings = checkOpenApiPaths(spec, [{ path: '/users', line: 1 }, { path: '/orders', line: 2 }]);
    expect(findings).toHaveLength(1);
    expect(findings[0].message).toContain('/orders');
    expect(findings[0].severity).toBe('error');
  });

  it('passes when all documented paths exist', () => {
    const spec = JSON.parse(readFileSync(fixture, 'utf8'));
    const findings = checkOpenApiPaths(spec, [{ path: '/users' }, { path: '/users/{id}' }]);
    expect(findings).toEqual([]);
  });
});
