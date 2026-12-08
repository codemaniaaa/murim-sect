import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLOUD_ASPECT, CLOUD_SEA, driftX, seaCloudHeight } from './atmosphere';

describe('선계의 구름바다', () => {
  it('띠는 오른쪽으로 흐르다가 다 나가면 왼쪽 밖에서 다시 들어온다', () => {
    const w = 900;
    const width = 400;
    // 처음 자리는 seed가 정한다. 0이면 왼쪽 밖에 다 숨어 있다
    expect(driftX(0, width, 5, w, 0)).toBe(-width);
    expect(driftX(0, width, 5, w, 10)).toBe(-width + 50);
    // 화면과 제 너비를 다 지나는 데 걸리는 시간이 한 바퀴다
    const lap = (w + width) / 5;
    expect(driftX(0.3, width, 5, w, 7 + lap)).toBeCloseTo(driftX(0.3, width, 5, w, 7), 6);
    for (let s = 0; s < 2000; s += 37) {
      const x = driftX(0.62, width, 5, w, s);
      expect(x).toBeGreaterThanOrEqual(-width);
      expect(x).toBeLessThan(w);
    }
  });

  it('두 층이 다른 빠르기로 흐른다. 가까운 층의 가장 느린 덩이도 먼 층의 가장 빠른 덩이보다 곱절은 빠르다', () => {
    const far = CLOUD_SEA.filter((c) => !c.near);
    const near = CLOUD_SEA.filter((c) => c.near);
    expect(far.length).toBeGreaterThanOrEqual(2);
    expect(near.length).toBeGreaterThanOrEqual(2);
    expect(Math.min(...near.map((c) => c.speed))).toBeGreaterThan(Math.max(...far.map((c) => c.speed)) * 2);
    // 먼 층부터 그려야 가까운 층이 앞에 놓인다
    expect(CLOUD_SEA.findIndex((c) => c.near)).toBe(far.length);
  });

  it('덩이의 아래가 배경의 돌바닥(무대 높이의 0.8)을 넘지 않는다', () => {
    const stageHeight = 320;
    for (const c of CLOUD_SEA) expect(c.y + seaCloudHeight(c) / 2 / stageHeight, `fx-cloud-${c.art} y=${c.y}`).toBeLessThanOrEqual(0.8);
  });

  it('별밤에도 구름바다에 남는 덩이가 두 층에 다 있다', () => {
    // stage.ts의 MIST_NIGHT_FROM과 같은 값이다. 위 끝이 이보다 높은 덩이는 별밤에 그리지 않는다
    const nightFrom = 0.4;
    const left = CLOUD_SEA.filter((c) => c.y - seaCloudHeight(c) / 2 / 320 >= nightFrom);
    expect(left.some((c) => c.near)).toBe(true);
    expect(left.some((c) => !c.near)).toBe(true);
  });

  it('구름 그림 셋이 있고 그림마다 비율이 적혀 있다', () => {
    expect(CLOUD_ASPECT).toHaveLength(3);
    for (let i = 0; i < CLOUD_ASPECT.length; i++) expect(existsSync(`public/assets/fx-cloud-${i}.webp`), `fx-cloud-${i}`).toBe(true);
    for (const c of CLOUD_SEA) expect(CLOUD_ASPECT[c.art]).toBeGreaterThan(1);
  });
});
