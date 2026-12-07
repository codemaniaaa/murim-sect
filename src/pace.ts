/**
 * 벽시계로 흐른 시간을 진행에 넘길 시간으로 바꾼다. 브라우저 없이 시험할 수 있게 시각은 밖에서 받는다.
 */

/**
 * 저장한 때부터 지금까지 자리를 비운 시간(초). 저장한 때를 모르면 0이다.
 * 저장한 때가 지금보다 나중이면 그사이에 기기의 시계를 되돌린 것이다. 얼마나 비웠는지 알 수 없으므로 0으로 본다.
 * 그 뒤의 저장에는 되돌린 시계의 시각이 적혀서, 다음에 열 때부터는 다시 바르게 잰다
 */
export function awaySeconds(savedAt: number | null, now: number): number {
  if (savedAt === null || savedAt <= 0) return 0;
  return Math.max(0, (now - savedAt) / 1000);
}
