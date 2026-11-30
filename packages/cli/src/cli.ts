#!/usr/bin/env node
import { check, toHumanString, toJsonString, exitCodeFor } from '@docdrift/core';

function parseArgs(argv: string[]): { root: string; json: boolean; help: boolean } {
  let root = process.cwd();
  let json = false;
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--help' || a === '-h') help = true;
    else if (a === '--root') root = argv[++i] ?? root;
    else if (a.startsWith('--root=')) root = a.slice('--root='.length);
    else if (!a.startsWith('-')) root = a;
  }
  return { root, json, help };
}

const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('Usage: docdrift [check] [--root <dir>] [--json]');
  process.exit(0);
}
const result = check({ root: args.root });
if (args.json) console.log(toJsonString(result.findings));
else console.log(toHumanString(result.findings));
process.exit(exitCodeFor(result.findings));
