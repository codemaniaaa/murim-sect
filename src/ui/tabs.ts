/**
 * 책갈피의 상태. 책갈피는 처음부터 모두 보인다(A안). 열린 것은 그대로 쓰고,
 * 바로 다음에 열릴 하나는 이름과 여는 조건을 보이고(자물쇠), 그 뒤의 것은 '？？？'로 가린다(부적).
 * 무엇이 남았는지는 보이되, 무엇인지는 하나씩 드러난다
 */
export type TabState = 'open' | 'next' | 'sealed';

/**
 * 책갈피마다의 상태. order는 열리는 차례다.
 * canTease가 false인 책갈피는 다음 차례여도 가린다. 선부는 이름만으로 선계가 있다는 것이 드러나서,
 * 등선의 문이 열리기 전까지는 다음 차례여도 '？？？'로 둔다
 */
export function tabStates<T extends string>(order: readonly T[], open: (id: T) => boolean, canTease: (id: T) => boolean = () => true): Map<T, TabState> {
  const states = new Map<T, TabState>();
  let teased = false;
  for (const id of order) {
    if (open(id)) {
      states.set(id, 'open');
    } else if (!teased) {
      teased = true;
      states.set(id, canTease(id) ? 'next' : 'sealed');
    } else {
      states.set(id, 'sealed');
    }
  }
  return states;
}

/**
 * 다음 목표 책갈피의 진행 막대가 얼마나 찼는가(0~1). 지금 값을 여는 값으로 나눈 것이다.
 * 처음부터 0이면 막대가 없는 것처럼 보여서, 조금이라도 다가갔으면 아주 짧게라도 보인다
 */
export function unlockProgress(current: number, target: number): number {
  if (target <= 0) return 1;
  const ratio = Math.min(1, Math.max(0, current / target));
  return ratio > 0 ? Math.max(0.04, ratio) : 0;
}

/**
 * 한 마디(현재 경지 돌파) 안의 선형 진척(0~1).
 * 내공/영력의 몫과 명성의 몫의 평균이다. 한쪽 요구량이 0 이하면 나머지 한쪽의 몫만 쓴다.
 */
export function stepProgress(qi: number, reqQi: number, fame: number, reqFame: number): number {
  const hasQi = reqQi > 0;
  const hasFame = reqFame > 0;
  if (!hasQi && !hasFame) return 1;
  const qiRatio = hasQi ? Math.min(1, Math.max(0, qi / reqQi)) : 0;
  const fameRatio = hasFame ? Math.min(1, Math.max(0, fame / reqFame)) : 0;
  if (hasQi && hasFame) return (qiRatio + fameRatio) / 2;
  return hasQi ? qiRatio : fameRatio;
}

/**
 * 경지로 열리는 책갈피의 진행 막대가 얼마나 찼는가(0~1).
 * (지난 마디 + 지금 마디의 진척) / 전체 마디 수다.
 * 지금 마디의 진척은 내공/영력 몫과 명성 몫의 평균(선형)이며, 조금이라도 찼으면 0.04 이상으로 보인다.
 */
export function ladderProgress(
  doneSteps: number,
  totalSteps: number,
  qi: number,
  reqQi: number,
  fame: number,
  reqFame: number,
): number {
  if (totalSteps <= 0) return 1;
  const done = Math.max(0, doneSteps);
  if (done >= totalSteps) return 1;
  const current = stepProgress(qi, reqQi, fame, reqFame);
  const ratio = Math.min(1, Math.max(0, (done + current) / totalSteps));
  return ratio > 0 ? Math.max(0.04, ratio) : 0;
}
