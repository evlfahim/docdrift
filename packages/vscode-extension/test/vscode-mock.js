// Minimal vscode API mock for vitest (no real VS Code host).
export class Position {
    line;
    character;
    constructor(line, character) {
        this.line = line;
        this.character = character;
    }
}
export class Range {
    start;
    end;
    constructor(start, end) {
        this.start = start;
        this.end = end;
    }
    static fromLineAndCharacters(line, char, endLine = line, endChar = char) {
        return new Range(new Position(line, char), new Position(endLine, endChar));
    }
}
export class Diagnostic {
    range;
    message;
    severity;
    source;
    code;
    constructor(range, message, severity) {
        this.range = range;
        this.message = message;
        this.severity = severity;
    }
}
export const DiagnosticSeverity = { Error: 0, Warning: 1, Information: 2, Hint: 3 };
export class Uri {
    fsPath;
    constructor(fsPath) {
        this.fsPath = fsPath;
    }
    static file(p) { return new Uri(p); }
}
export class MarkdownString {
    value;
    constructor(value = '') {
        this.value = value;
    }
    appendMarkdown(text) { this.value += text; return this; }
}
export class CodeAction {
    title;
    kind;
    edit;
    constructor(title, kind) {
        this.title = title;
        this.kind = kind;
    }
}
export const CodeActionKind = { QuickFix: 'quickfix' };
export class WorkspaceEdit {
    edits = [];
    replace(uri, range, newText) { this.edits.push({ uri, range, newText }); }
    getEdits() { return this.edits; }
}
export class Hover {
    contents;
    constructor(contents) {
        this.contents = contents;
    }
}
export const languages = {
    createDiagnosticCollection: (_name) => ({
        set: (_uri, _diags) => { },
        clear: () => { },
        dispose: () => { },
    }),
    registerHoverProvider: (_selector, _provider) => ({ dispose: () => { } }),
    registerCodeActionsProvider: (_selector, _provider, _opts) => ({ dispose: () => { } }),
};
export const commands = {
    registerCommand: (_name, _fn) => ({ dispose: () => { } }),
};
export const workspace = {
    workspaceFolders: undefined,
    onDidSaveTextDocument: (_fn) => ({ dispose: () => { } }),
};
export const window = {
    showErrorMessage: async (_msg) => undefined,
    showInformationMessage: async (_msg) => undefined,
};
//# sourceMappingURL=vscode-mock.js.map