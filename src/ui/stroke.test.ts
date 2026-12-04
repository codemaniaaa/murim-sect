import { describe, expect, it } from 'vitest';
import { strokeFill } from './stroke';

describe('붓으로 그은 막대의 채움값', () => {
  it('천분의 일 단위로 끊고 0과 1을 넘지 않는다', () => {
    expect(strokeFill(0.12345)).toBe(0.123);
    expect(strokeFill(0.5)).toBe(0.5);
    expect(strokeFill(3)).toBe(1);
    expect(strokeFill(-0.2)).toBe(0);
  });

  it('하나도 모으지 않았으면 0이다. 자국을 남기지 않는다', () => {
    expect(strokeFill(0)).toBe(0);
  });

  it('조금이라도 모았으면 0으로 내리지 않는다. 붓을 댄 자국이 처음부터 보여야 한다', () => {
    // 170조 / 13.5경. 사용자가 짚은 화면의 값이다
    expect(strokeFill(170e12 / 13.5e16)).toBe(0.001);
    expect(strokeFill(1e-9)).toBe(0.001);
  });

  it('셈이 깨진 값은 빈 막대로 둔다', () => {
    expect(strokeFill(Number.NaN)).toBe(0);
  });
});
