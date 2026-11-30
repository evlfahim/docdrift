#!/usr/bin/env node
import { check, toHumanString, toJsonString, exitCodeFor } from '@docdrift/core';

const VERSION = '0.1.0';

interface CliArgs {
  command: 'check' | 'help' | 'version';
  root: string;
  json: boolean;
}

function parseArgs(argv: string[]): CliArgs {
  let command: CliArgs['command'] = 'check';
  let root = process.cwd();
  let json = false;
  let i = 0;
  if (argv[0] === 'check') { command = 'check'; i = 1; }
  else if (argv[0] === '--help' || argv[0] === '-h' || argv[0] === 'help') { command = 'help'; i = 1; }
  else if (argv[0] === '--version' || argv[0] === '-v' || argv[0] === 'version') { command = 'version'; i = 1; }
  for (; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--root') root = argv[++i] ?? root;
    else if (a.startsWith('--root=')) root = a.slice('--root='.length);
    else if (!a.startsWith('-')) root = a;
  }
  return { command, root, json };
}

const args = parseArgs(process.argv.slice(2));

if (args.command === 'help') {
  console.log(`Usage: docdrift <command> [options]

Commands:
  check     Run the drift check (default)
  version   Print version
  help      Show this help

Options:
  --root <dir>   Repository root to check (default: cwd)
  --json         Emit JSON report instead of human output
  -h, --help     Show this help
  -v, --version  Print version

Exit codes: 0 = no errors, 1 = errors found, 2 = usage/config error`);
  process.exit(0);
}
if (args.command === 'version') {
  console.log(VERSION);
  process.exit(0);
}

let result;
try {
  result = check({ root: args.root });
} catch (err) {
  console.error(`docdrift: ${(err as Error).message}`);
  process.exit(2);
}
if (args.json) console.log(toJsonString(result.findings));
else console.log(toHumanString(result.findings));
process.exit(exitCodeFor(result.findings));
