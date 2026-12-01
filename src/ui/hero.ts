import * as G from '../core/game';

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

/**
 * 경락도 위의 맥 하나의 모습. 뚫은 맥은 빛나고, 다음에 뚫을 맥은 옅게 숨 쉬듯 보이고, 그 뒤의 것은 보이지 않는다.
 * 앞으로 갈 길을 다 드러내지 않아서 단전에서 맥이 하나씩 퍼져 나가는 것으로 보인다
 */
export type VeinState = 'open' | 'next' | 'shut';

export function veinState(index: number, opened: number): VeinState {
  if (index < opened) return 'open';
  return index === opened ? 'next' : 'shut';
}

/**
 * 단전의 빛의 지름(rem). 처음부터 작게 고여 있고 맥을 뚫을수록 조금씩만 커진다.
 * 앞의 맥일수록 많이 자라고 뒤로 갈수록 덜 자라서, 팔맥을 다 뚫어도 처음의 두 배에서 멈춘다
 */
export const DAN_MIN = 1.5;

export function danSize(opened: number, eight: number): number {
  const t = Math.min(1, Math.max(0, opened / eight));
  return Math.round((DAN_MIN + DAN_MIN * (1 - (1 - t) ** 2)) * 100) / 100;
}

/**
 * 초상 띠의 둘째 줄. 주인공이 서열의 어디에 서 있는가.
 * 강호 서열은 6위까지 꺾으면 천하오절(5위~1위)이 나타날 때까지 더 꺾을 상대가 없다. 그때 전에는 '강호 서열 1위'라고 적었다(사용자가 짚었다).
 * 꺾은 마지막 상대의 자리까지 올랐다고 적는다. 천하오절이 언제 나오는지는 비무 책갈피의 예측 줄에 있다.
 * 처음에는 그것까지 덧붙였는데('생사경 대성에 천하오절이 나온다') 띠에서 두 줄로 꺾이고 낱말 가운데가 잘렸다
 */
export function standingLine(s: G.GameState): string {
  if (G.summitReached(s) && !s.ascended) return '천하제일. 등선의 문이 열렸다';
  if (G.allFoesBeaten(s)) {
    if (s.ascended) return '선방 1위. 더 꺾을 상대가 없다';
    return `강호 서열 ${G.foeRank(G.lastBeaten(s))}위까지 꺾었다`;
  }
  if (G.duelUnlocked(s)) return `${s.ascended ? '선방' : '강호 서열'} ${G.foeRank(s.rank)}위에 도전하고 있다`;
  return '아직 비무에 나서지 않았다';
}
