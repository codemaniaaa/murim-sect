import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { RISE_ASPECT, RISE_FOOT, RISE_TIP, riseBox } from './moments';

describe('등선의 치솟는 획', () => {
  it('붓이 시작한 자리가 주인공의 발밑에 놓이고 위로 길이만큼 선다', () => {
    const box = riseBox(300, 280, 292);
    expect(box.x + box.width * RISE_FOOT).toBeCloseTo(300, 6);
    expect(box.y + box.height).toBeCloseTo(280, 6);
    expect(box.y).toBeCloseTo(-12, 6);
    expect(box.width).toBeCloseTo(292 * RISE_ASPECT, 6);
  });

  it('받은 획이 오른쪽으로 기울어 있어 끝은 주인공의 오른쪽에 닿는다. 그래도 그림 밖으로 나가지 않는다', () => {
    const box = riseBox(300, 280, 292);
    expect(box.tipX).toBeGreaterThan(300);
    expect(box.tipX).toBeLessThan(box.x + box.width);
    expect(RISE_TIP).toBeGreaterThan(RISE_FOOT);
  });

  it('그림의 비율이 달라지면 너비만 따라 바뀐다', () => {
    const narrow = riseBox(300, 280, 292, 0.1);
    const wide = riseBox(300, 280, 292, 0.3);
    expect(wide.width).toBeCloseTo(narrow.width * 3, 6);
    expect(wide.height).toBe(narrow.height);
  });

  it('획의 그림이 있다', () => {
    expect(existsSync('public/assets/stroke-rise.webp')).toBe(true);
  });
});
