import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { STORY_FOES } from '../core/game';
import { arenaFor, lastStand, showdownFile } from './arena';
import { bandScale } from './form-cutin';
import { CUTIN_MS } from './juice';
import { openingFrame, showdownLayout, SHOWDOWN_MS } from './showdown';

describe('천하오절과 태고 야차의 결전', () => {
  it('여섯 맞수의 전용 그림을 같은 규격으로 가공한다', async () => {
    const files = STORY_FOES.map(foe => showdownFile(arenaFor(foe)!));
    expect(new Set(files).size).toBe(6);
    for (const file of files) {
      const info = await sharp(`public/assets/${file}`).metadata();
      expect([info.format, info.width, info.height]).toEqual(['webp', 960, 312]);
    }
  });

  it('체력 삼 할부터 마지막 공방을 알리고 절초로 쓰러진 순간에는 걷는다', () => {
    expect(lastStand(301, 1000)).toBe(false);
    expect(lastStand(300, 1000)).toBe(true);
    expect(lastStand(1, 1000)).toBe(true);
    expect(lastStand(0, 1000)).toBe(false);
    expect(lastStand(-10, 1000)).toBe(false);
  });

  it('체력과 시계, 양쪽의 눈, 가운데 이름을 서로 침범하지 않는다', () => {
    const frame = openingFrame(310)!;
    for (const foe of STORY_FOES) {
      const id = arenaFor(foe)!.id;
      for (const width of [320, 390, 470, 600, 620, 960, 1600]) {
        const { left, top, span, height, hero, rival } = showdownLayout(width, id === 'yaksha', id, frame);
        expect(left).toBeGreaterThan(0);
        expect(left + span).toBeLessThan(width);
        expect(top).toBeGreaterThan(62 * bandScale(width, frame.alpha));
        if (width >= 620) expect(top + height).toBeLessThan(106);
        for (const face of [hero, rival]) {
          expect(face.y).toBeLessThan(0);
          expect(face.y + face.h).toBeGreaterThan(height);
        }
        expect(hero.x + hero.w * .79).toBeLessThan(span * .33);
        expect(rival.x + rival.w * .40).toBeGreaterThan(span * .63);
        expect(hero.x).toBeLessThan(0);
        expect(rival.x + rival.w).toBeGreaterThan(span);
      }
    }
  });

  it('첫 수에 자동 절초를 써도 한 번만 펼친다', () => {
    expect(openingFrame(-1)).toBeNull();
    expect(openingFrame(SHOWDOWN_MS)).toBeNull();
    expect(openingFrame(600, 0)).toMatchObject({ alpha: 1, reveal: 1 });
    expect(openingFrame(630, 630, 620)).toBeNull();
    expect(openingFrame(200 + CUTIN_MS, CUTIN_MS)).toBeNull();
    expect(openingFrame(SHOWDOWN_MS + 20, 120)).not.toBeNull();
    expect(openingFrame(SHOWDOWN_MS + 20, 10)).toBeNull();
  });
});
