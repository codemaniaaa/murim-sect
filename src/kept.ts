import type { GameEvent } from './core/game';

/**
 * 화면을 보지 않는 동안 일어난 사건 가운데 화면에 넘길 것. 해금과 손에 넣은 것, 큰 순간만 남긴다.
 * 탭이 가려진 동안과 자리를 비운 동안(폐관 수련)에 함께 쓴다.
 * 비무 한 판마다의 사건까지 쌓으면 몇 시간 가려 둘 때 끝없이 늘고, 돌아와서 한꺼번에 소리가 난다.
 * 전에는 두 곳이 목록을 따로 두어서, 5분 넘게 가려진 탭(브라우저가 1분에 한 번만 깨워 폐관으로 셈한다)에서
 * 천겁과 선계의 문이 기록에 남지 않았다
 */
const KEPT = new Set<GameEvent['type']>([
  'unlock',
  'manual',
  'relic',
  'avatarRecruit',
  'conquest',
  'summit',
  'trueSummit',
  'tribulation',
  'tierUnlock',
  // 비운 사이에 금제가 풀렸으면 복귀 족자에 적는다
  'seal',
]);

/** 보지 않는 동안 일어난 이 사건을 화면에 넘기는가 */
export function keptAway(e: GameEvent): boolean {
  return KEPT.has(e.type);
}
