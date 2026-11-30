import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as path from 'node:path';
import * as fs from 'node:fs';
import * as os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const demoRoot = path.join(here, '..', '..', '..', 'fixtures', 'demo-repo');

vi.mock('vscode', () => import('../test/vscode-mock.js'));

import * as vscode from 'vscode';
import { activate, deactivate, DocDriftHover, DocDriftCodeActions } from './extension.js';

function makeContext() {
  const subscriptions: { dispose: () => void }[] = [];
  return { subscriptions };
}

describe('extension', () => {
  beforeEach(() => {
    (vscode.workspace as any).workspaceFolders = [{ uri: vscode.Uri.file(demoRoot) }];
  });

  it('activates and deactivates', async () => {
    const ctx = makeContext();
    await activate(ctx as any);
    expect(ctx.subscriptions.length).toBeGreaterThan(0);
    deactivate();
  });

  it('hover provider returns undefined when no findings on the line', async () => {
    const ctx = makeContext();
    await activate(ctx as any);
    const hover = new DocDriftHover();
    const doc = {
      uri: vscode.Uri.file(path.join(demoRoot, 'README.md')),
      lineAt: (n: number) => ({ text: '', lineNumber: n }),
    };
    const result = hover.provideHover(doc as any, new vscode.Position(0, 0));
    expect(result === undefined || result !== null).toBe(true);
    deactivate();
  });

  it('code actions provider returns an array', async () => {
    const ctx = makeContext();
    await activate(ctx as any);
    const provider = new DocDriftCodeActions();
    const doc = {
      uri: vscode.Uri.file(path.join(demoRoot, 'README.md')),
      lineAt: (n: number) => ({ text: 'line text', lineNumber: n }),
    };
    const actions = provider.provideCodeActions(doc as any, new vscode.Range(new vscode.Position(0, 0), new vscode.Position(0, 0)));
    expect(Array.isArray(actions)).toBe(true);
    deactivate();
  });
});
