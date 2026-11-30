import { describe, expect, it } from 'vitest';
import { climbProgress, rootStage, sealSlot } from './hero';

describe('영근의 그림 단계', () => {
  it('등선한 직후(13~15)는 새싹이다', () => {
    expect(rootStage(13)).toBe(1);
    expect(rootStage(19)).toBe(1);
  });

  it('열 단계마다 한 장씩 자라고 50부터는 다 자란 영목이다', () => {
    expect([20, 29, 30, 40, 49, 50, 200].map(rootStage)).toEqual([2, 2, 3, 4, 4, 5, 5]);
  });
});

describe('다시 오르는 길', () => {
  it('돌아간 자리에서는 비어 있고 다시 올라야 하는 자리에서 다 찬다', () => {
    expect(climbProgress(24, 24, 45)).toBe(0);
    expect(climbProgress(45, 24, 45)).toBe(1);
    expect(climbProgress(50, 24, 45)).toBe(1);
  });

  it('그 사이는 오른 만큼 찬다', () => {
    expect(climbProgress(31.5, 24, 45)).toBeCloseTo(7.5 / 21);
  });

  it('돌아간 자리보다 아래이거나 길이 없으면 넘치지 않는다', () => {
    expect(climbProgress(10, 24, 45)).toBe(0);
    expect(climbProgress(3, 5, 5)).toBe(1);
  });
});

describe('금제의 다섯 칸', () => {
  it('넘긴 것, 지금 건 것, 그 뒤의 것으로 나뉜다', () => {
    expect([0, 1, 2, 3, 4].map((i) => sealSlot(i, 2, true))).toEqual(['done', 'done', 'sealed', 'later', 'later']);
  });

  it('걸지 않았으면 다음 차례의 칸이 다음 목표다', () => {
    expect(sealSlot(2, 2, false)).toBe('next');
  });

  it('다 넘겼으면 다섯 모두 풀렸다', () => {
    expect([0, 1, 2, 3, 4].every((i) => sealSlot(i, 5, false) === 'done')).toBe(true);
  });
});
