/**
 * 단추를 꾹 누르고 있으면 일정 시간 뒤부터 가속하며 연속 실행한다.
 * 한 번 눌렀다 떼는 일반 클릭은 그대로 두고, 연속 실행이 한 번이라도 돌았으면 뗄 때의 중복 클릭만 막는다.
 */

export const HOLD_DELAY_MS = 350;
const HOLD_START_MS = 130;
const HOLD_MIN_MS = 48;

/** 연속 실행 n번째(0부터)의 다음 대기 시간(밀리초). 누르고 있을수록 빨라진다 */
export function holdIntervalMs(step: number): number {
  if (step <= 0) return HOLD_START_MS;
  return Math.max(HOLD_MIN_MS, Math.round(HOLD_START_MS * 0.86 ** step));
}

/** 단추에 꾹 눌러 연속 실행을 붙인다 */
export function attachHoldRepeat(button: HTMLButtonElement, onFire: () => void): void {
  let timer: number | null = null;
  let step = 0;
  let repeated = false;

  const stop = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    step = 0;
  };

  const schedule = () => {
    const wait = holdIntervalMs(step);
    timer = window.setTimeout(() => {
      if (button.disabled) {
        stop();
        return;
      }
      repeated = true;
      step++;
      onFire();
      if (!button.disabled) schedule();
      else stop();
    }, wait);
  };

  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || button.disabled) return;
    stop();
    repeated = false;
    timer = window.setTimeout(() => {
      if (button.disabled) {
        stop();
        return;
      }
      repeated = true;
      step = 1;
      onFire();
      if (!button.disabled) schedule();
      else stop();
    }, HOLD_DELAY_MS);
  });

  // 연속 실행이 이미 한 번 이상 돌았으면 손을 뗄 때 생기는 click을 삼켜 중복 강화를 막는다
  button.addEventListener(
    'click',
    (e) => {
      if (!repeated) return;
      repeated = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );

  for (const ev of ['pointerup', 'pointercancel', 'pointerleave', 'blur'] as const) {
    button.addEventListener(ev, stop);
  }
}
