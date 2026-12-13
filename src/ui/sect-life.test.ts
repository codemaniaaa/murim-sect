import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { STAGE_SECT } from '../core/balance';
import { deserialize, serialize } from '../core/save';
import { pages } from './folio';

describe('문파의 하루', () => {
  it('첫 제자와 다섯 번째 제자가 들어올 때마다 세 장씩 열고 처음 펼친 순서를 지킨다', () => {
    const s = G.createState();
    expect(pages(s, 'sect-life-1')).toEqual([]);
    s.stage = STAGE_SECT - 1;
    s.qi = s.fame = 1e15;
    G.breakthrough(s);
    const first = pages(s, 'sect-life-1');
    expect(first.map(p => p.id)).toEqual(['sect-life-1', 'sect-life-2', 'sect-life-3']);
    s.silver = 1e9;
    G.recruit(s, 0, 3);
    expect(pages(s, 'sect-life-4')).toEqual(first);
    G.recruit(s, 0, 1);
    const both = pages(s, 'sect-life-4');
    expect(both).toHaveLength(6);
    expect(both.slice(0, 3)).toEqual(first);
    expect(both.map(p => p.life?.scene)).toEqual([1,2,3,4,5,6]);
  });

  it('기존 저장에서 모든 등급의 제자를 세고, 감상해도 저장과 화첩 점수가 그대로다', () => {
    const s = G.createState();
    s.stage = s.peak = STAGE_SECT;
    s.disciples = [2, 1, 1, 1];
    const restored = deserialize(serialize(s))!;
    const before = structuredClone(restored);
    const score = G.codexReachableTier(restored);
    const both = pages(restored, 'sect-life-6');
    expect(both).toHaveLength(6);
    expect(G.codexReachableTier(restored)).toBe(score);
    expect(restored).toEqual(before);
    expect(pages(restored, 'afterword-10')).toEqual([]);
  });

  it('여섯 장의 감상용 원화와 작은 그림, 각 장소의 환경음이 있다', () => {
    const s = G.createState();
    s.disciples[0] = 500;
    const album = pages(s, 'sect-life-1');
    expect(new Set(album.map(p => p.title)).size).toBe(6);
    for (const p of album) {
      expect(p.wide).toBe(true);
      expect(p.art).toBe(`${p.id}.webp`);
      for (const file of [p.art, p.fallback, `afterword/amb-${p.life?.sound}.mp3`]) {
        expect(existsSync(`public/assets/${file}`), file).toBe(true);
      }
    }
  });
});
