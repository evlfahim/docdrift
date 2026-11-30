import { describe, it, expect } from 'vitest';
import { activate, deactivate } from './extension.js';

describe('extension', () => {
  it('activates and deactivates', () => {
    expect(() => activate()).not.toThrow();
    expect(() => deactivate()).not.toThrow();
  });
});
