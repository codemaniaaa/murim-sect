import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { IMMORTAL_REALM_NAMES, REALM_NAMES } from '../core/balance';
import { meditationArt, meditationFrame, nextBreath } from './meditation';

describe('경지별 좌선', () => {
  it('삼류부터 진선까지 전용 원화에 손끝 한 곳 또는 두 곳을 맞춘다', () => {
    const names = [...REALM_NAMES, ...IMMORTAL_REALM_NAMES];
    expect(meditationArt).toHaveLength(names.length);
    for (const [realm, art] of meditationArt.entries()) {
      expect(art.file).toBe(`meditation-${realm}.webp`);
      expect(existsSync(`public/assets/${art.file}`), names[realm]).toBe(true);
      expect([1, 2]).toContain(art.points.length);
      for (const [u, v] of art.points) {
        expect(u).toBeGreaterThan(0);
        expect(u).toBeLessThan(1);
        expect(v).toBeGreaterThan(.3);
        expect(v).toBeLessThan(.8);
      }
    }
  });

  it('가속을 바꿀 때에도 들숨이 이어지고 내쉬는 절반에만 물결을 낸다', () => {
    const opening = nextBreath(0, 1.25, false, false);
    expect(opening).toBe(.25);
    const peak = nextBreath(opening, .625, true, false);
    expect(meditationFrame(6, peak, true, false)).toMatchObject({ inhale: 1, lift: 22, exhale: 0 });
    const release = nextBreath(peak, 1.25, false, false);
    expect(meditationFrame(6, release, false, false).exhale).toBe(.5);
    expect(meditationFrame(6, nextBreath(release, .625, true, false), true, false))
      .toMatchObject({ inhale: 0, exhale: 0, lift: 14 });
  });

  it('현경부터는 떠오르고, 가장 큰 물결도 무대 바닥 안에서 사라진다', () => {
    for (const realm of meditationArt.keys()) {
      for (const phase of [0, .25, .5, .75]) {
        const f = meditationFrame(realm, phase, true, false);
        expect(f.lift > 0).toBe(realm >= 6);
        expect(f.radius * 1.29 * .21 + 2).toBeLessThan(320 - Math.round(320 * .88));
        if (realm >= 6) expect(f.haloHeight + f.lift).toBeGreaterThan(f.haloRadius * 1.04);
      }
    }
  });

  it('연출 줄이기에서는 시간에 관계없이 부양 높이와 빛을 고정하고 파문을 끈다', () => {
    expect(nextBreath(3.4, .05, true, true)).toBe(0);
    const still = meditationFrame(16, 0, true, true);
    expect(still).toMatchObject({ lift: 18, exhale: 0, turn: 0, inhale: .5 });
    expect(meditationFrame(16, 888.75, true, true)).toEqual(still);
  });
});
