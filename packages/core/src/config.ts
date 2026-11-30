import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export interface DocDriftConfig {
  /** Marker substrings that suppress findings on the line containing them. */
  ignoreMarkers: string[];
  /** Rule names to skip entirely. */
  ignoreRules: string[];
  /** Check names to enable (empty = all). */
  checks: string[];
  /** Doc files to scan (relative to root). Empty = auto-discover README.md + docs/**\/*.md. */
  docs: string[];
  /** Path to CLI help output fixture (relative to root). */
  cliHelpFile?: string;
  /** Path to OpenAPI spec (relative to root). */
  openapiFile?: string;
  /** i18n sync: source doc + translation docs (relative to root). */
  i18n?: { source: string; translations: string[] };
}

export const DEFAULT_CONFIG: DocDriftConfig = {
  ignoreMarkers: ['docdrift-ignore'],
  ignoreRules: [],
  checks: [],
  docs: [],
};

export function loadConfig(root: string): DocDriftConfig {
  const path = join(root, 'docdrift.config.json');
  if (!existsSync(path)) return { ...DEFAULT_CONFIG };
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch (err) {
    throw new Error(`Failed to parse docdrift.config.json: ${(err as Error).message}`);
  }
  const cfg: DocDriftConfig = { ...DEFAULT_CONFIG };
  if (Array.isArray(raw.ignoreMarkers)) cfg.ignoreMarkers = raw.ignoreMarkers.filter((x): x is string => typeof x === 'string');
  if (Array.isArray(raw.ignoreRules)) cfg.ignoreRules = raw.ignoreRules.filter((x): x is string => typeof x === 'string');
  if (Array.isArray(raw.checks)) cfg.checks = raw.checks.filter((x): x is string => typeof x === 'string');
  if (Array.isArray(raw.docs)) cfg.docs = raw.docs.filter((x): x is string => typeof x === 'string');
  if (typeof raw.cliHelpFile === 'string') cfg.cliHelpFile = raw.cliHelpFile;
  if (typeof raw.openapiFile === 'string') cfg.openapiFile = raw.openapiFile;
  if (raw.i18n && typeof raw.i18n === 'object') {
    const i18n = raw.i18n as Record<string, unknown>;
    if (typeof i18n.source === 'string' && Array.isArray(i18n.translations)) {
      cfg.i18n = {
        source: i18n.source,
        translations: i18n.translations.filter((x): x is string => typeof x === 'string'),
      };
    }
  }
  return cfg;
}
