export interface PackageJsonInfo {
  name?: string;
  scripts: Record<string, string>;
  raw: Record<string, unknown>;
}

export function parsePackageJson(source: string): PackageJsonInfo {
  const raw = JSON.parse(source) as Record<string, unknown>;
  const scripts = (raw.scripts ?? {}) as Record<string, string>;
  return { name: typeof raw.name === 'string' ? raw.name : undefined, scripts, raw };
}
