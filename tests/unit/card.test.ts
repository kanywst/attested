import { describe, expect, it } from 'vitest';
import { lines } from '../../src/scripts/card';

// One unit per character: enough to test where lines break.
const ctx = { measureText: (s: string) => ({ width: [...s].length }) } as unknown as CanvasRenderingContext2D;

describe('lines', () => {
  it('breaks English on spaces within the width', () => {
    const out = lines(ctx, 'the quick brown fox jumps over', 10, false);
    expect(out).toEqual(['the quick', 'brown fox', 'jumps over']);
    for (const l of out) expect(l.length).toBeLessThanOrEqual(10);
  });

  it('keeps a word longer than the width on its own line', () => {
    expect(lines(ctx, 'a supercalifragilistic b', 5, false)).toEqual(['a', 'supercalifragilistic', 'b']);
  });

  it('never starts a Japanese line with closing punctuation', () => {
    const out = lines(ctx, '「智に働けば角が立つ。情に棹させば流される。」', 10, true);
    for (const l of out) expect(l).not.toMatch(/^[、。」』）！？ー]/);
  });

  it('never lets a Japanese line overrun the width', () => {
    const out = lines(ctx, '「意地を通せば窮屈だ。兎角に人の世は住みにくい。」', 7, true);
    for (const l of out) expect([...l].length).toBeLessThanOrEqual(7);
    expect(out.join('')).toBe('「意地を通せば窮屈だ。兎角に人の世は住みにくい。」');
  });
});
