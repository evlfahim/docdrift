export interface Fence {
  lang: string;
  code: string;
  line: number;
}
export interface Heading {
  level: number;
  text: string;
  line: number;
}
export interface Link {
  text: string;
  target: string;
  line: number;
  kind: 'link' | 'image';
}
export interface InlineCode {
  code: string;
  line: number;
}

export function parseMarkdown(source: string) {
  const lines = source.split(/\r?\n/);
  const fences: Fence[] = [];
  const headings: Heading[] = [];
  const links: Link[] = [];
  const inlineCode: InlineCode[] = [];
  let inFence = false;
  let fenceLang = '';
  let fenceStart = 0;
  let fenceBuf: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*(```|~~~)(.*)$/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceLang = fenceMatch[2].trim().split(/\s+/)[0] ?? '';
        fenceStart = i + 1;
        fenceBuf = [];
      } else {
        inFence = false;
        fences.push({ lang: fenceLang, code: fenceBuf.join('\n'), line: fenceStart });
      }
      continue;
    }
    if (inFence) {
      fenceBuf.push(line);
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      headings.push({ level: h[1].length, text: h[2].trim(), line: i + 1 });
      continue;
    }
    // links and images
    const linkRe = /(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
    let m: RegExpExecArray | null;
    while ((m = linkRe.exec(line)) !== null) {
      links.push({
        text: m[2],
        target: m[3],
        line: i + 1,
        kind: m[1] === '!' ? 'image' : 'link',
      });
    }
    const codeRe = /`([^`]+)`/g;
    while ((m = codeRe.exec(line)) !== null) {
      inlineCode.push({ code: m[1], line: i + 1 });
    }
  }
  if (inFence) {
    fences.push({ lang: fenceLang, code: fenceBuf.join('\n'), line: fenceStart });
  }
  return { fences, headings, links, inlineCode };
}
