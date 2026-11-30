import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';

/** 바탕에 배수를 다 곱한 값 */
function product(s: G.GameState): number {
  const { base, factors } = G.qiBreakdown(s);
  return factors.reduce((v, f) => v * f.mult, base);
}

describe('내공 생산의 셈', () => {
  it('갓 시작한 진행에서는 심법의 바탕과 같다', () => {
    const s = G.createState();
    expect(product(s)).toBeCloseTo(G.qiRate(s), 9);
    expect(G.qiBreakdown(s).factors.every((f) => f.mult === 1)).toBe(true);
  });

  it('배수가 붙은 하계의 진행에서도 곱하면 초당 생산과 같다', () => {
    const s = G.createState();
    s.skills.mentalArt = 180;
    s.stage = 12;
    s.peak = 12;
    s.bone = 5000;
    s.meridians = 4;
    s.breath = B.BREATH_DURATION;
    const rate = G.qiRate(s);
    expect(product(s) / rate).toBeCloseTo(1, 9);
    expect(G.qiBreakdown(s).factors.map((f) => f.label)).toContain('호흡 가속');
  });

  it('선계에서는 선계의 배수로 셈하고, 곱하면 초당 영력과 같다', () => {
    const s = G.createState();
    s.ascended = true;
    s.skills.mentalArt = 60;
    s.stage = 3;
    s.root = 20;
    s.sbone = 300;
    const labels = G.qiBreakdown(s).factors.map((f) => f.label);
    expect(labels).toContain('영근');
    expect(labels).not.toContain('근골');
    expect(product(s) / G.qiRate(s)).toBeCloseTo(1, 9);
  });
});
