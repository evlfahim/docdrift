export function isExternalTarget(target: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//');
}

export function stripAnchor(target: string): string {
  const idx = target.indexOf('#');
  return idx === -1 ? target : target.slice(0, idx);
}

export function resolveLink(fromFile: string, target: string): string {
  const clean = stripAnchor(target);
  // fromFile is relative to root; resolve relative to its dir
  const slash = fromFile.lastIndexOf('/');
  const dir = slash === -1 ? '' : fromFile.slice(0, slash);
  const parts = (dir ? dir + '/' : '') + clean;
  const stack: string[] = [];
  for (const seg of parts.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') stack.pop();
    else stack.push(seg);
  }
  return stack.join('/');
}
