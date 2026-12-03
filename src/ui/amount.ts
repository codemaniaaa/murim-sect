import type { SkillId } from '../core/balance';
import * as G from '../core/game';

/** 한 번 누를 때 사는 수. 제자 영입에 쓴다 */
export type BuyAmount = 1 | 10 | 'max';

/** 무공 강화의 단위. 'next'는 다음 초식·성 마일스톤까지 한 번에 올린다 */
export type SkillBuyAmount = BuyAmount | 'next';

/** 저장해 둔 단위를 읽는다. 없거나 읽을 수 없으면 1이다 */
export function readAmount(saved: string | null): BuyAmount {
  return saved === '10' ? 10 : saved === 'max' ? 'max' : 1;
}

/** 저장해 둔 무공 강화 단위를 읽는다 */
export function readSkillAmount(saved: string | null): SkillBuyAmount {
  return saved === 'next' ? 'next' : readAmount(saved);
}

/**
 * 지금 선택한 단위로 최대 몇 레벨까지 살지 돌려준다.
 * 'next'는 다음 초식(또는 다음 성)까지 남은 레벨 수이고, 모든 마일스톤을 끝냈으면 1레벨이다.
 */
export function skillBuyLimit(amount: SkillBuyAmount, level: number): number {
  if (amount === 'max') return Infinity;
  if (amount === 'next') {
    const next = G.nextMilestone(level);
    return next === null ? 1 : Math.max(1, next - level);
  }
  return amount;
}

/** level에서 count레벨을 연속으로 올리는 데 드는 총 비용 */
export function skillCostSum(id: SkillId, level: number, count: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) total += G.skillCost(id, level + i);
  return total;
}
