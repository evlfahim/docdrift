import { describe, it, expect } from 'vitest';
import { extractStructure, checkI18nSync } from './i18n.js';

const source = [
  '# Title',
  '',
  'Intro paragraph with [a link](https://example.com).',
  '',
  '## Section',
  '',
  '- item one',
  '- item two',
  '',
  '```sh',
  'demo --verbose',
  '```',
  '',
  '## Another',
  '',
  'Text.',
].join('\n');

describe('i18n', () => {
  it('extracts structural skeleton', () => {
    const s = extractStructure(source);
    expect(s.headingLevels).toEqual([1, 2, 2]);
    expect(s.fenceCount).toBe(1);
    expect(s.linkCount).toBe(1);
    expect(s.listItemCount).toBe(2);
  });

  it('passes when translation matches structure', () => {
    const translation = [
      '# Titel',
      '',
      'Intro mit [einem Link](https://example.com).',
      '',
      '## Abschnitt',
      '',
      '- Punkt eins',
      '- Punkt zwei',
      '',
      '```sh',
      'demo --verbose',
      '```',
      '',
      '## Noch einer',
      '',
      'Text.',
    ].join('\n');
    expect(checkI18nSync(source, [{ file: 'README.de.md', content: translation }])).toEqual([]);
  });

  it('flags missing headings as errors', () => {
    const translation = '# Titel\n\n## Abschnitt\n\nText.\n';
    const findings = checkI18nSync(source, [{ file: 'README.de.md', content: translation }]);
    expect(findings.some(f => f.rule === 'i18n-sync' && f.severity === 'error')).toBe(true);
  });

  it('flags heading level mismatch', () => {
    const translation = source.replace('## Another', '### Another');
    const findings = checkI18nSync(source, [{ file: 'README.de.md', content: translation }]);
    expect(findings.some(f => f.message.includes('level mismatch'))).toBe(true);
  });

  it('flags fence count mismatch as warning', () => {
    const translation = source.replace('```sh\ndemo --verbose\n```\n', '');
    const findings = checkI18nSync(source, [{ file: 'README.de.md', content: translation }]);
    expect(findings.some(f => f.severity === 'warning' && f.message.includes('fence'))).toBe(true);
  });
});
