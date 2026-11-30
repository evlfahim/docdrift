import { describe, it, expect } from 'vitest';
import { check } from './index.js';

describe('cli', () => {
  it('re-exports the core check', () => {
    expect(typeof check).toBe('function');
  });
});
