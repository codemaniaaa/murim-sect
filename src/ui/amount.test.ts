import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { readAmount, readSkillAmount, skillBuyLimit, skillCostSum } from './amount';

describe('사는 단위', () => {
  it('고른 것을 그대로 읽는다', () => {
    expect(readAmount('1')).toBe(1);
    expect(readAmount('10')).toBe(10);
    expect(readAmount('max')).toBe('max');
    expect(readSkillAmount('next')).toBe('next');
  });

  it('적힌 것이 없거나 모르는 값이면 1이다', () => {
    expect(readAmount(null)).toBe(1);
    expect(readAmount('100')).toBe(1);
    expect(readSkillAmount('invalid')).toBe(1);
  });

  it('다음 초식 단위는 다음 마일스톤까지 남은 레벨 수를 돌려준다', () => {
    expect(skillBuyLimit('next', 1)).toBe(9);
    expect(skillBuyLimit('next', 10)).toBe(15);
    expect(skillBuyLimit('next', 42)).toBe(8);
    expect(skillBuyLimit('next', 950)).toBe(1);
    expect(skillBuyLimit('max', 42)).toBe(Infinity);
  });

  it('연속 강화 비용 합은 각 레벨 비용의 합과 같다', () => {
    const sum = skillCostSum('mentalArt', 1, 3);
    expect(sum).toBe(G.skillCost('mentalArt', 1) + G.skillCost('mentalArt', 2) + G.skillCost('mentalArt', 3));
  });
});
