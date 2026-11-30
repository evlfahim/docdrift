import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { loadConfig, type DocDriftConfig } from './config.js';
import { applyIgnoreMarkers, filterByRules } from './ignore.js';
import { parseMarkdown } from './parsers/markdown.js';
import { parseEnvExample, parseSourceEnvUsage } from './parsers/env.js';
import { parsePackageJson } from './parsers/packageJson.js';
import { isExternalTarget, resolveLink } from './parsers/links.js';
import { analyzeSignatures } from './signatures.js';
import { checkCliHelp, extractDocumentedFlags, parseCliHelpFlags } from './checks/cliHelp.js';
import { checkOpenApiPaths, extractDocumentedPaths, parseOpenApiPaths } from './checks/openapi.js';
import { checkI18nSync } from './checks/i18n.js';

export interface Finding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

export interface CheckOptions {
  root: string;
  config?: DocDriftConfig;
}

export interface CheckResult {
  findings: Finding[];
  config: DocDriftConfig;
}

function walk(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function readText(path: string): string {
  return readFileSync(path, 'utf8');
}

function discoverDocs(root: string, cfg: DocDriftConfig): string[] {
  if (cfg.docs.length) return cfg.docs.filter((d) => existsSync(join(root, d)));
  const docs: string[] = [];
  const readme = join(root, 'README.md');
  if (existsSync(readme)) docs.push('README.md');
  const docsDir = join(root, 'docs');
  if (existsSync(docsDir)) {
    for (const f of walk(docsDir)) {
      if (f.endsWith('.md')) docs.push(relative(root, f));
    }
  }
  return docs;
}

function checkDocs(root: string, cfg: DocDriftConfig): { findings: Finding[]; linesByFile: Map<string, string[]> } {
  const findings: Finding[] = [];
  const linesByFile = new Map<string, string[]>();
  const docs = discoverDocs(root, cfg);

  // env vars (repo-wide)
  const envExamplePath = join(root, '.env.example');
  if (existsSync(envExamplePath) && !linesByFile.has('.env.example')) {
    linesByFile.set('.env.example', readText(envExamplePath).split(/\r?\n/));
  }
  const envVars = existsSync(envExamplePath)
    ? parseEnvExample(readText(envExamplePath)).map((v) => v.name)
    : [];
  const sourceEnv = new Set<string>();
  const srcDir = join(root, 'src');
  if (existsSync(srcDir)) {
    for (const f of walk(srcDir)) {
      if (!/\.(ts|js|mjs|cjs|py)$/.test(f)) continue;
      for (const u of parseSourceEnvUsage(readText(f))) sourceEnv.add(u.name);
    }
  }
  for (const name of envVars) {
    if (!sourceEnv.has(name)) {
      findings.push({
        rule: 'env-drift',
        severity: 'warning',
        message: `Env var "${name}" in .env.example is never used in source code`,
        file: '.env.example',
      });
    }
  }

  // package.json scripts
  const pkgPath = join(root, 'package.json');
  let scripts: Record<string, string> = {};
  if (existsSync(pkgPath)) {
    try {
      scripts = parsePackageJson(readText(pkgPath)).scripts;
    } catch { /* ignore */ }
  }

  for (const doc of docs) {
    const abs = join(root, doc);
    const content = readText(abs);
    linesByFile.set(doc, content.split(/\r?\n/));
    const parsed = parseMarkdown(content);

    // README code fences: `npm run <script>` / `npm test` / `npm ci` etc.
    for (const fence of parsed.fences) {
      const re = /npm\s+(?:run\s+)?([a-zA-Z][\w-]*)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(fence.code)) !== null) {
        const script = m[1];
        if (['install', 'ci', 'test', 'start', 'build', 'run'].includes(script)) continue;
        if (!(script in scripts)) {
          findings.push({
            rule: 'readme-fence',
            severity: 'error',
            message: `Fenced command references missing package script "${script}"`,
            file: doc,
            line: fence.line,
          });
        }
      }
    }

    // Markdown links resolve
    for (const link of parsed.links) {
      if (isExternalTarget(link.target)) continue;
      const target = resolveLink(doc, link.target);
      if (!target) continue; // pure anchor
      if (!existsSync(join(root, target))) {
        findings.push({
          rule: 'link-resolve',
          severity: 'error',
          message: `Link target "${link.target}" does not exist`,
          file: doc,
          line: link.line,
        });
      }
    }

    // Env var drift: documented env vars vs .env.example vs source usage
    const inlineEnv = new Set<string>();
    for (const ic of parsed.inlineCode) {
      const m = ic.code.match(/^([A-Z][A-Z0-9_]{2,})$/);
      if (m) inlineEnv.add(m[1]);
    }
    for (const name of inlineEnv) {
      if (!envVars.includes(name) && !sourceEnv.has(name)) {
        findings.push({
          rule: 'env-drift',
          severity: 'warning',
          message: `Documented env var "${name}" is missing from .env.example and source code`,
          file: doc,
        });
      }
    }

    // CLI help check
    if (cfg.cliHelpFile) {
      const helpPath = join(root, cfg.cliHelpFile);
      if (existsSync(helpPath)) {
        const help = readText(helpPath);
        const documented = extractDocumentedFlags(content);
        for (const f of checkCliHelp(help, documented, doc)) findings.push(f);
      }
    }

    // OpenAPI check
    if (cfg.openapiFile) {
      const specPath = join(root, cfg.openapiFile);
      if (existsSync(specPath)) {
        let spec: unknown;
        try { spec = JSON.parse(readText(specPath)); } catch { spec = null; }
        if (spec) {
          const documented = extractDocumentedPaths(content);
          for (const f of checkOpenApiPaths(spec, documented, doc)) findings.push(f);
        }
      }
    }
  }

  // i18n sync
  if (cfg.i18n) {
    const srcPath = join(root, cfg.i18n.source);
    if (existsSync(srcPath)) {
      const src = readText(srcPath);
      const translations: { file: string; content: string }[] = [];
      for (const t of cfg.i18n.translations) {
        const tPath = join(root, t);
        if (existsSync(tPath)) translations.push({ file: t, content: readText(tPath) });
      }
      for (const f of checkI18nSync(src, translations)) findings.push(f);
    }
  }

  // Signature/docstring drift across source files
  if (existsSync(srcDir)) {
    for (const f of walk(srcDir)) {
      if (!/\.(ts|js|mjs|cjs|py)$/.test(f)) continue;
      const rel = relative(root, f);
      const content = readText(f);
      if (!linesByFile.has(rel)) linesByFile.set(rel, content.split(/\r?\n/));
      for (const finding of analyzeSignatures(content, rel)) findings.push(finding);
    }
  }

  return { findings, linesByFile };
}

export function check(options: CheckOptions): CheckResult {
  const cfg = options.config ?? loadConfig(options.root);
  const { findings, linesByFile } = checkDocs(options.root, cfg);
  const enabled = cfg.checks.length ? new Set(cfg.checks) : null;
  const filtered = findings.filter((f) => !enabled || enabled.has(f.rule));
  const ruleFiltered = filterByRules(filtered, cfg.ignoreRules);
  const final = applyIgnoreMarkers(ruleFiltered, linesByFile, cfg.ignoreMarkers);
  return { findings: final, config: cfg };
}

export * from './parsers/index.js';
export * from './checks/index.js';
export * from './signatures.js';
export * from './config.js';
export * from './ignore.js';
export * from './reporter.js';
