import { describe, expect, it } from 'vitest';
import { edgesOf, thumbOf } from './inkscroll';

describe('먹 막대의 자리', () => {
  it('굴릴 것이 없으면 막대가 없다', () => {
    expect(thumbOf(0, 500, 500)).toBeNull();
    expect(thumbOf(0, 501, 500)).toBeNull();
  });

  it('맨 위에서는 위 여백에, 맨 아래에서는 아래 여백에 닿는다', () => {
    const top = thumbOf(0, 1000, 500, 40, 4)!;
    expect(top.top).toBe(40);
    const bottom = thumbOf(500, 1000, 500, 40, 4)!;
    expect(bottom.top + bottom.height).toBeCloseTo(500 - 4);
  });

  it('보이는 만큼의 비율로 길어지고, 아주 길어도 잡힐 만큼은 남는다', () => {
    // 다니는 길 456의 절반
    expect(thumbOf(0, 1000, 500, 40, 4)!.height).toBeCloseTo(228);
    expect(thumbOf(0, 100000, 500, 40, 4)!.height).toBe(28);
  });

  it('지나치게 굴려도(튕김) 길 밖으로 나가지 않는다', () => {
    const over = thumbOf(700, 1000, 500)!;
    expect(over.top + over.height).toBeLessThanOrEqual(500);
    expect(thumbOf(-50, 1000, 500)!.top).toBe(0);
  });
});

describe('더 있는 쪽', () => {
  it('맨 위에서는 아래에만, 끝에서는 위에만 더 있다', () => {
    expect(edgesOf(0, 1000, 500)).toEqual({ above: false, below: true });
    expect(edgesOf(500, 1000, 500)).toEqual({ above: true, below: false });
    expect(edgesOf(200, 1000, 500)).toEqual({ above: true, below: true });
  });

  it('반올림으로 1픽셀 남는 것은 끝으로 본다', () => {
    expect(edgesOf(499.4, 1000, 500).below).toBe(false);
    expect(edgesOf(0.6, 1000, 500).above).toBe(false);
  });
});
