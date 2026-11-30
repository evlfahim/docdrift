import type { Finding } from './index.js';

export interface JsonReport {
  summary: { total: number; errors: number; warnings: number; infos: number };
  findings: Finding[];
}

export function toJsonReport(findings: Finding[]): JsonReport {
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warning').length;
  const infos = findings.filter((f) => f.severity === 'info').length;
  return {
    summary: { total: findings.length, errors, warnings, infos },
    findings,
  };
}

export function toJsonString(findings: Finding[]): string {
  return JSON.stringify(toJsonReport(findings), null, 2);
}

export function toHumanString(findings: Finding[]): string {
  if (!findings.length) return 'docdrift: no findings';
  const lines: string[] = [];
  for (const f of findings) {
    const loc = f.file ? `${f.file}${f.line != null ? `:${f.line}` : ''}` : '(unknown)';
    lines.push(`[${f.severity.toUpperCase()}] ${f.rule} ${loc} — ${f.message}`);
  }
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.filter((f) => f.severity === 'warning').length;
  const infos = findings.filter((f) => f.severity === 'info').length;
  lines.push('');
  lines.push(`${findings.length} finding(s): ${errors} error(s), ${warnings} warning(s), ${infos} info(s)`);
  return lines.join('\n');
}

/** Exit code: 1 if any error-severity finding, else 0. */
export function exitCodeFor(findings: Finding[]): number {
  return findings.some((f) => f.severity === 'error') ? 1 : 0;
}
