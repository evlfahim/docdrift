export interface Finding {
  rule: string;
  severity: 'error' | 'warning' | 'info';
  message: string;
  file?: string;
  line?: number;
}

export interface CheckOptions {
  root: string;
}

export interface CheckResult {
  findings: Finding[];
}

export function check(_options: CheckOptions): CheckResult {
  return { findings: [] };
}

export * from './parsers/index.js';
export * from './checks/index.js';
export * from './signatures.js';
