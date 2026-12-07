/**
 * 위쪽 띠의 재화가 한 프레임 사이에 바뀔 때 피드백(획 긋기·떠오르는 숫자·옅어짐)을 낼지 가른다(4-3).
 * 문턱은 화면의 것이라 balance.ts가 아니라 여기에 둔다.
 */

/** 한 번에 크게 얻었다고 보는 최소 비율(직전 값 대비 1%) */
export const PULSE_GAIN_RATIO = 0.01;

/** 한 번에 크게 얻었다고 보는 최소 생산 시간(초당 생산량의 2초치) */
export const PULSE_GAIN_SECONDS = 2;

/** 부동소수점 오차로 씀 피드백이 번쩍이지 않게 하는 바닥 값 */
export const PULSE_SPEND_EPS = 1e-6;

export type ResourcePulse =
  | { kind: 'none' }
  | { kind: 'gain'; delta: number }
  | { kind: 'spend'; delta: number };

/**
 * 직전 값(prev)과 지금 값(next), 초당 생산량(ratePerSec)으로 재화 피드백의 갈래를 정한다.
 * - 저절로 느는 것에는 반응하지 않는다: 증가량이 직전 값의 1% 이상이고 초당 생산량의 2초치 이상일 때만 'gain'.
 * - 줄어들면 'spend'다.
 * - 환골탈태·등선·천겁으로 0이 될 때나 폐관 복귀·초기 그리기처럼 suppressed가 참이면 'none'.
 */
export function pulseOf(
  prev: number | null,
  next: number,
  ratePerSec: number,
  suppressed = false,
): ResourcePulse {
  if (suppressed || prev === null || !Number.isFinite(prev) || !Number.isFinite(next)) {
    return { kind: 'none' };
  }
  const delta = next - prev;
  if (delta > PULSE_SPEND_EPS) {
    const safeRate = Math.max(0, Number.isFinite(ratePerSec) ? ratePerSec : 0);
    const minByPrev = prev > 0 ? prev * PULSE_GAIN_RATIO : 0;
    const minByRate = safeRate * PULSE_GAIN_SECONDS;
    if (delta >= minByPrev && delta >= minByRate) {
      return { kind: 'gain', delta };
    }
    return { kind: 'none' };
  }
  if (delta < -PULSE_SPEND_EPS) {
    return { kind: 'spend', delta: -delta };
  }
  return { kind: 'none' };
}
