import { describe, expect, it } from 'vitest';
import { PULSE_GAIN_RATIO, PULSE_GAIN_SECONDS, pulseOf } from './pulse';

describe('재화 변화 피드백 판별(pulseOf)', () => {
  it('처음 그릴 때(prev가 null)나 억제 중(환골탈태·등선·천겁·폐관 복귀)에는 반응하지 않는다', () => {
    expect(pulseOf(null, 500, 10)).toEqual({ kind: 'none' });
    expect(pulseOf(10_000, 0, 10, true)).toEqual({ kind: 'none' });
    expect(pulseOf(100, 50_000, 10, true)).toEqual({ kind: 'none' });
  });

  it('저절로 느는 작은 증가(1% 미만 또는 2초치 미만)에는 반응하지 않는다', () => {
    // 10,000에서 50 증가: 0.5% (< 1%)
    expect(pulseOf(10_000, 10_050, 10)).toEqual({ kind: 'none' });
    // 100에서 10 증가: 10% (>= 1%)이지만 초당 생산 10의 2초치(20) 미만
    expect(pulseOf(100, 110, 10)).toEqual({ kind: 'none' });
    // 0에서 시작하는 자연 생산 틱(초당 1, 0.05초 틱 = 0.05 < 2초치)
    expect(pulseOf(0, 0.05, 1)).toEqual({ kind: 'none' });
  });

  it('직전 값의 1% 이상이고 초당 생산의 2초치 이상을 한 번에 얻으면 gain을 돌려준다', () => {
    const prev = 10_000;
    const rate = 100;
    const threshold = Math.max(prev * PULSE_GAIN_RATIO, rate * PULSE_GAIN_SECONDS);
    expect(pulseOf(prev, prev + threshold, rate)).toEqual({ kind: 'gain', delta: threshold });
    // 초당 생산이 없는 명성(rate=0)은 직전 값의 1% 이상이면 반응한다
    expect(pulseOf(100, 105, 0)).toEqual({ kind: 'gain', delta: 5 });
    expect(pulseOf(0, 15, 0)).toEqual({ kind: 'gain', delta: 15 });
  });

  it('재화를 써서 값이 줄면 spend와 소비량을 돌려준다', () => {
    expect(pulseOf(1000, 750, 50)).toEqual({ kind: 'spend', delta: 250 });
    expect(pulseOf(1000, 1000, 50)).toEqual({ kind: 'none' });
  });
});
