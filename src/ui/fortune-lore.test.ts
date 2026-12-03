import { describe, expect, it } from 'vitest';
import { fortuneLore } from './fortune-lore';

describe('기연 서사 문구', () => {
  it('하계/선계와 일반/희귀에 맞는 서사를 결정적으로 돌려준다', () => {
    const m1 = fortuneLore(false, false, 1);
    const m2 = fortuneLore(false, false, 2);
    const mr = fortuneLore(false, true, 1);
    const i1 = fortuneLore(true, false, 1);
    const ir = fortuneLore(true, true, 1);
    expect(m1).not.toBe(m2);
    expect(m1).not.toBe(mr);
    expect(i1).not.toBe(ir);
    expect(m1).not.toBe(i1);
    expect(fortuneLore(false, false, 1)).toBe(m1);
  });
});
