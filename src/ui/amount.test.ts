import { describe, expect, it } from 'vitest';
import { readAmount } from './amount';

describe('사는 단위', () => {
  it('고른 것을 그대로 읽는다', () => {
    expect(readAmount('1')).toBe(1);
    expect(readAmount('10')).toBe(10);
    expect(readAmount('max')).toBe('max');
  });

  it('적힌 것이 없거나 모르는 값이면 1이다', () => {
    expect(readAmount(null)).toBe(1);
    expect(readAmount('100')).toBe(1);
  });
});
