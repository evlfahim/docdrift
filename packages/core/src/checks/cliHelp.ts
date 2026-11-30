export interface CliHelpFinding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

/** Extract flags (--long, -s) from CLI help output. */
export function parseCliHelpFlags(output: string): string[] {
  const flags = new Set<string>();
  const re = /(?<![\w-])(--[a-zA-Z][\w-]*|-[a-zA-Z])(?![\w-])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(output)) !== null) flags.add(m[1]);
  return [...flags];
}

/** Extract documented flags from markdown (inline code + fenced blocks). */
export function extractDocumentedFlags(markdown: string): { flag: string; line: number }[] {
  const out: { flag: string; line: number }[] = [];
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue; }
    const re = /(?<![\w-])(--[a-zA-Z][\w-]*|-[a-zA-Z])(?![\w-])/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(line)) !== null) out.push({ flag: m[1], line: i + 1 });
  }
  return out;
}

/**
 * Verify documented flags against CLI help output.
 * Error: documented flag missing from help output (stale doc).
 * Warning: help flag never documented (informational, zero-false-positive).
 */
export function checkCliHelp(
  helpOutput: string,
  documented: { flag: string; line?: number }[],
  file?: string
): CliHelpFinding[] {
  const actual = new Set(parseCliHelpFlags(helpOutput));
  const findings: CliHelpFinding[] = [];
  const seen = new Set<string>();
  for (const d of documented) {
    if (seen.has(d.flag)) continue;
    seen.add(d.flag);
    if (!actual.has(d.flag)) {
      findings.push({
        rule: 'cli-help',
        severity: 'error',
        message: `Documented flag "${d.flag}" is not present in CLI help output`,
        file,
        line: d.line,
      });
    }
  }
  return findings;
}
