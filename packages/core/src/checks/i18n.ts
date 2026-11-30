export interface I18nFinding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

export interface DocStructure {
  headingLevels: number[];
  fenceCount: number;
  linkCount: number;
  listItemCount: number;
}

/** Extract the structural skeleton of a markdown document (language-independent). */
export function extractStructure(markdown: string): DocStructure {
  const lines = markdown.split(/\r?\n/);
  const headingLevels: number[] = [];
  let fenceCount = 0;
  let linkCount = 0;
  let listItemCount = 0;
  let inFence = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      if (!inFence) fenceCount++;
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (/^#{1,6}\s+/.test(line)) {
      headingLevels.push(line.match(/^(#{1,6})/)![1].length);
      continue;
    }
    const linkRe = /!?\[[^\]]*\]\([^)]+\)/g;
    const links = line.match(linkRe);
    if (links) linkCount += links.length;
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) listItemCount++;
  }
  return { headingLevels, fenceCount, linkCount, listItemCount };
}

/**
 * Compare a translated doc against its source doc structurally.
 * Error: heading count/level-sequence mismatch (missing or extra sections).
 * Warning: fence/link/list-item count mismatch.
 */
export function checkI18nSync(
  source: string,
  translations: { file: string; content: string }[]
): I18nFinding[] {
  const src = extractStructure(source);
  const findings: I18nFinding[] = [];
  for (const t of translations) {
    const tr = extractStructure(t.content);
    if (tr.headingLevels.length !== src.headingLevels.length) {
      findings.push({
        rule: 'i18n-sync',
        severity: 'error',
        message: `Heading count mismatch: source has ${src.headingLevels.length}, translation has ${tr.headingLevels.length}`,
        file: t.file,
      });
    } else {
      for (let i = 0; i < src.headingLevels.length; i++) {
        if (src.headingLevels[i] !== tr.headingLevels[i]) {
          findings.push({
            rule: 'i18n-sync',
            severity: 'error',
            message: `Heading level mismatch at position ${i + 1}: source h${src.headingLevels[i]}, translation h${tr.headingLevels[i]}`,
            file: t.file,
          });
          break;
        }
      }
    }
    if (tr.fenceCount !== src.fenceCount) {
      findings.push({
        rule: 'i18n-sync',
        severity: 'warning',
        message: `Code fence count mismatch: source has ${src.fenceCount}, translation has ${tr.fenceCount}`,
        file: t.file,
      });
    }
    if (tr.linkCount !== src.linkCount) {
      findings.push({
        rule: 'i18n-sync',
        severity: 'warning',
        message: `Link count mismatch: source has ${src.linkCount}, translation has ${tr.linkCount}`,
        file: t.file,
      });
    }
    if (tr.listItemCount !== src.listItemCount) {
      findings.push({
        rule: 'i18n-sync',
        severity: 'warning',
        message: `List item count mismatch: source has ${src.listItemCount}, translation has ${tr.listItemCount}`,
        file: t.file,
      });
    }
  }
  return findings;
}
