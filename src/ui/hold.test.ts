import { describe, expect, it } from 'vitest';
import { holdIntervalMs } from './hold';

describe('꾹 눌러 연속 강화 간격', () => {
  it('누르고 있을수록 간격이 줄어들고 바닥값 아래로는 내려가지 않는다', () => {
    const first = holdIntervalMs(0);
    const mid = holdIntervalMs(5);
    const fast = holdIntervalMs(30);
    expect(first).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(fast);
    expect(fast).toBe(48);
  });
});
