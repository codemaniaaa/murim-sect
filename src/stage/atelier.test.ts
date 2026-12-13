import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { accessible, atelierView, completedWork, COMPLETE_MS, GUARD_INDEX, landscape, PILL_INDEX,
  POUR_MS, replayWork, stations, workFile, works } from './atelier';
import sprites from './sprites.json';

function house(stage = B.STAGE_FURNACE) {
  const s = G.createState();
  s.ascended = true;
  s.peak = s.stage = stage;
  s.springs = 2;
  s.incense = 5000000;
  s.qi = 1e13;
  return s;
}

describe('선부 제작과 완성 기록', () => {
  it('네 풍경과 여섯 법보, 연단로와 단약의 세 그림씩을 따로 준비한다', () => {
    const { jewels, fires, elixirs } = sprites.atelier;
    expect([jewels.length, fires.length, elixirs.length]).toEqual([6, 3, 3]);
    const files = [...stations.map(landscape), ...[...jewels, ...fires, ...elixirs].map(a => a.file)];
    expect(new Set(files).size).toBe(16);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
    works.forEach((_, index) => expect(files).toContain(workFile(index)));
  });

  it('축기 초입과 숙련, 금단, 대승에서 차례로 열린다', () => {
    [B.STAGE_ARTIFACT, B.STAGE_ARTIFACT_REFINE, B.STAGE_FURNACE, B.STAGE_KALPA].forEach((stage, i) => {
      expect(stations.filter(key => accessible(house(stage), key))).toEqual(stations.slice(0, i + 1));
    });
    expect(atelierView(house(B.STAGE_ARTIFACT), 'guard', null, 0, false).station).toBe('forge');
  });

  it('향화가 모여도 벼리기 전에는 완성되지 않으며 다시 보기로는 지출하지 않는다', () => {
    const s = house();
    s.incense = B.ARTIFACTS[0].cost / 2;
    expect(atelierView(s, 'forge', null, 0, false)).toMatchObject({ phase: 'ready', percent: 50 });
    expect(G.forgeArtifact(s)).toEqual([]);
    expect(replayWork(s, 0, 'forge', 0)).toBeNull();
    s.incense *= 2;
    const event = completedWork(G.forgeArtifact(s)[0], 500);
    expect(s.incense).toBe(0);
    expect(atelierView(s, 'forge', event, 501, false)).toMatchObject({ index: 0, phase: 'complete' });
    expect(atelierView(s, 'forge', event, 500 + COMPLETE_MS, false)).toMatchObject({ index: 1, phase: 'ready' });
    const before = structuredClone(s);
    const replay = replayWork(s, 0, 'refine', 0);
    expect(replay?.station).toBe('forge');
    expect(atelierView(s, 'forge', replay, 30000, false).phase).toBe('replay');
    expect(s).toEqual(before);
  });

  it('법보를 얻은 순서대로 연마하고 봉보에서는 효과가 멎은 표시를 붙인다', () => {
    const s = house();
    expect(atelierView(s, 'refine', null, 0, false).percent).toBe(0);
    for (let i = 0; i < B.ARTIFACTS.length; i++) {
      G.forgeArtifact(s);
      const event = completedWork(G.refineArtifact(s)[0], 0);
      expect(atelierView(s, 'refine', event, 100, false)).toMatchObject({ index: i, phase: 'complete' });
      expect(replayWork(s, i, 'refine', 100)?.station).toBe('refine');
    }
    s.sealing = true;
    s.seals = B.SEALS.findIndex(seal => seal.kind === 'artifact');
    expect(atelierView(s, 'refine', null, 10, false)).toMatchObject({ phase: 'done', sealed: true });
    expect(atelierView(s, 'fire', null, 10, false).sealed).toBe(false);
  });

  it('연단로는 완료 때 한 병만 차감하고 다음 단약을 굽는 동안 직전 결과를 보여 준다', () => {
    const s = house();
    s.autoBake = true;
    expect(completedWork(G.startBake(s)[0], 100)).toBeNull();
    expect(atelierView(s, 'fire', null, 100, false)).toMatchObject({ phase: 'baking', pour: 0 });
    s.bakeLeft = B.PILL_SECONDS / 4;
    expect(atelierView(s, 'fire', null, 100, false)).toMatchObject({ percent: 75, pour: null });
    expect(G.springStock(s)).toBe(2);
    expect(replayWork(s, PILL_INDEX, 'fire', 100)).toBeNull();
    s.bakeLeft = B.TICK;
    const event = completedWork(G.tick(s).find(e => e.type === 'pill')!, 0);
    expect(G.springStock(s)).toBe(1);
    expect(s.baking).toBe(true);
    expect(atelierView(s, 'fire', event, 0, false).phase).toBe('complete');
    expect(atelierView(s, 'fire', event, COMPLETE_MS, false).phase).toBe('baking');
    expect(atelierView(s, 'forge', event, 0, false).phase).toBe('ready');
    const before = structuredClone(s);
    const replay = replayWork(s, PILL_INDEX, 'forge', 0);
    expect(atelierView(s, 'fire', replay, POUR_MS / 2, false).pour).toBe(0.5);
    expect(atelierView(s, 'fire', replay, POUR_MS + 900, false).reveal).toBe(900);
    expect(atelierView(s, 'fire', replay, 10, true)).toEqual(atelierView(s, 'fire', replay, 3000, true));
    expect(s).toEqual(before);
  });

  it('호심경은 다른 법보와 따로 세고 재료가 없어도 완성 기록은 남는다', () => {
    const s = house(B.STAGE_KALPA);
    expect(replayWork(s, GUARD_INDEX, 'guard', 0)).toBeNull();
    const event = completedWork(G.forgeGuard(s)[0], 0);
    expect(atelierView(s, 'guard', event, 100, false)).toMatchObject({ index: GUARD_INDEX, phase: 'complete' });
    expect(s.artifacts).toBe(0);
    s.incense = 0;
    expect(replayWork(s, GUARD_INDEX, 'fire', 0)?.station).toBe('guard');
  });
});
