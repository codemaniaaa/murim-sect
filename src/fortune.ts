/**
 * 기연이 무대의 어디에 나타나는가. 코어가 정한 값 하나(0과 1 사이)에서 가로와 세로를 뽑는다.
 * 화면의 버튼과 무대의 연출이 같은 자리를 쓰도록 한곳에 둔다. 돌려주는 값은 무대의 너비와 높이에 대한 비율이다.
 *
 * 무대의 중요 UI를 가리지 않도록 안전 영역 안쪽에만 배치한다:
 * - 상단(0~24%): 좌상단 경지 낙관(.stage-seal)과 비무 대결 띠(초상·체력바·시계·이름패)
 * - 좌측 하단(x < 46%, y >= 50%): 미니 두루마리 알림 3건 스택(.stage-toasts)
 * - 우측 하단(y >= 78%)·하단 중앙(y >= 70%): 기연 가속 띠(.fortune-boost-pill)와 무대 족자(.stage-notice)
 * - 좌우 가장자리(0~12%, 90~100%): 경지 낙관과 표구 모서리 장식
 */
export function fortuneLeft(spot: number): number {
  const s = clamp01(spot);
  return 0.18 + s * 0.66;
}

export function fortuneTop(spot: number): number {
  const s = clamp01(spot);
  const left = fortuneLeft(s);
  const y = (s * 7) % 1;
  // 좌하단 알림 3건이 쌓이는 구역 위쪽은 높이를 더 좁혀 겹침을 막는다
  const span = left < 0.46 ? 0.08 : 0.2;
  return 0.34 + y * span;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0.5;
  return Math.max(0, Math.min(1, v));
}
