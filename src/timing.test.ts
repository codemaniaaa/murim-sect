import { describe, expect, it } from 'vitest';
import { MOMENT_KINDS, MOMENT_TIMING, untilStamp } from './timing';

describe('낙관을 찍을 때까지 남은 시간(untilStamp)', () => {
  it.each(MOMENT_KINDS)('%s: 사건이 난 그 자리에서 물으면 시간표의 stampAt 그대로다', (kind) => {
    expect(untilStamp(kind, 5000, 5000)).toBe(MOMENT_TIMING[kind].stampAt);
  });

  it('화면이 사건을 늦게 풀면 그사이에 흐른 만큼을 뺀다. 무대의 획이 끝나는 때에 낙관이 찍힌다', () => {
    // 손으로 등선했을 때 화면은 100ms쯤 뒤의 갱신에서 사건을 풀었다. 1,070ms를 새로 세어 1,172ms에 찍혔었다
    const pressed = 20_000;
    const handled = pressed + 102;
    const wait = untilStamp('ascend', pressed, handled);
    expect(wait).toBe(MOMENT_TIMING.ascend.stampAt - 102);
    expect(handled + wait).toBe(pressed + MOMENT_TIMING.ascend.stampAt);
  });

  it('획이 이미 끝났으면 기다리지 않는다', () => {
    const at = MOMENT_TIMING.major.stampAt;
    expect(untilStamp('major', 0, at)).toBe(0);
    expect(untilStamp('major', 0, at + 4000)).toBe(0);
  });

  it('받은 때가 지금보다 뒤로 적혀 있어도 stampAt보다 오래 기다리지 않는다', () => {
    expect(untilStamp('minor', 1000, 990)).toBe(MOMENT_TIMING.minor.stampAt);
  });
});
