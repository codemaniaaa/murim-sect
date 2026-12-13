import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { newPanorama, panoramaAt, panoramas } from './prosperity';

describe('문파의 번영', () => {
  it('네 계층을 합산한 기존 업적과 똑같은 경계에서 원화가 열린다', () => {
    const s = G.createState();
    for (const scene of panoramas) {
      expect(existsSync(`public/assets/prosperity-${scene.at}.webp`)).toBe(true);
      for (const count of [scene.at - 1, scene.at]) {
        s.disciples = [count % 4 + Math.floor(count / 4), ...Array(3).fill(Math.floor(count / 4))];
        expect(G.achievementById(scene.id)!.check(s)).toBe(count === scene.at);
        expect(panoramaAt(G.totalDisciples(s)) === scene).toBe(count === scene.at);
      }
    }
  });

  it('여러 장을 한 번에 열면 가장 큰 마당 하나만 보여 주고 이전 저장의 업적은 되풀이하지 않는다', () => {
    const s = G.createState();
    s.disciples = [180, 140, 120, 70];
    const events = G.tick(s);
    expect(newPanorama(events, 0)?.at).toBe(500);
    expect(newPanorama([...events].reverse(), 99)?.at).toBe(500);
    expect(newPanorama(events, 510)).toBeUndefined();
    expect(newPanorama(G.tick(s), 0)).toBeUndefined();
    expect(panoramaAt(G.totalDisciples(s))?.at).toBe(500);
  });

  it('분신이 자동 영입해도 같은 순간에 열리고, 지난 장면은 보상 수령과 무관하다', () => {
    const s = G.createState();
    s.ascended = true;
    s.stage = s.peak = B.STAGE_AVATAR;
    s.disciples = [32, 27, 22, 18];
    G.syncAchievements(s);
    s.silver = 1e9;
    s.autoSect = true;
    s.autoSectTimer = B.AVATAR_INTERVAL;
    expect(newPanorama(G.tick(s), 99)?.at).toBe(100);
    expect(s.claimedAchievements).toHaveLength(0);
    expect(panoramaAt(G.totalDisciples(s))?.at).toBe(100);
  });
});
