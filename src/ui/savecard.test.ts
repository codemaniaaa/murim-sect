import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { saveSummary, savedAgo } from './savecard';

describe('저장 책갈피의 진행 요약', () => {
  it('경지 이름과 플레이 시간을 나눠 적는다', () => {
    const s = G.createState();
    s.time = 3600 * 2 + 60 * 5;
    const summary = saveSummary(s);
    expect(summary.stage).toBe(G.stageName(s.stage));
    expect(summary.detail).toContain('플레이');
    expect(summary.detail).not.toContain('환골탈태');
  });

  it('환골탈태를 했으면 횟수를 덧붙인다', () => {
    const s = G.createState();
    s.rebirths = 3;
    expect(saveSummary(s).detail).toContain('환골탈태 3회');
  });
});

describe('마지막 저장', () => {
  it('저장한 적이 없으면 적지 않는다', () => {
    expect(savedAgo(0, 5000)).toBe('');
  });

  it('막 저장했으면 방금이라 적는다', () => {
    expect(savedAgo(10_000, 11_000)).toBe('방금');
  });

  it('1분이 안 되면 초로, 넘으면 분으로 적는다', () => {
    expect(savedAgo(10_000, 17_000)).toBe('7초 전');
    expect(savedAgo(0 + 1, 1 + 125_000)).toBe('2분 전');
  });
});
