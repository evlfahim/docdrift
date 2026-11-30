import { describe, it, expect } from 'vitest';
import { check } from './index.js';

describe('check', () => {
  it('returns an empty findings list', () => {
    const result = check({ root: process.cwd() });
    expect(result.findings).toEqual([]);
  });
});
