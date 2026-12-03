import { describe, expect, it } from 'vitest';
import { fortuneLeft, fortuneTop } from './fortune';

describe('기연 출현 위치 안전 영역', () => {
  it('모든 표본이 상단 HUD·좌상단 낙관·좌하단 알림·하단 UI를 피해 안전 영역 안에 놓인다', () => {
    let minX = 1;
    let maxX = 0;
    let minY = 1;
    let maxY = 0;

    for (let i = 0; i <= 1000; i++) {
      const spot = i / 1000;
      const x = fortuneLeft(spot);
      const y = fortuneTop(spot);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);

      // 좌우 경계(경지 낙관·모서리 장식 회피)
      expect(x).toBeGreaterThanOrEqual(0.18);
      expect(x).toBeLessThanOrEqual(0.84 + 1e-9);
      // 상단 경계(비무 대결 띠·이름패·좌상단 낙관 회피)
      expect(y).toBeGreaterThanOrEqual(0.34);
      // 하단 경계(좌하단 3줄 알림·하단 족자·우하단 기연 가속 띠 회피)
      if (x < 0.46) {
        expect(y).toBeLessThanOrEqual(0.42 + 1e-9);
      } else {
        expect(y).toBeLessThanOrEqual(0.54 + 1e-9);
      }
    }

    // 한 점에 몰리지 않고 가로·세로로 고르게 분포한다
    expect(maxX - minX).toBeGreaterThan(0.6);
    expect(maxY - minY).toBeGreaterThan(0.18);
  });

  it('범위를 벗어난 값도 안전하게 보정한다', () => {
    expect(fortuneLeft(-0.5)).toBeCloseTo(0.18, 9);
    expect(fortuneLeft(1.5)).toBeCloseTo(0.84, 9);
    expect(fortuneTop(Number.NaN)).toBeGreaterThanOrEqual(0.34);
  });
});
