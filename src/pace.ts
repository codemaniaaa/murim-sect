/**
 * 벽시계로 흐른 시간을 진행에 넘길 시간으로 바꾼다. 브라우저 없이 시험할 수 있게 시각은 밖에서 받는다.
 */
import { TICK } from './core/balance';

/**
 * 돌던 진행이 이보다 길게(초) 끊기면 한꺼번에 셈한다(G.seclude). 10분까지는 틱으로 똑같이 돌리므로 결과는 켜 둔 것과 같다.
 * 깊은 폐관(B.SECLUSION_DEEP_AFTER, 10분)부터만 복귀 화면을 펼친다
 */
export const SECLUSION_MIN = 60;

/** 주소에 붙인 배속은 이 탭에서 진행 중인 수련에만 적용한다. */
export function parseSpeed(value: string | null): number {
  const speed = Number(value);
  if (!Number.isFinite(speed) || speed <= 0) return 1;
  return Math.max(0.1, Math.min(200, speed));
}

/**
 * 저장한 때부터 지금까지 자리를 비운 시간(초). 저장한 때를 모르면 0이다.
 * 저장한 때가 지금보다 나중이면 그사이에 기기의 시계를 되돌린 것이다. 얼마나 비웠는지 알 수 없으므로 0으로 본다.
 * 그 뒤의 저장에는 되돌린 시계의 시각이 적혀서, 다음에 열 때부터는 다시 바르게 잰다
 */
export function awaySeconds(savedAt: number | null, now: number): number {
  if (savedAt === null || savedAt <= 0) return 0;
  return Math.max(0, (now - savedAt) / 1000);
}

/** 흐른 시간을 어떻게 진행할 것인가. 틱을 몇 번 돌리거나, 길게 끊겼으면 그 시간을 폐관으로 넘긴다 */
export type Step = { ticks: number } | { seclude: number };

export class Pace {
  /** 마지막으로 진행을 돌린 때. 탭이 가려져 있던 시간도 재려고 벽시계를 쓴다 */
  private last: number;
  /** 한 틱이 못 되어 다음으로 넘긴 시간(초) */
  private carry = 0;
  /** 저장한 때. 그 뒤로 지난 시간이 폐관 수련이 된다. 정산했거나 진행을 통째로 바꿨으면 0이다 */
  private awaySince: number;

  /** 배속은 돌고 있는 틱에만 곱한다. */
  constructor(
    now: number,
    savedAt: number | null,
    private speed = 1,
  ) {
    this.last = now;
    this.awaySince = savedAt ?? 0;
  }

  /** 저장한 뒤로 자리를 비운 시간(초). 타이틀 화면에 머문 시간도 여기에 든다 */
  away(now: number): number {
    return awaySeconds(this.awaySince, now);
  }

  /**
   * 게임에 들어설 때 자리를 비운 시간을 한 번 정산한다. 정산이 끝난 때부터 다시 센다.
   * 전에는 1분이 안 되게 비운 시간을 버렸다. 59초 뒤에 열면 아무것도 받지 못하고 60초 뒤에 열면 60초를 다 받았다.
   * 이제는 길이를 가리지 않고 넘긴다. 받는 쪽(G.seclude)이 10분까지는 틱으로 똑같이 돌린다.
   * 저장한 때는 먼저 지운다. 정산한 시간을 첫 화면의 틱이 다시 세지 않게 하려는 것이다
   */
  enter(clock: () => number, settle: (seconds: number) => void): void {
    const away = this.away(clock());
    this.awaySince = 0;
    if (away > 0) settle(away);
    this.last = clock();
    this.carry = 0;
  }

  /** 진행을 통째로 바꿨다(처음부터, 가져오기). 저장한 뒤로 비운 시간은 옛 진행의 것이라 새 진행에 주지 않는다 */
  reset(now: number): void {
    this.last = now;
    this.carry = 0;
    this.awaySince = 0;
  }

  /** 지난번부터 흐른 시간을 돌릴 틱의 수로 바꾼다. 타이머와 화면 그리기가 함께 불러도 먼저 부른 쪽만 받는다 */
  step(now: number): Step {
    const elapsed = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    if (elapsed >= SECLUSION_MIN) return { seclude: elapsed };
    this.carry += elapsed * this.speed;
    const ticks = Math.floor(this.carry / TICK);
    this.carry -= ticks * TICK;
    return { ticks };
  }
}
