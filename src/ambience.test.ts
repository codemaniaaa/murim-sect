import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AMBIENCES, LOOP_OVERLAP, fadeCurves, overlapFor } from './ambience';
import manifest from './ambience.json';

describe('환경음', () => {
  it('겹쳐 넘길 때 두 쪽의 힘을 더하면 언제나 1이다. 가운데에서 소리가 꺼지지 않는다', () => {
    const { rise, fall } = fadeCurves(33);
    for (let i = 0; i < rise.length; i++) expect(rise[i] ** 2 + fall[i] ** 2).toBeCloseTo(1, 5);
    expect(rise[0]).toBeCloseTo(0, 6);
    expect(rise[rise.length - 1]).toBeCloseTo(1, 6);
    expect(fall[0]).toBeCloseTo(1, 6);
    expect(fall[fall.length - 1]).toBeCloseTo(0, 6);
  });

  it('겹치는 시간은 소리 길이의 3분의 1을 넘지 않는다. 올라오는 것과 내려가는 것이 한 소리 안에서 겹치지 않는다', () => {
    expect(overlapFor(30)).toBe(LOOP_OVERLAP);
    expect(overlapFor(25)).toBe(LOOP_OVERLAP);
    expect(overlapFor(3)).toBe(1);
    for (const seconds of [1, 5, 25, 30]) expect(overlapFor(seconds) * 2).toBeLessThan(seconds);
  });

  it('적어 둔 파일이 모두 있다', () => {
    const files: Record<string, string | undefined> = manifest.files;
    for (const name of AMBIENCES) {
      const file = files[name];
      if (file) expect(existsSync(`public/assets/ambience/${file}`), file).toBe(true);
    }
  });
});
