import { createServer, type Server } from 'node:http';
import { check, toJsonReport, type Finding } from '@docdrift/core';

export interface DashboardOptions {
  root: string;
  port?: number;
  host?: string;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function renderDashboardHtml(findings: Finding[], root: string): string {
  const report = toJsonReport(findings);
  const byRule = new Map<string, number>();
  for (const f of findings) byRule.set(f.rule, (byRule.get(f.rule) ?? 0) + 1);
  const ruleRows = [...byRule.entries()].sort((a, b) => b[1] - a[1])
    .map(([rule, n]) => `<tr><td>${escapeHtml(rule)}</td><td class="num">${n}</td></tr>`).join('\n');
  const findingRows = findings.map((f) => {
    const loc = f.file ? `${escapeHtml(f.file)}${f.line != null ? `:${f.line}` : ''}` : '(unknown)';
    return `<tr class="sev-${f.severity}"><td><span class="badge ${f.severity}">${f.severity}</span></td><td>${escapeHtml(f.rule)}</td><td>${loc}</td><td>${escapeHtml(f.message)}</td></tr>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>DocDrift — ${escapeHtml(root)}</title>
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body { font-family: ui-sans-serif, system-ui, sans-serif; margin: 0; background: #0f1115; color: #e6e8ee; }
  header { padding: 2rem; border-bottom: 1px solid #262a33; }
  h1 { margin: 0 0 .25rem; font-size: 1.6rem; }
  .root { color: #9aa3b2; font-family: ui-monospace, monospace; font-size: .85rem; }
  main { max-width: 1100px; margin: 0 auto; padding: 1.5rem 2rem 3rem; }
  .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: .75rem; margin-bottom: 1.5rem; }
  .card { background: #171a21; border: 1px solid #262a33; border-radius: 10px; padding: 1rem; }
  .card .n { font-size: 1.8rem; font-weight: 700; }
  .card .l { color: #9aa3b2; font-size: .8rem; text-transform: uppercase; letter-spacing: .05em; }
  .card.errors .n { color: #ff6b6b; } .card.warnings .n { color: #ffb454; } .card.infos .n { color: #6cb6ff; }
  h2 { font-size: 1rem; text-transform: uppercase; letter-spacing: .08em; color: #9aa3b2; margin: 1.5rem 0 .5rem; }
  table { width: 100%; border-collapse: collapse; font-size: .9rem; }
  th, td { text-align: left; padding: .45rem .5rem; border-bottom: 1px solid #262a33; vertical-align: top; }
  th { color: #9aa3b2; font-size: .75rem; text-transform: uppercase; letter-spacing: .05em; }
  td.num { text-align: right; font-variant-numeric: tabular-nums; }
  .badge { display: inline-block; padding: .1rem .5rem; border-radius: 999px; font-size: .7rem; font-weight: 700; text-transform: uppercase; }
  .badge.error { background: #3d1d1d; color: #ff8a8a; } .badge.warning { background: #3a2a14; color: #ffc06b; } .badge.info { background: #16283a; color: #7cc0ff; }
  tr.sev-error td:first-child { border-left: 3px solid #ff6b6b; }
  tr.sev-warning td:first-child { border-left: 3px solid #ffb454; }
  tr.sev-info td:first-child { border-left: 3px solid #6cb6ff; }
  .empty { color: #9aa3b2; padding: 1rem 0; }
  a { color: #7cc0ff; }
</style>
</head>
<body>
<header>
  <h1>DocDrift</h1>
  <div class="root">${escapeHtml(root)}</div>
</header>
<main>
  <div class="cards">
    <div class="card"><div class="n">${report.summary.total}</div><div class="l">Total</div></div>
    <div class="card errors"><div class="n">${report.summary.errors}</div><div class="l">Errors</div></div>
    <div class="card warnings"><div class="n">${report.summary.warnings}</div><div class="l">Warnings</div></div>
    <div class="card infos"><div class="n">${report.summary.infos}</div><div class="l">Infos</div></div>
  </div>
  <h2>Findings by rule</h2>
  ${ruleRows ? `<table><thead><tr><th>Rule</th><th>Count</th></tr></thead><tbody>${ruleRows}</tbody></table>` : '<div class="empty">No findings.</div>'}
  <h2>All findings</h2>
  ${findingRows ? `<table><thead><tr><th>Severity</th><th>Rule</th><th>Location</th><th>Message</th></tr></thead><tbody>${findingRows}</tbody></table>` : '<div class="empty">No findings — docs are in sync.</div>'}
  <p><a href="/report.json">Download JSON report</a></p>
</main>
</body>
</html>`;
}

export function startDashboard(opts: DashboardOptions): Promise<Server> {
  const host = opts.host ?? '127.0.0.1';
  const port = opts.port ?? 4173;
  const result = check({ root: opts.root });
  const html = renderDashboardHtml(result.findings, opts.root);
  const json = JSON.stringify(toJsonReport(result.findings), null, 2);
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://${host}:${port}`);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
    } else if (url.pathname === '/report.json') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(json);
    } else if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end('{"ok":true}');
    } else {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}
