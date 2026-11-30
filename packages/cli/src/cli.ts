#!/usr/bin/env node
import { existsSync, statSync } from 'node:fs';
import { check, toHumanString, toJsonString, exitCodeFor } from '@docdrift/core';
import { startDashboard } from './dashboard.js';

const VERSION = '0.1.0';

interface CliArgs {
  command: 'check' | 'serve' | 'help' | 'version';
  root: string;
  json: boolean;
  port: number;
}

class UsageError extends Error {}

function parseArgs(argv: string[]): CliArgs {
  let command: CliArgs['command'] = 'check';
  let root = process.cwd();
  let json = false;
  let i = 0;
  let port = 4173;
  let portSet = false;
  if (argv[0] === 'check') { command = 'check'; i = 1; }
  else if (argv[0] === 'serve') { command = 'serve'; i = 1; }
  else if (argv[0] === '--help' || argv[0] === '-h' || argv[0] === 'help') { command = 'help'; i = 1; }
  else if (argv[0] === '--version' || argv[0] === '-v' || argv[0] === 'version') { command = 'version'; i = 1; }
  for (; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--port') {
      const v = argv[++i];
      if (v === undefined) throw new UsageError('--port requires a value');
      port = parsePort(v); portSet = true;
    }
    else if (a.startsWith('--port=')) { port = parsePort(a.slice('--port='.length)); portSet = true; }
    else if (a === '--root') {
      const v = argv[++i];
      if (v === undefined) throw new UsageError('--root requires a value');
      root = v;
    }
    else if (a.startsWith('--root=')) root = a.slice('--root='.length);
    else if (!a.startsWith('-')) {
      if (root !== process.cwd()) throw new UsageError(`unexpected argument: ${a}`);
      root = a;
    }
    else throw new UsageError(`unknown flag: ${a}`);
  }
  if (command === 'help' || command === 'version') return { command, root, json, port };
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new UsageError(`root not found or not a directory: ${root}`);
  }
  return { command, root, json, port };
}

function parsePort(v: string): number {
  if (!/^\d+$/.test(v)) throw new UsageError(`invalid --port: ${v} (expected 1-65535)`);
  const n = Number(v);
  if (n < 1 || n > 65535) throw new UsageError(`invalid --port: ${v} (expected 1-65535)`);
  return n;
}

let args: CliArgs;
try {
  args = parseArgs(process.argv.slice(2));
} catch (err) {
  if (err instanceof UsageError) {
    console.error(`docdrift: ${err.message}`);
    console.error('Run "docdrift --help" for usage.');
    process.exit(2);
  }
  throw err;
}

if (args.command === 'help') {
  console.log(`Usage: docdrift <command> [options]

Commands:
  check     Run the drift check (default)
  serve     Serve a local web dashboard (static HTML + JSON report)
  version   Print version
  help      Show this help

Options:
  --root <dir>   Repository root to check (default: cwd)
  --json         Emit JSON report instead of human output
  --port <n>     Port for serve (default: 4173)
  -h, --help     Show this help
  -v, --version  Print version

Exit codes: 0 = no errors, 1 = errors found, 2 = usage/config error`);
  process.exit(0);
}
if (args.command === 'version') {
  console.log(VERSION);
  process.exit(0);
}

if (args.command === 'serve') {
  try {
    const server = await startDashboard({ root: args.root, port: args.port });
    const addr = server.address();
    const p = typeof addr === 'object' && addr ? addr.port : args.port;
    console.log(`docdrift dashboard: http://127.0.0.1:${p}/`);
    console.log(`JSON report:      http://127.0.0.1:${p}/report.json`);
    console.log('Press Ctrl+C to stop.');
  } catch (err) {
    console.error(`docdrift: ${(err as Error).message}`);
    process.exit(2);
  }
} else {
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
}
