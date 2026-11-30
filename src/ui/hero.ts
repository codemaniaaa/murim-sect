/**
 * 주인공 책갈피의 처음으로 돌아가는 줄들(환골탈태, 등선의 문, 영근, 천겁, 금제)에 쓰는 셈.
 * 글을 줄이고 그림과 막대로 보이기로 해서(F안) 막대의 길이와 그림의 단계를 화면에서 떼어 둔다
 */

/** 영근의 그림이 다음 단계로 자라는 영근. 등선하면 13~15에서 시작해 선계의 문 무렵 50을 넘는다 */
export const ROOT_STAGE_AT = [20, 30, 40, 50] as const;

/** 영근의 그림 단계(1~5). 새싹에서 열매 맺은 영목까지 다섯 장이다 */
export function rootStage(root: number): number {
  return 1 + ROOT_STAGE_AT.filter((at) => root >= at).length;
}

/**
 * 다시 오르는 길이 얼마나 찼는가(0~1). 환골탈태와 천겁은 처음으로 돌아간 뒤 정해진 경지에 다시 올라야 한다.
 * from은 돌아간 자리, goal은 다시 올라야 하는 자리다
 */
export function climbProgress(stage: number, from: number, goal: number): number {
  if (goal <= from) return 1;
  return Math.min(1, Math.max(0, (stage - from) / (goal - from)));
}

/**
 * 금제 다섯 칸의 모습. 넘긴 것은 풀린 도장을, 지금 건 것은 부적을, 다음에 걸 것은 인주색 테를 두르고,
 * 그 뒤의 것은 흐리게 둔다
 */
export type SealSlot = 'done' | 'sealed' | 'next' | 'later';

export function sealSlot(index: number, seals: number, sealing: boolean): SealSlot {
  if (index < seals) return 'done';
  if (index > seals) return 'later';
  return sealing ? 'sealed' : 'next';
}
