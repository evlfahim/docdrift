export interface SignatureFinding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

interface JsDocBlock {
  text: string;
  line: number;
}

interface JsFunction {
  name: string;
  params: string[];
  returnType?: string;
  line: number;
}

function lineOf(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (source[i] === '\n') line++;
  return line;
}

function splitTopLevel(s: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function paramName(raw: string): string | null {
  let p = raw.trim();
  if (!p) return null;
  p = p.replace(/^\.\.\./, '').trim();
  // destructured param: { a, b } or [a, b]
  const destructure = p.match(/^[\{\[](.*)[\}\]]$/);
  if (destructure) {
    // take first inner name as representative
    const inner = destructure[1].split(',')[0].trim().split(/[:=]/)[0].trim();
    return inner || null;
  }
  p = p.split('=')[0].trim(); // default value
  p = p.split(':')[0].trim(); // type annotation
  p = p.replace(/\?$/, '').trim(); // optional marker
  const m = p.match(/([A-Za-z_$][\w$]*)$/);
  return m ? m[1] : null;
}

function parseJsDocParams(text: string): string[] {
  const names: string[] = [];
  const re = /@param\s+(?:\{[^}]*\})?\s*([A-Za-z_$][\w$]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) names.push(m[1]);
  return names;
}

function hasReturnsTag(text: string): boolean {
  return /@returns?\b/.test(text);
}

function findJsFunctions(source: string): { doc: JsDocBlock; fn: JsFunction }[] {
  const out: { doc: JsDocBlock; fn: JsFunction }[] = [];
  const docRe = /\/\*\*([\s\S]*?)\*\//g;
  let m: RegExpExecArray | null;
  while ((m = docRe.exec(source)) !== null) {
    const docLine = lineOf(source, m.index);
    const rest = source.slice(m.index + m[0].length);
    const fnMatch = rest.match(
      /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*(?::\s*([^={]+?))?\s*[{;]/
    );
    const arrowMatch = rest.match(
      /^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\(([^)]*)\)|([A-Za-z_$][\w$]*))\s*(?::\s*([^=]+?))?=>/
    );
    const methodMatch = rest.match(
      /^\s*(?:public\s+|private\s+|protected\s+|static\s+|async\s+)*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*(?::\s*([^={]+?))?\s*[{;]/
    );
    let fn: JsFunction | null = null;
    if (fnMatch) {
      const params = splitTopLevel(fnMatch[2]).map(paramName).filter((x): x is string => !!x);
      fn = { name: fnMatch[1], params, returnType: fnMatch[3]?.trim(), line: docLine };
    } else if (arrowMatch) {
      const rawParams = arrowMatch[2] !== undefined ? arrowMatch[2] : (arrowMatch[3] ?? '');
      const params = rawParams.trim() ? splitTopLevel(rawParams).map(paramName).filter((x): x is string => !!x) : [];
      fn = { name: arrowMatch[1], params, returnType: arrowMatch[4]?.trim(), line: docLine };
    } else if (methodMatch) {
      const params = splitTopLevel(methodMatch[2]).map(paramName).filter((x): x is string => !!x);
      fn = { name: methodMatch[1], params, returnType: methodMatch[3]?.trim(), line: docLine };
    }
    if (fn) {
      out.push({ doc: { text: m[1], line: docLine }, fn });
    }
  }
  return out;
}

export function analyzeJsSignatures(source: string, file?: string): SignatureFinding[] {
  const findings: SignatureFinding[] = [];
  for (const { doc, fn } of findJsFunctions(source)) {
    const documented = parseJsDocParams(doc.text);
    const actual = fn.params;
    for (const name of documented) {
      if (!actual.includes(name)) {
        findings.push({
          rule: 'signature-docstring',
          severity: 'error',
          message: `@param "${name}" documents a parameter that does not exist in ${fn.name}()`,
          file,
          line: doc.line,
        });
      }
    }
    for (const name of actual) {
      if (!documented.includes(name)) {
        findings.push({
          rule: 'signature-docstring',
          severity: 'warning',
          message: `Parameter "${name}" of ${fn.name}() is missing a @param tag`,
          file,
          line: doc.line,
        });
      }
    }
    const ret = fn.returnType?.trim();
    if (ret && ret !== 'void' && ret !== 'Promise<void>' && !hasReturnsTag(doc.text)) {
      findings.push({
        rule: 'signature-docstring',
        severity: 'warning',
        message: `${fn.name}() has return type "${ret}" but no @returns tag`,
        file,
        line: doc.line,
      });
    }
  }
  return findings;
}

// ---------- Python ----------

function parsePythonDocstring(text: string): { params: string[]; returns: boolean } {
  const params: string[] = [];
  let returns = false;
  // Google style: Args: / Arguments: section
  const argsMatch = text.match(/(?:^|\n)\s*(?:Args|Arguments)\s*:\s*\n([\s\S]*?)(?=\n\s*(?:Returns|Yields|Raises|Examples|Note|Attributes|$))/);
  if (argsMatch) {
    for (const line of argsMatch[1].split('\n')) {
      const m = line.match(/^\s*([A-Za-z_][\w]*)\s*:/);
      if (m) params.push(m[1]);
    }
  }
  // Sphinx style: :param name:
  const sphinxRe = /:param\s+([A-Za-z_][\w]*)\s*:/g;
  let m: RegExpExecArray | null;
  while ((m = sphinxRe.exec(text)) !== null) {
    if (!params.includes(m[1])) params.push(m[1]);
  }
  if (/(?:^|\n)\s*(?:Returns|Yields)\s*:/.test(text) || /:returns?\b/.test(text)) returns = true;
  return { params, returns };
}

export function analyzePythonSignatures(source: string, file?: string): SignatureFinding[] {
  const findings: SignatureFinding[] = [];
  const defRe = /^\s*def\s+([A-Za-z_][\w]*)\s*\(([^)]*)\)\s*(?:->\s*[^:]+)?:(?:\s*\n\s*(?:"""([\s\S]*?)"""|'''([\s\S]*?)'''))?/gm;
  let m: RegExpExecArray | null;
  while ((m = defRe.exec(source)) !== null) {
    const name = m[1];
    const line = lineOf(source, m.index);
    const params = splitTopLevel(m[2])
      .map((p) => {
        const cleaned = p.replace(/^[*]+/, '').split('=')[0].split(':')[0].trim();
        return cleaned.split(',')[0].trim();
      })
      .filter((p) => /^[A-Za-z_][\w]*$/.test(p));
    const doc = m[3] ?? m[4];
    if (!doc) continue; // no docstring: skip (not a docstring-drift finding)
    const { params: docParams, returns } = parsePythonDocstring(doc);
    for (const p of docParams) {
      if (!params.includes(p)) {
        findings.push({
          rule: 'signature-docstring',
          severity: 'error',
          message: `Docstring documents parameter "${p}" that does not exist in ${name}()`,
          file,
          line,
        });
      }
    }
    for (const p of params) {
      if (!docParams.includes(p)) {
        findings.push({
          rule: 'signature-docstring',
          severity: 'warning',
          message: `Parameter "${p}" of ${name}() is missing from the docstring`,
          file,
          line,
        });
      }
    }
    // return annotation present but no Returns section
    const retMatch = source.slice(m.index, m.index + m[0].length).match(/->\s*([^:]+):/);
    if (retMatch && retMatch[1].trim() !== 'None' && !returns) {
      findings.push({
        rule: 'signature-docstring',
        severity: 'warning',
        message: `${name}() has return annotation "${retMatch[1].trim()}" but no Returns section in docstring`,
        file,
        line,
      });
    }
  }
  return findings;
}

export function analyzeSignatures(source: string, file?: string): SignatureFinding[] {
  const isPython = file ? /\.py$/.test(file) : false;
  if (isPython) return analyzePythonSignatures(source, file);
  return analyzeJsSignatures(source, file);
}
