export declare class Position {
    line: number;
    character: number;
    constructor(line: number, character: number);
}
export declare class Range {
    start: Position;
    end: Position;
    constructor(start: Position, end: Position);
    static fromLineAndCharacters(line: number, char: number, endLine?: number, endChar?: number): Range;
}
export declare class Diagnostic {
    range: Range;
    message: string;
    severity: number;
    source?: string;
    code?: string;
    constructor(range: Range, message: string, severity: number);
}
export declare const DiagnosticSeverity: {
    Error: number;
    Warning: number;
    Information: number;
    Hint: number;
};
export declare class Uri {
    fsPath: string;
    private constructor();
    static file(p: string): Uri;
}
export declare class MarkdownString {
    value: string;
    constructor(value?: string);
    appendMarkdown(text: string): this;
}
export declare class CodeAction {
    title: string;
    kind?: string | undefined;
    edit?: unknown;
    constructor(title: string, kind?: string | undefined);
}
export declare const CodeActionKind: {
    QuickFix: string;
};
export declare class WorkspaceEdit {
    private edits;
    replace(uri: unknown, range: Range, newText: string): void;
    getEdits(): {
        uri: unknown;
        range: Range;
        newText: string;
    }[];
}
export declare class Hover {
    contents: unknown;
    constructor(contents: unknown);
}
export declare const languages: {
    createDiagnosticCollection: (_name: string) => {
        set: (_uri: unknown, _diags: unknown) => void;
        clear: () => void;
        dispose: () => void;
    };
    registerHoverProvider: (_selector: unknown, _provider: unknown) => {
        dispose: () => void;
    };
    registerCodeActionsProvider: (_selector: unknown, _provider: unknown, _opts?: unknown) => {
        dispose: () => void;
    };
};
export declare const commands: {
    registerCommand: (_name: string, _fn: unknown) => {
        dispose: () => void;
    };
};
export declare const workspace: {
    workspaceFolders: undefined | {
        uri: Uri;
    }[];
    onDidSaveTextDocument: (_fn: unknown) => {
        dispose: () => void;
    };
};
export declare const window: {
    showErrorMessage: (_msg: string) => Promise<undefined>;
    showInformationMessage: (_msg: string) => Promise<undefined>;
};
