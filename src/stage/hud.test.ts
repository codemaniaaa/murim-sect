import { describe, expect, it } from 'vitest';
import { bandLayout, DIAL_D, faceBox, FOE_FACES, RING_D, trailAfter } from './hud';
import sprites from './sprites.json';

describe('비무 대결 띠의 자리', () => {
  it('자리가 넉넉하면 두 사람의 가운데에 원판을 둔다', () => {
    const at = bandLayout(1200, 480, 864, 0);
    expect(at.cx).toBe(672);
  });

  it('왼쪽 위에 얹힌 것과 겹치지 않게 오른쪽으로 민다', () => {
    // 사용자의 창(2048×983)에서 잰 값이다. 무대의 너비 839, 그때 무대 왼쪽 위에 얹혀 있던 다음 해금 판의 오른쪽 끝 324
    const at = bandLayout(839, 336, 604, 324 + 8);
    expect(at.heroRing - RING_D / 2).toBeGreaterThanOrEqual(332);
    expect(at.foeRing + RING_D / 2).toBeLessThanOrEqual(839);
  });

  it('좌우가 원판을 사이에 두고 같다', () => {
    const at = bandLayout(760, 304, 547, 436);
    expect(at.cx - at.heroBar[1]).toBeCloseTo(at.foeBar[0] - at.cx);
    expect(at.heroBar[1] - at.heroBar[0]).toBeCloseTo(at.foeBar[1] - at.foeBar[0]);
    expect(at.heroBar[1]).toBeLessThan(at.cx - DIAL_D / 2);
  });

  it('좁아도 막대는 체력의 차이가 읽힐 만큼 남는다', () => {
    const at = bandLayout(760, 304, 547, 436);
    expect(at.bar).toBeGreaterThanOrEqual(96);
  });

  it.each([[290, 0], [330, 0], [360, 0], [480, 96], [839, 332]])(
    '무대 너비 %i에서 낙관 끝 %i와 오른쪽 변 사이에 두 초상이 모두 들어간다',
    (width, left) => {
      const at = bandLayout(width, width * 0.34, width * 0.76, left);
      expect((at.heroRing - RING_D / 2) * at.scale).toBeGreaterThanOrEqual(Math.max(8, left) - 0.001);
      expect((at.foeRing + RING_D / 2) * at.scale).toBeLessThanOrEqual(width - 8 + 0.001);
    },
  );
});

describe('상대의 얼굴', () => {
  it('상대 그림마다 얼굴의 자리가 있다', () => {
    const files = new Set<string>();
    const walk = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        const o = v as Record<string, unknown>;
        if (typeof o.file === 'string' && o.file.startsWith('foe')) files.add(o.file);
        Object.values(o).forEach(walk);
      }
    };
    for (const key of ['foe', 'finalFoes', 'immortalFoe', 'foe2', 'foe3', 'immortalFoe2', 'immortalFoe3'] as const) walk(sprites[key]);
    for (const file of files) expect(FOE_FACES[file], file).toBeDefined();
  });

  it('얼굴은 그림 안에 있다', () => {
    for (const [cx, cy, side] of Object.values(FOE_FACES)) {
      expect(cx).toBeGreaterThan(0);
      expect(cx).toBeLessThan(1);
      expect(cy - side / 2).toBeGreaterThan(-0.03);
    }
  });

  it('모르는 그림은 위쪽 가운데를 자른다', () => {
    const box = faceBox('없는-그림.webp', 100, 200);
    expect(box.x + box.side / 2).toBeCloseTo(50);
  });
});

describe('맞은 자국', () => {
  it('막대가 줄면 자국이 한 박자 늦게 따라온다', () => {
    expect(trailAfter(1, 0.5, 0.1)).toBeCloseTo(0.94);
    expect(trailAfter(0.52, 0.5, 1)).toBe(0.5);
  });

  it('막대가 늘면 곧바로 따라간다', () => {
    expect(trailAfter(0.3, 0.8, 0.1)).toBe(0.8);
  });
});
