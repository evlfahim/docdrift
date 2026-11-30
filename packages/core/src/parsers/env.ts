export interface EnvVar {
  name: string;
  line: number;
  hasValue: boolean;
}

export function parseEnvExample(source: string): EnvVar[] {
  const out: EnvVar[] = [];
  const lines = source.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw || raw.startsWith('#')) continue;
    const m = raw.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/);
    if (!m) continue;
    out.push({ name: m[1], line: i + 1, hasValue: m[2].trim().length > 0 });
  }
  return out;
}

export function parseSourceEnvUsage(source: string): { name: string; line: number }[] {
  const out: { name: string; line: number }[] = [];
  const lines = source.split(/\r?\n/);
  const re = /(?:process\.env|import\.meta\.env|Deno\.env\.get)\.?(?:\[['"]([A-Za-z_][A-Za-z0-9_]*)['"]\]|\.([A-Za-z_][A-Za-z0-9_]*))|Deno\.env\.get\(['"]([A-Za-z_][A-Za-z0-9_]*)['"]\)/g;
  for (let i = 0; i < lines.length; i++) {
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(lines[i])) !== null) {
      const name = m[1] ?? m[2] ?? m[3];
      if (name) out.push({ name, line: i + 1 });
    }
  }
  return out;
}
