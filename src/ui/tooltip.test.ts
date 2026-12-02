import { describe, expect, it } from 'vitest';
import { tooltipPosition } from './tooltip';

const rect = (left: number, top: number, width: number, height: number) =>
  ({ left, top, width, height, bottom: top + height } as DOMRectReadOnly);

describe('한지 쪽지', () => {
  it('다음 해금 줄의 시작점과 경지 판 위쪽을 기준으로 놓는다', () => {
    expect(tooltipPosition(rect(132, 670, 200, 25), rect(110, 628, 1200, 64), rect(0, 0, 422, 57),
      2048, 983)).toEqual({ left: 132, top: 565 });
  });
  it('오른쪽 끝에서는 안으로 당기고 위가 좁으면 아래로 놓는다', () => {
    const owner = rect(435, 10, 40, 24);
    expect(tooltipPosition(owner, owner, rect(0, 0, 250, 50), 485, 800)).toEqual({ left: 227, top: 40 });
  });
});
