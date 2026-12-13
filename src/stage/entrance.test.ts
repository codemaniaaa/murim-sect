import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { masterFor } from './challengers';
import { entranceFile, masterLayout, windFor, windFrame } from './entrance';

const foes = Array.from({ length: B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT }, (_, i) => i);

describe('비무 입장', () => {
  it('208명 중 고수 16명은 고유 초상, 일반 상대 186명은 여섯 가지 기운, 맞수 6명은 전용 결전지를 쓴다', () => {
    const ordinary = foes.filter(foe => windFor(foe));
    const masters = foes.filter(foe => masterFor(foe));
    expect(ordinary).toHaveLength(186);
    expect(masters).toHaveLength(16);
    expect(new Set(ordinary.map(entranceFile)).size).toBe(6);
    expect(new Set(masters.map(entranceFile)).size).toBe(16);
    expect(foes.filter(foe => !entranceFile(foe))).toEqual(G.STORY_FOES);
    for (const foe of [...ordinary, ...masters]) {
      expect(existsSync(`public/assets/${entranceFile(foe)}`), G.foeName(foe)).toBe(true);
    }
    for (const foe of masters) {
      expect(windFor(foe)).toBeUndefined();
      expect(masterFor(foe)!.eye).toBeGreaterThan(.2);
      expect(masterFor(foe)!.eye).toBeLessThan(.5);
    }
  });

  it('같은 상대로 만날 때 경지와 세계에 맞는 그림이 정해진다', () => {
    // 경지의 마지막 한 자리는 별호를 가진 고수이므로 바로 앞의 일반 상대와 비교한다.
    const edges = [0, 33, 35, 69, 71, 93, 100, 134, 136, 170, 172, 206];
    const keys = ['dust', 'bamboo', 'feather', 'lotus', 'thunder', 'tide'];
    expect(edges.map(entranceFile)).toEqual(keys.flatMap(key => Array(2).fill(`foe-wind-${key}.webp`)));
  });

  it('세 체형의 첫걸음은 달라도 첫 타격 때에는 제자리에 서며 반복전과 대회에서는 생략한다', () => {
    const duel = { foe: 0, repeat: false, tour: false };
    const open = [0, 1, 2].map(foe => windFrame({ ...duel, foe }, 0, false)!);
    expect(open[1].slide).toBeGreaterThan(open[0].slide);
    expect(open[2].lift).toBeGreaterThan(open[0].lift);
    for (const foe of foes) {
      const d = { ...duel, foe };
      if (windFor(foe)) expect(windFrame(d, .16, false)).toMatchObject({ slide: 0, lift: 0 });
      else expect(windFrame(d, .16, false)).toBeUndefined();
      expect(windFrame(d, .9, false)).toBeUndefined();
      expect(windFrame(d, .2, true)).toBeUndefined();
      expect(windFrame({ ...d, repeat: true }, .2, false)).toBeUndefined();
      expect(windFrame({ ...d, tour: true }, .2, false)).toBeUndefined();
    }
  });

  it('별호가 펼쳐질 때 대결 띠와 고수의 머리 사이에 들어간다', () => {
    for (const width of [240, 290, 330, 470, 530, 620, 710, 940, 1440]) {
      const fit = Math.max(.6, Math.min(1, width / 620));
      const f = masterLayout(width, fit, .42);
      expect(f.left).toBeGreaterThan(0);
      expect(f.left + f.span).toBeLessThan(width);
      expect(f.height).toBeGreaterThan(40);
      expect(f.top + f.height).toBeLessThan(282 - 192 * fit);
      expect(f).toMatchObject({ alpha: 1, reveal: 1 });
      expect(masterLayout(width, fit, 1.05).alpha).toBe(0);
    }
  });
});
