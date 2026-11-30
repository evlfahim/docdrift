// Minimal vscode API mock for vitest (no real VS Code host).
export class Position {
  constructor(public line: number, public character: number) {}
}
export class Range {
  constructor(public start: Position, public end: Position) {}
  static fromLineAndCharacters(line: number, char: number, endLine = line, endChar = char) {
    return new Range(new Position(line, char), new Position(endLine, endChar));
  }
}
export class Diagnostic {
  source?: string;
  code?: string;
  constructor(public range: Range, public message: string, public severity: number) {}
}
export const DiagnosticSeverity = { Error: 0, Warning: 1, Information: 2, Hint: 3 };
export class Uri {
  private constructor(public fsPath: string) {}
  static file(p: string) { return new Uri(p); }
}
export class MarkdownString {
  constructor(public value = '') {}
  appendMarkdown(text: string) { this.value += text; return this; }
}
export class CodeAction {
  edit?: unknown;
  constructor(public title: string, public kind?: string) {}
}
export const CodeActionKind = { QuickFix: 'quickfix' };
export class WorkspaceEdit {
  private edits: { uri: unknown; range: Range; newText: string }[] = [];
  replace(uri: unknown, range: Range, newText: string) { this.edits.push({ uri, range, newText }); }
  getEdits() { return this.edits; }
}
export class Hover {
  constructor(public contents: unknown) {}
}
export const languages = {
  createDiagnosticCollection: (_name: string) => ({
    set: (_uri: unknown, _diags: unknown) => {},
    clear: () => {},
    dispose: () => {},
  }),
  registerHoverProvider: (_selector: unknown, _provider: unknown) => ({ dispose: () => {} }),
  registerCodeActionsProvider: (_selector: unknown, _provider: unknown, _opts?: unknown) => ({ dispose: () => {} }),
};
export const commands = {
  registerCommand: (_name: string, _fn: unknown) => ({ dispose: () => {} }),
};
export const workspace = {
  workspaceFolders: undefined as undefined | { uri: Uri }[],
  onDidSaveTextDocument: (_fn: unknown) => ({ dispose: () => {} }),
};
export const window = {
  showErrorMessage: async (_msg: string) => undefined,
  showInformationMessage: async (_msg: string) => undefined,
};
