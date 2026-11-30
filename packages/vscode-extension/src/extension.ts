import * as vscode from 'vscode';
import * as path from 'node:path';
import * as fs from 'node:fs';

type Core = typeof import('@docdrift/core');

let diagnosticCollection: vscode.DiagnosticCollection | undefined;
let findings: import('@docdrift/core').Finding[] = [];
let core: Core | undefined;

function severityOf(s: string): vscode.DiagnosticSeverity {
  switch (s) {
    case 'error': return vscode.DiagnosticSeverity.Error;
    case 'warning': return vscode.DiagnosticSeverity.Warning;
    case 'info': return vscode.DiagnosticSeverity.Information;
    default: return vscode.DiagnosticSeverity.Hint;
  }
}

function rangeFor(line: number | undefined, lineCount: number): vscode.Range {
  const l = Math.max(0, (line ?? 1) - 1);
  const endLine = Math.min(l + 1, Math.max(lineCount, 1));
  return new vscode.Range(l, 0, endLine, 0);
}

function lineCount(filePath: string): number {
  try {
    return fs.readFileSync(filePath, 'utf8').split(/\r?\n/).length;
  } catch { return 1; }
}

function applyFindings(root: string, found: import('@docdrift/core').Finding[]): void {
  if (!diagnosticCollection) return;
  diagnosticCollection.clear();
  const byFile = new Map<string, import('@docdrift/core').Finding[]>();
  for (const f of found) {
    if (!f.file) continue;
    const arr = byFile.get(f.file) ?? [];
    arr.push(f);
    byFile.set(f.file, arr);
  }
  for (const [file, fs_] of byFile) {
    const abs = path.join(root, file);
    const uri = vscode.Uri.file(abs);
    const lc = lineCount(abs);
    const diags = fs_.map((f) => {
      const d = new vscode.Diagnostic(rangeFor(f.line, lc), f.message, severityOf(f.severity));
      d.source = 'docdrift';
      d.code = f.rule;
      return d;
    });
    diagnosticCollection.set(uri, diags);
  }
}

async function refresh(): Promise<void> {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;
  if (!core) core = await import('@docdrift/core');
  const result = core.check({ root: folder.uri.fsPath });
  findings = result.findings;
  applyFindings(folder.uri.fsPath, findings);
}

export class DocDriftHover implements vscode.HoverProvider {
  provideHover(document: vscode.TextDocument, position: vscode.Position): vscode.Hover | undefined {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) return undefined;
    const rel = path.relative(folder.uri.fsPath, document.uri.fsPath);
    const line = position.line + 1;
    const matches = findings.filter((f) => f.file === rel && (f.line ?? 0) === line);
    if (!matches.length) return undefined;
    const md = new vscode.MarkdownString();
    md.appendMarkdown('**DocDrift**\n\n');
    for (const m of matches) {
      md.appendMarkdown(`- \`${m.rule}\` (${m.severity}): ${m.message}\n`);
    }
    return new vscode.Hover(md);
  }
}

export class DocDriftCodeActions implements vscode.CodeActionProvider {
  provideCodeActions(document: vscode.TextDocument, range: vscode.Range): vscode.CodeAction[] {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) return [];
    const rel = path.relative(folder.uri.fsPath, document.uri.fsPath);
    const line = range.start.line + 1;
    const matches = findings.filter((f) => f.file === rel && (f.line ?? 0) === line);
    const actions: vscode.CodeAction[] = [];
    for (const m of matches) {
      const action = new vscode.CodeAction(`Add docdrift-ignore marker (${m.rule})`, vscode.CodeActionKind.QuickFix);
      const edit = new vscode.WorkspaceEdit();
      const lineText = document.lineAt(range.start.line).text;
      const newText = lineText.trimEnd() + ' <!-- docdrift-ignore:' + m.rule + ' -->';
      edit.replace(document.uri, new vscode.Range(range.start.line, 0, range.start.line, lineText.length), newText);
      action.edit = edit;
      actions.push(action);
    }
    return actions;
  }
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  diagnosticCollection = vscode.languages.createDiagnosticCollection('docdrift');
  context.subscriptions.push(diagnosticCollection);

  const hover = new DocDriftHover();
  context.subscriptions.push(
    vscode.languages.registerHoverProvider(['markdown', 'typescript', 'javascript', 'python', 'plaintext'], hover)
  );
  context.subscriptions.push(
    vscode.languages.registerCodeActionsProvider(
      ['markdown', 'typescript', 'javascript', 'python', 'plaintext'],
      new DocDriftCodeActions(),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('docdrift.check', async () => {
      await refresh();
      const n = findings.length;
      const errors = findings.filter((f) => f.severity === 'error').length;
      const msg = n === 0 ? 'DocDrift: no findings' : `DocDrift: ${n} finding(s) (${errors} error(s))`;
      if (errors > 0) vscode.window.showErrorMessage(msg);
      else vscode.window.showInformationMessage(msg);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async () => { await refresh(); })
  );

  await refresh();
}

export function deactivate(): void {
  diagnosticCollection?.dispose();
  diagnosticCollection = undefined;
}
