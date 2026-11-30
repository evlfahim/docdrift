import { describe, it, expect } from 'vitest';
import { parseMarkdown } from './markdown.js';
import { parseEnvExample, parseSourceEnvUsage } from './env.js';
import { parsePackageJson } from './packageJson.js';
import { isExternalTarget, stripAnchor, resolveLink } from './links.js';

describe('parseMarkdown', () => {
  it('extracts fences, headings, links, inline code', () => {
    const src = [
      '# Title',
      '',
      'See [guide](docs/guide.md) and ![img](assets/a.png).',
      'Run `npm test`.',
      '```sh',
      'npm run build',
      '```',
      '## Section',
    ].join('\n');
    const r = parseMarkdown(src);
    expect(r.headings.map(h => h.text)).toEqual(['Title', 'Section']);
    expect(r.fences).toHaveLength(1);
    expect(r.fences[0].lang).toBe('sh');
    expect(r.fences[0].code).toBe('npm run build');
    expect(r.links.map(l => l.target)).toEqual(['docs/guide.md', 'assets/a.png']);
    expect(r.links[1].kind).toBe('image');
    expect(r.inlineCode.map(c => c.code)).toEqual(['npm test']);
  });
});

describe('env parsers', () => {
  it('parses .env.example', () => {
    const r = parseEnvExample('# comment\nAPI_KEY=\nexport TOKEN=abc\nBAD LINE\n');
    expect(r.map(v => v.name)).toEqual(['API_KEY', 'TOKEN']);
    expect(r[0].hasValue).toBe(false);
    expect(r[1].hasValue).toBe(true);
  });
  it('parses source env usage', () => {
    const r = parseSourceEnvUsage("const a = process.env.API_KEY;\nconst b = process.env['TOKEN'];\nconst c = import.meta.env.MODE;\n");
    expect(r.map(v => v.name)).toEqual(['API_KEY', 'TOKEN', 'MODE']);
  });
});

describe('parsePackageJson', () => {
  it('reads scripts', () => {
    const r = parsePackageJson('{"name":"x","scripts":{"build":"tsc"}}');
    expect(r.name).toBe('x');
    expect(r.scripts.build).toBe('tsc');
  });
});

describe('links', () => {
  it('detects external and resolves relative', () => {
    expect(isExternalTarget('https://x.com')).toBe(true);
    expect(isExternalTarget('docs/a.md')).toBe(false);
    expect(stripAnchor('a.md#sec')).toBe('a.md');
    expect(resolveLink('docs/guide.md', '../README.md')).toBe('README.md');
  });
});
