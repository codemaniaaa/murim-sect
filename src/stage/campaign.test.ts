import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { battleLine, campaignLand, campaignView, VICTORY_MS } from './campaign';
import sprites from './sprites.json';

function expedition(rivals = 3) {
  const s = G.createState();
  s.peak = B.STAGE_WAR + 2;
  s.rivals = rivals;
  s.disciples = [60, 40, 20, 10];
  return s;
}

describe('문파 대전의 전장', () => {
  it('모든 본거지, 문파별 깃발과 양쪽 행렬에 다른 그림이 있다', () => {
    const { flags, leader, rival } = sprites.campaign;
    expect(flags).toHaveLength(B.RIVALS.length);
    expect(leader).toHaveLength(4);
    expect(rival).toHaveLength(4);
    const files = [...flags, ...leader, ...rival].map(info => info.file);
    B.RIVALS.forEach((_, i) => files.push(campaignLand(i)));
    expect(new Set(files).size).toBe(28);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
  });

  it('조회해도 공략하는 문파나 진행률은 변하지 않는다', () => {
    const s = expedition();
    expect(campaignView(s, null, null, 0).status).toBe('ready');
    G.march(s);
    s.warProgress = G.nextRival(s)!.strength * 0.375;
    const before = structuredClone(s);
    expect(campaignView(s, 0, null, 0)).toMatchObject({ index: 0, status: 'done', progress: 1 });
    expect(campaignView(s, 9, null, 0)).toMatchObject({ index: 9, status: 'locked', progress: 0 });
    expect(campaignView(s, null, null, 0)).toMatchObject({ index: 3, status: 'siege', progress: 0.375 });
    expect(s).toEqual(before);
  });

  it('진행률이 다 차도 복속 사건이 와야 승리를 그린다', () => {
    const s = expedition();
    G.march(s);
    s.warProgress = G.nextRival(s)!.strength;
    expect(campaignView(s, null, null, 0).status).toBe('siege');
    expect(campaignView(s, null, { rival: 3, at: 0 }, 0).status).toBe('siege');
    expect(G.tick(s)).toContainEqual({ type: 'conquest', rival: 3 });
    expect(campaignView(s, null, { rival: 3, at: 200 }, 400)).toMatchObject({ index: 3, status: 'victory', progress: 1 });
    expect(campaignView(s, null, null, 400)).toMatchObject({ index: 4, status: 'ready' });
  });

  it('자동 출정은 직전 승리를 잠시 보여 주는 동안에도 진행된다', () => {
    const s = expedition();
    s.autoWar = true;
    G.march(s);
    s.warProgress = G.nextRival(s)!.strength - 1;
    G.tick(s);
    G.tick(s);
    expect(s.warring).toBe(true);
    const victory = { rival: 3, at: 100 };
    expect(campaignView(s, null, victory, 101).status).toBe('victory');
    expect(campaignView(s, null, victory, 100 + VICTORY_MS)).toMatchObject({ index: 4, status: 'siege' });
    expect(campaignView(s, 5, victory, 110)).toMatchObject({ index: 5, status: 'locked' });
  });

  it('마지막 문파까지 복속한 뒤에도 전장을 살펴볼 수 있다', () => {
    const s = expedition(B.RIVALS.length);
    expect(campaignView(s, null, null, 0)).toMatchObject({ cleared: true, index: 9, status: 'done' });
    expect(campaignView(s, 3, null, 0)).toMatchObject({ cleared: true, index: 3, status: 'done' });
    expect(G.canMarch(s)).toBe(false);
  });

  it('행렬은 공략이 진행될수록 전진하고 연출 줄이기에서는 출정 동작을 건너뛴다', () => {
    expect(battleLine(0, 0, false)).toBeLessThan(battleLine(0, 950, false));
    expect(battleLine(0, 2500, false)).toBeLessThan(battleLine(1, 2500, false));
    expect(battleLine(0.6, 0, true)).toBe(battleLine(0.6, 2500, false));
  });
});
