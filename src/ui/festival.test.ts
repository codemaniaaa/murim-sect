import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import * as B from '../core/balance';
import { deserialize, serialize } from '../core/save';
import { festivals } from '../stage/festival';
import { newPanorama, panoramas } from '../stage/prosperity';
import { pages } from './folio';

describe('축제와 연회', () => {
  it('기존 성장 업적과 같은 인원에 등불제와 대연회를 열고 일상은 따로 남긴다', () => {
    const s = G.createState();
    expect(pages(s, 'festival-6')).toEqual([]);
    expect(festivals.map(f => f.at)).toEqual(panoramas.slice(1).map(p => p.at));
    for (const [i, day] of festivals.entries()) {
      s.disciples = [day.at - 91, 35, 30, 25];
      const before = pages(s, 'festival-1');
      expect(before).toHaveLength(i * 3);
      s.disciples[3]++;
      const after = pages(s, 'festival-1');
      expect(after).toHaveLength(i * 3 + 3);
      expect(after.slice(0, i * 3)).toEqual(before);
      expect(after[day.scene - 1].group).toContain(day.name);
      expect(pages(s, 'sect-life-1')).toHaveLength(6);
    }
  });

  it('분신의 영입으로 열리고 제자가 500명을 넘은 저장도 보상 수령 없이 복원한다', () => {
    const s = G.createState();
    s.ascended = true;
    s.rank = B.IMMORTAL_FOE;
    s.stage = s.peak = B.STAGE_AVATAR;
    s.disciples = [32, 27, 22, 18];
    G.syncAchievements(s);
    s.silver = 1e9;
    s.autoSect = true;
    s.autoSectTimer = B.AVATAR_INTERVAL;
    expect(newPanorama(G.tick(s), 99)?.at).toBe(100);
    expect(pages(s, 'festival-1')).toHaveLength(3);
    s.disciples = [145, 133, 123, 102];
    const restored = deserialize(serialize(s))!;
    const before = structuredClone(restored);
    expect(pages(restored, 'festival-6').map(p => p.life?.scene)).toEqual([1,2,3,4,5,6]);
    expect(restored.claimedAchievements).toHaveLength(0);
    expect(restored).toEqual(before);
  });

  it('장면별 큰 그림과 미리보기, 개별 환경음이 모두 있다', () => {
    const s = G.createState();
    s.disciples[0] = 500;
    const album = pages(s, 'festival-4');
    expect(new Set(album.map(p => p.title)).size).toBe(6);
    expect(new Set(album.map(p => p.life?.sound)).size).toBe(6);
    for (const p of album) {
      expect(p.life?.festival).toBe(true);
      expect(p.art).toBe(`${p.id}.webp`);
      for (const file of [p.art, p.fallback, `afterword/amb-${p.life?.sound}.mp3`]) {
        expect(existsSync(`public/assets/${file}`), file).toBe(true);
      }
    }
  });
});
