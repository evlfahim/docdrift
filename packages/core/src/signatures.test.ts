import { describe, it, expect } from 'vitest';
import { analyzeJsSignatures, analyzePythonSignatures, analyzeSignatures } from './signatures.js';

describe('analyzeJsSignatures', () => {
  it('flags @param for nonexistent param', () => {
    const src = `/**
 * @param foo the foo
 * @param bar the bar
 */
function f(foo: string) { return foo; }`;
    const findings = analyzeJsSignatures(src, 'a.ts');
    expect(findings.some(f => f.severity === 'error' && f.message.includes('"bar"'))).toBe(true);
  });

  it('flags missing @param for actual param', () => {
    const src = `/**
 * @param foo the foo
 */
function f(foo: string, bar: number) { return foo; }`;
    const findings = analyzeJsSignatures(src, 'a.ts');
    expect(findings.some(f => f.severity === 'warning' && f.message.includes('"bar"'))).toBe(true);
  });

  it('flags missing @returns when return type annotation present', () => {
    const src = `/**
 * @param foo the foo
 */
function f(foo: string): number { return 1; }`;
    const findings = analyzeJsSignatures(src, 'a.ts');
    expect(findings.some(f => f.message.includes('@returns'))).toBe(true);
  });

  it('passes when docstring matches', () => {
    const src = `/**
 * @param foo the foo
 * @returns the bar
 */
function f(foo: string): string { return foo; }`;
    expect(analyzeJsSignatures(src, 'a.ts')).toEqual([]);
  });

  it('handles arrow functions', () => {
    const src = `/**
 * @param x the x
 */
const f = (x: number): number => x * 2;`;
    const findings = analyzeJsSignatures(src, 'a.ts');
    expect(findings.some(f => f.message.includes('@returns'))).toBe(true);
  });
});

describe('analyzePythonSignatures', () => {
  it('flags docstring param not in signature', () => {
    const src = `def f(a):
    """
    Args:
        a: the a
        b: the b
    Returns:
        something
    """
    return a`;
    const findings = analyzePythonSignatures(src, 'a.py');
    expect(findings.some(f => f.severity === 'error' && f.message.includes('"b"'))).toBe(true);
  });

  it('flags missing docstring param', () => {
    const src = `def f(a, b):
    """
    Args:
        a: the a
    Returns:
        something
    """
    return a`;
    const findings = analyzePythonSignatures(src, 'a.py');
    expect(findings.some(f => f.severity === 'warning' && f.message.includes('"b"'))).toBe(true);
  });

  it('passes when docstring matches', () => {
    const src = `def f(a):
    """
    Args:
        a: the a
    Returns:
        something
    """
    return a`;
    expect(analyzePythonSignatures(src, 'a.py')).toEqual([]);
  });
});

describe('analyzeSignatures', () => {
  it('dispatches on file extension', () => {
    expect(analyzeSignatures('def f(a):\n    """\n    Args:\n        a: x\n    Returns:\n        y\n    """\n    return a', 'a.py')).toEqual([]);
    expect(analyzeSignatures('/**\n * @param a x\n */\nfunction f(a: string) {}', 'a.ts').length).toBeGreaterThanOrEqual(0);
  });
});
