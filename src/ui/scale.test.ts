import { describe, expect, it } from 'vitest';
import { autoScale } from './scale';

describe('화면 크기', () => {
  it('FHD 창에서는 키우지 않는다', () => {
    expect(autoScale(1920, 950)).toBe(1);
  });

  it('QHD 창에서는 화면 한 장이 다 들어오는 만큼 키운다', () => {
    const scale = autoScale(2560, 1300);
    expect(scale).toBeGreaterThan(1.3);
    expect(scale * 910).toBeLessThanOrEqual(1300);
  });

  it('배율을 건 UHD는 QHD와 같고, 배율을 걸지 않은 UHD는 더 키운다', () => {
    expect(autoScale(3840 / 1.5, 1950 / 1.5)).toBe(autoScale(2560, 1300));
    expect(autoScale(3840, 2000)).toBeGreaterThan(2);
  });

  it('좁은 창과 낮은 창에서는 1보다 작아지지 않는다', () => {
    expect(autoScale(420, 900)).toBe(1);
    expect(autoScale(2560, 600)).toBe(1);
  });

  it('한도를 넘겨 키우지 않는다', () => {
    expect(autoScale(7680, 4320)).toBe(2.5);
  });
});
