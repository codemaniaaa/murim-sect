import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import sprites from './sprites.json';
import { ambienceFor, backgroundFor, costumeFor, stagePainting } from './stage';

const n = B.SUBSTAGE_NAMES.length;
/** 선계의 경지 번호(연기 0, 진선 8)와 소단계로 무대의 단계를 만든다 */
const immortal = (realm: number, sub = 0) => B.IMMORTAL_STAGE + realm * n + sub;

describe('복장', () => {
  it('강호의 여덟 경지에서 서로 다른 옷을 입는다', () => {
    expect(B.REALM_NAMES.map((_, realm) => costumeFor(realm * n))).toEqual([0, 1, 7, 2, 10, 3, 11, 8]);
  });

  it('선계의 아홉 경지에서 서로 다른 옷을 입는다', () => {
    expect(B.IMMORTAL_REALM_NAMES.map((_, realm) => costumeFor(immortal(realm)))).toEqual([4, 12, 13, 5, 14, 15, 6, 16, 9]);
  });

  it('열일곱 벌의 복장에 공격·회피·반격 그림과 발 기준점이 있다', () => {
    const files = new Set<string>();
    expect(sprites.heroMotions).toHaveLength(sprites.heroes.length);
    sprites.heroMotions.forEach((poses, index) => {
      for (const action of ['strike', 'evade', 'counter'] as const) {
        const frame = poses[action];
        expect(frame.file).toBe(`motion-${index + 1}-${action}.webp`);
        expect(existsSync('public/assets/' + frame.file)).toBe(true);
        expect(frame.width).toBeGreaterThan(0);
        expect(frame.height).toBeGreaterThan(0);
        expect(frame.sourceHeight).toBeGreaterThan(0);
        expect(frame.anchorX).toBeGreaterThan(0.3);
        expect(frame.anchorX).toBeLessThan(0.7);
        files.add(frame.file);
      }
    });
    expect(files.size).toBe(51);
  });

  it('모든 소단계에서 네 동작과 초상이 같은 옷이다', () => {
    expect(sprites.heroes).toHaveLength(B.REALM_NAMES.length + B.IMMORTAL_REALM_NAMES.length);
    expect(sprites.portraits).toHaveLength(sprites.heroes.length);
    for (let stage = 0; stage <= immortal(8, 2); stage++) {
      const index = costumeFor(stage);
      expect(index).toBe(costumeFor(stage - stage % n));
      expect(sprites.portraits[index].file).toBe(`portrait-${index + 1}.webp`);
      expect(existsSync('public/assets/' + sprites.portraits[index].file)).toBe(true);
      const frames = sprites.heroes[index];
      for (const pose of ['meditate', 'stance', 'attack', 'hit'] as const) {
        expect(frames[pose].file).toBe(`hero-${index + 1}-${pose}.webp`);
        expect(frames[pose].sourceHeight).toBeGreaterThan(frames.stance.sourceHeight * 0.5);
        expect(existsSync('public/assets/' + frames[pose].file)).toBe(true);
      }
    }
  });
});

describe('배경', () => {
  it('산자락에서만 좁은 무대에 맞춰 초가와 해를 함께 담는다', () => {
    expect(stagePainting(0, 360)).toBe('bg-1-narrow.webp');
    expect(stagePainting(0, 520)).toBe('bg-1-dawn.jpg');
    sprites.backgrounds.slice(1).forEach(({ file }, i) => expect(stagePainting(i + 1, 320)).toBe(file));
  });

  it('강호에서는 올라 본 가장 높은 경지를 따른다', () => {
    const at = (peak: number) => backgroundFor({ ascended: false, stage: 0, peak });
    expect(at(0)).toBe(0);
    expect(at(B.STAGE_SECT)).toBe(1);
    expect(at(B.STAGE_REBIRTH)).toBe(2);
    expect(at(B.STAGE_CAVE)).toBe(3);
    expect(at(B.IMMORTAL_STAGE - 1)).toBe(3);
  });

  it('선계의 하늘은 두 경지마다 바뀐다. 맑은 하늘, 별밤, 서광, 겁운, 걷힌 하늘의 차례다', () => {
    const at = (realm: number, sub = 0) => backgroundFor({ ascended: true, stage: immortal(realm, sub), peak: immortal(8, 2) });
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((realm) => at(realm))).toEqual([4, 4, 6, 6, 7, 7, 5, 5, 8]);
    expect(at(1, 2)).toBe(4);
    expect(at(7, 2)).toBe(5);
  });

  it('겁운의 하늘은 전처럼 대승에서 시작한다', () => {
    expect(backgroundFor({ ascended: true, stage: B.STAGE_KALPA - 1, peak: B.STAGE_KALPA })).toBe(7);
    expect(backgroundFor({ ascended: true, stage: B.STAGE_KALPA, peak: B.STAGE_KALPA })).toBe(5);
  });

  it('선계의 하늘은 지금 경지를 따른다. 천겁을 넘겨 연기로 돌아가면 맑은 하늘이다', () => {
    expect(backgroundFor({ ascended: true, stage: B.IMMORTAL_STAGE, peak: immortal(8, 2) })).toBe(4);
  });

  it('고른 배경의 그림이 모두 있다', () => {
    for (let realm = 0; realm <= 8; realm++) {
      expect(sprites.backgrounds[backgroundFor({ ascended: true, stage: immortal(realm), peak: 0 })]).toBeDefined();
    }
    expect(sprites.backgrounds).toHaveLength(9);
  });
});

describe('환경음', () => {
  const at = (realm: number) => ambienceFor({ ascended: true, stage: immortal(realm), peak: immortal(8, 2) });

  it('강호의 산자락은 솔바람, 구름 위의 대문파는 높은 바람이다', () => {
    const mortal = (peak: number) => ambienceFor({ ascended: false, stage: 0, peak });
    expect(mortal(0)).toBe('hill');
    expect(mortal(B.STAGE_SECT)).toBe('hill');
    expect(mortal(B.STAGE_REBIRTH)).toBe('hill');
    expect(mortal(B.STAGE_CAVE)).toBe('cloud');
  });

  it('선계에서는 하늘을 따른다. 별밤은 풀벌레, 겁운은 천둥, 나머지는 높은 바람이다', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((realm) => at(realm))).toEqual(['cloud', 'cloud', 'night', 'night', 'cloud', 'cloud', 'storm', 'storm', 'cloud']);
  });
});
