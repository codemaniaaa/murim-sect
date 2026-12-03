import { describe, expect, it } from 'vitest';
import { placeTip } from './tooltip';

describe('화선지 툴팁의 자리 셈', () => {
  const view = { width: 1200, height: 800 };
  const tip = { width: 200, height: 48 };

  it('기본으로 요소의 위쪽 가운데에 놓는다', () => {
    const spot = placeTip({ left: 500, top: 400, width: 100, height: 32 }, tip, view);
    expect(spot.side).toBe('above');
    expect(spot.left).toBe(450);
    expect(spot.top).toBe(344);
    expect(spot.arrow).toBe(100);
  });

  it('위쪽 자리가 모자라면 요소 아래로 뒤집는다', () => {
    const spot = placeTip({ left: 500, top: 20, width: 100, height: 32 }, tip, view);
    expect(spot.side).toBe('below');
    expect(spot.top).toBe(60);
  });

  it('왼쪽 가장자리를 넘지 않게 밀고 꼬리표는 요소를 가리킨다', () => {
    const spot = placeTip({ left: 10, top: 400, width: 40, height: 32 }, tip, view);
    expect(spot.left).toBe(8);
    expect(spot.arrow).toBe(22);
  });

  it('오른쪽 가장자리를 넘지 않게 밀고 꼬리표를 안쪽으로 가둔다', () => {
    const spot = placeTip({ left: 1188, top: 400, width: 10, height: 32 }, tip, view);
    expect(spot.left).toBe(992);
    expect(spot.arrow).toBe(188);
  });

  it('좁은 창에서도 화면 밖으로 벗어나지 않는다', () => {
    const spot = placeTip({ left: 20, top: 20, width: 60, height: 30 }, { width: 260, height: 60 }, { width: 280, height: 200 });
    expect(spot.left).toBe(8);
    expect(spot.side).toBe('below');
    expect(spot.top).toBeGreaterThanOrEqual(8);
    expect(spot.top + 60).toBeLessThanOrEqual(192);
  });
});
