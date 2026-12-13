import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import * as B from '../core/balance';
import { deserialize, serialize } from '../core/save';
import { afterword, LIVES, personName, PRINTS } from './people-stories';
import { pages } from './folio';
import { rivalPortrait } from './encounters';
import { masterFor } from '../stage/challengers';

function ready() {
  const s = G.createState();
  s.stage = s.peak = B.STAGE_TOURNAMENT;
  s.skills = { swordArt: 30, footwork: 20, bodyGuard: 30, mentalArt: 35 };
  s.rank = 10;
  s.autoDuel = s.autoUlt = false;
  return s;
}

describe('무림 인물첩', () => {
  it('후일담을 열면 격파한 사람만 서열 순으로 보이고 다른 화첩과 진행은 그대로다', () => {
    const s = ready();
    const before = pages(s, 'dress-1');
    s.duelMemories = { 195: 'won', 10: 'met', 22: 'won', 11: 'won' };
    const saved = serialize(s);
    expect(pages(s, 'afterword-22')).toEqual([afterword(22), afterword(195)]);
    expect(pages(s, 'dress-1')).toEqual(before);
    expect(serialize(s)).toEqual(saved);
    expect(pages(G.createState(), 'afterword-10')).toEqual([]);
  });

  it('시간이 없는 옛 승리에도 스물두 장의 큰 그림과 미리보기가 각각 연결된다', () => {
    const saved = JSON.parse(readFileSync(new URL('../../tools/fixtures/journey/ending.json', import.meta.url), 'utf8'));
    delete saved.state.duelMemories;
    delete saved.state.duelBests;
    const s = deserialize(JSON.stringify(saved))!;
    const album = pages(s, 'afterword-10');
    expect(s.duelBests).toEqual({});
    expect(Object.keys(PRINTS).sort()).toEqual(Object.keys(LIVES).sort());
    expect(new Set(album.map(p => p.title)).size).toBe(22);
    expect(album.map(p => p.afterword)).toEqual(Array.from({ length: 22 }, (_, i) => i + 1));
    for (const p of album) expect(existsSync(`public/assets/afterword/amb-${p.afterword}.mp3`), p.title).toBe(true);
    expect(album.map(p => p.detail)).toEqual(G.ALBUM_FOES.map(id => LIVES[personName(id)][1]));
    const files = album.flatMap(p => [p.art, p.fallback]);
    expect(new Set(files).size).toBe(44);
    for (const file of files) expect(existsSync(`public/assets/${file}`), file).toBe(true);
  });

  it('강호 열세 명과 선방 아홉 명에게 서로 다른 초상과 소전, 후일담이 있다', () => {
    expect(G.ALBUM_FOES.filter(id => !G.immortalFoe(id))).toHaveLength(13);
    expect(G.ALBUM_FOES.filter(G.immortalFoe)).toHaveLength(9);
    expect(G.ALBUM_FOES.map(personName).sort()).toEqual(Object.keys(LIVES).sort());
    expect(new Set(Object.values(LIVES).flat()).size).toBe(44);
    const files = G.ALBUM_FOES.map(id => masterFor(id)?.portrait ?? rivalPortrait(id));
    expect(files).not.toContain(undefined);
    expect(new Set(files).size).toBe(22);
  });

  it('첫 대면에 패해도 이름이 남고, 환골탈태 뒤 더 빠른 정규 승리만 기록을 바꾼다', () => {
    const s = ready();
    expect(G.challenge(s)).toEqual([{ type: 'duelStart', foe: 10, repeat: false }]);
    s.duel!.heroHp = 0.01;
    s.duel!.foeHp = 1e9;
    G.tick(s);
    expect(s.duelMemories).toEqual({ 10: 'met' });
    expect(s.duelBests).toEqual({});
    const resumed = deserialize(serialize(s))!;
    for (const [elapsed, best] of [[6, 6.1], [8, 6.1], [3, 3.1]]) {
      resumed.rank = 10;
      resumed.peak = resumed.stage = s.stage;
      resumed.skills = { ...s.skills };
      G.challenge(resumed);
      Object.assign(resumed.duel!, { foeHp: 1, elapsed });
      const result = G.tick(resumed).find(e => e.type === 'duelEnd');
      expect(result).toMatchObject({ won: true, fame: G.fameReward(10) });
      expect(result).not.toHaveProperty('firstVictory');
      expect(resumed.rank).toBe(11);
      resumed.lifeQi = B.BONE_QI_UNIT * 1e6 ** resumed.rebirths;
      expect(G.rebirth(resumed).length).toBeGreaterThan(0);
      expect(resumed.duelMemories[10]).toBe('won');
      expect(deserialize(serialize(resumed))!.duelBests[10]).toBeCloseTo(best);
    }
  });

  it.each([0, 600])('폐관 중 자동으로 이긴 정규 비무를 기록한다 (틱 %i초)', ticked => {
    const s = ready();
    s.autoDuel = true;
    G.seclude(s, 601, () => {}, ticked);
    expect(s.duelMemories[10]).toBe('won');
    expect(s.duelBests[10]).toBeGreaterThan(0);
    expect(s.duelMemories[11]).toBeUndefined();
  });

  it('대회와 반복전으로는 대면도 최단 시간도 얻지 않는다', () => {
    const s = ready();
    G.enterTour(s);
    Object.assign(s.duel!, { foe: 10, foeHp: 1 });
    G.tick(s);
    expect(s.duelMemories).toEqual({});
    expect(s.duelBests).toEqual({});
    s.duel = null;
    s.duelMemories[10] = 'won';
    s.duelBests[10] = 5;
    G.challenge(s);
    Object.assign(s.duel!, { repeat: true, foeHp: 1 });
    G.tick(s);
    expect(s.duelBests[10]).toBe(5);
  });

  it('직전 버전에서 마지막으로 만난 맞수와 진행 중 정규 비무를 근거로 복원한다', () => {
    const s = ready();
    G.challenge(s);
    const save = JSON.parse(serialize(s));
    delete save.state.duelBests;
    save.state.duelMemories = {};
    expect(deserialize(JSON.stringify(save))!.duelMemories).toEqual({ 10: 'met' });
    save.state.duel = null;
    save.state.rank = 0;
    save.state.duelMemories = { 95: 'met' };
    const restored = deserialize(JSON.stringify(save))!;
    expect(Object.keys(restored.duelMemories)).toHaveLength(9);
    expect(restored.duelMemories[94]).toBe('won');
    expect(restored.duelMemories[95]).toBe('met');
    expect(restored.duelBests).toEqual({});
    expect(deserialize(serialize(restored))!.duelMemories).toEqual(restored.duelMemories);
  });

  it('승리한 대상의 유효한 시간만 읽고, 천겁으로 서열이 돌아가도 남긴다', () => {
    const s = deserialize(readFileSync(new URL('../../tools/fixtures/journey/ending.json', import.meta.url), 'utf8'))!;
    s.duelMemories = { 10: 'won', 22: 'won', 34: 'met', 46: 'won', 111: 'won', 112: 'won', 123: 'won' };
    s.duelBests = { 10: -1, 22: 0, 34: 3, 46: B.DUEL_TIME_LIMIT + 1, 111: 3.4, 112: 1, 123: NaN };
    const loaded = deserialize(serialize(s))!;
    expect(loaded.duelBests).toEqual({ 111: 3.4 });
    expect(loaded.duelMemories[112]).toBeUndefined();
    expect(G.tribulate(loaded).length).toBeGreaterThan(0);
    expect(loaded.duelBests[111]).toBe(3.4);
    expect(loaded.duelMemories[111]).toBe('won');
    expect(G.createState().duelMemories).toEqual({});
  });
});
