import { describe, it, expect } from 'vitest';
import { check } from './index.js';

describe('check', () => {
  it('returns a findings array and config', () => {
    const result = check({ root: process.cwd() });
    expect(Array.isArray(result.findings)).toBe(true);
    expect(result.config).toBeDefined();
  });
});
