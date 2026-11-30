import { describe, it, expect, afterEach } from 'vitest';
import { startDashboard, renderDashboardHtml } from './dashboard.js';
import type { Server } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const demoRoot = join(here, '..', '..', '..', 'fixtures', 'demo-repo');

describe('dashboard', () => {
  let server: Server | undefined;
  afterEach(() => { server?.close(); server = undefined; });

  it('renders HTML with summary cards and findings', () => {
    const html = renderDashboardHtml([
      { rule: 'env-drift', severity: 'warning', message: 'x', file: 'README.md', line: 3 },
      { rule: 'link-resolve', severity: 'error', message: 'y', file: 'README.md' },
    ], '/tmp/demo');
    expect(html).toContain('DocDrift');
    expect(html).toContain('/tmp/demo');
    expect(html).toContain('env-drift');
    expect(html).toContain('link-resolve');
    expect(html).toContain('<div class="n">2</div>');
  });

  it('serves HTML and JSON over HTTP', async () => {
    server = await startDashboard({ root: demoRoot, port: 0 });
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const html = await fetch(`http://127.0.0.1:${port}/`).then((r) => r.text());
    expect(html).toContain('DocDrift');
    const json = await fetch(`http://127.0.0.1:${port}/report.json`).then((r) => r.json());
    expect(json.summary).toBeDefined();
    expect(json.summary.total).toBe(json.findings.length);
    const health = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.json());
    expect(health.ok).toBe(true);
    const missing = await fetch(`http://127.0.0.1:${port}/nope`);
    expect(missing.status).toBe(404);
  });
});
