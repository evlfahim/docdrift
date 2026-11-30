import type { Finding } from './index.js';

/**
 * Filter findings whose line contains an ignore marker.
 * Marker syntax: `docdrift-ignore` (optionally `docdrift-ignore:<rule>`).
 * A finding is suppressed if the marker appears on the finding's line
 * (or, when the finding has no line, anywhere in the file).
 */
export function applyIgnoreMarkers(
  findings: Finding[],
  linesByFile: Map<string, string[]>,
  markers: string[]
): Finding[] {
  if (!markers.length) return findings;
  return findings.filter((f) => {
    const file = f.file;
    if (!file) return true;
    const lines = linesByFile.get(file);
    if (!lines) return true;
    const lineText = f.line != null ? lines[f.line - 1] : lines.join('\n');
    if (!lineText) return true;
    for (const marker of markers) {
      const idx = lineText.indexOf(marker);
      if (idx === -1) continue;
      // optional rule suffix: docdrift-ignore:rule-name
      const rest = lineText.slice(idx + marker.length);
      const ruleMatch = rest.match(/^:([\w-]+)/);
      if (ruleMatch) {
        if (ruleMatch[1] === f.rule || ruleMatch[1] === '*') return false;
        continue;
      }
      return false;
    }
    return true;
  });
}

export function filterByRules(findings: Finding[], ignoreRules: string[]): Finding[] {
  if (!ignoreRules.length) return findings;
  const skip = new Set(ignoreRules);
  return findings.filter((f) => !skip.has(f.rule));
}
