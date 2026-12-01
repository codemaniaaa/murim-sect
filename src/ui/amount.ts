/** 한 번 누를 때 사는 수. 무공은 레벨, 제자는 사람 수다 */
export type BuyAmount = 1 | 10 | 'max';

/** 저장해 둔 단위를 읽는다. 없거나 읽을 수 없으면 1이다 */
export function readAmount(saved: string | null): BuyAmount {
  return saved === '10' ? 10 : saved === 'max' ? 'max' : 1;
}
