/** 화면과 무대가 함께 맞추는 연출의 시간 */

/** 돌파할 때 기운이 모이는 시간(밀리초). 이 시간이 지나면 터지고, 그때 경지의 이름이 찍힌다 */
export const BREAK_GATHER_MS = 650;

/** 천겁의 번개 아홉 줄기가 다 떨어지는 시간(밀리초). 마지막 줄기에 맞춰 기운이 터지고 이름이 찍힌다 */
export const KALPA_MS = 1700;

/** 움직임을 줄이도록 설정한 기기인가. 그러면 흔들림과 번쩍임을 뺀다 */
export function prefersCalm(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
