export interface OpenApiFinding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

/** Extract path keys from an OpenAPI spec (JSON). */
export function parseOpenApiPaths(spec: unknown): string[] {
  if (!spec || typeof spec !== 'object') return [];
  const paths = (spec as Record<string, unknown>).paths;
  if (!paths || typeof paths !== 'object') return [];
  return Object.keys(paths as Record<string, unknown>);
}

/** Extract documented API paths from markdown (inline code + fenced blocks). */
export function extractDocumentedPaths(markdown: string): { path: string; line: number }[] {
  const out: { path: string; line: number }[] = [];
  const lines = markdown.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const re = /(?<![\w/.-])(\/[a-zA-Z0-9_\-./{}]+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) {
      const p = m[1].replace(/[.,;:)]+$/, '');
      if (p.length > 1 && !p.startsWith('//')) out.push({ path: p, line: i + 1 });
    }
  }
  return out;
}

/**
 * Verify documented API paths against the OpenAPI spec.
 * Error: documented path not present in the spec (stale doc).
 */
export function checkOpenApiPaths(
  spec: unknown,
  documented: { path: string; line?: number }[],
  file?: string
): OpenApiFinding[] {
  const actual = new Set(parseOpenApiPaths(spec));
  const findings: OpenApiFinding[] = [];
  const seen = new Set<string>();
  for (const d of documented) {
    const p = d.path.split('?')[0];
    if (seen.has(p)) continue;
    seen.add(p);
    if (!actual.has(p)) {
      findings.push({
        rule: 'openapi',
        severity: 'error',
        message: `Documented path "${p}" is not present in the OpenAPI spec`,
        file,
        line: d.line,
      });
    }
  }
  return findings;
}
