import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import * as B from '../core/balance';
import { deserialize, serialize } from '../core/save';
import { rivalPortrait, VOICES } from './encounters';
import { epilogue } from './epilogue';
import { seclusionReturnLines } from './ui';

function ending() {
  return deserialize(readFileSync(new URL('../../tools/fixtures/journey/ending.json', import.meta.url), 'utf8'))!;
}

function contender() {
  const s = G.createState();
  s.stage = s.peak = B.STAGE_FINAL_FIVE;
  s.rank = B.LADDER_FOE_COUNT;
  s.skills = { mentalArt: 220, swordArt: 160, footwork: 160, bodyGuard: 160 };
  s.lifeQi = B.BONE_QI_UNIT;
  s.autoUlt = false;
  return s;
}

describe('맞수의 한마디', () => {
  it('천하오절과 마지막 야차만 서로 다른 전용 초상을 쓴다', () => {
    const last = B.IMMORTAL_FOE + B.IMMORTAL_RANK_BOTTOM - 1;
    const files = G.STORY_FOES.map(rivalPortrait);
    expect(files).toEqual(['rival-king.webp', 'rival-star.webp', 'rival-emperor.webp', 'rival-lord.webp', 'rival-sage.webp', 'rival-yaksha.webp']);
    for (let foe = 0; foe <= last; foe++) {
      if (!G.STORY_FOES.includes(foe)) expect(rivalPortrait(foe)).toBeUndefined();
    }
  });

  it('여섯 서열의 실제 호칭으로 서로 다른 대면과 답사를 읽는다', () => {
    expect(G.STORY_FOES.map(G.foeTitle)).toEqual(Object.keys(VOICES));
    expect(new Set(Object.values(VOICES).flat()).size).toBe(12);
  });

  it('패배·재접속 뒤에 첫 대면은 반복하지 않고, 이겼을 때만 답사를 기록한다', () => {
    const s = contender();
    const foe = s.rank;
    const reward = G.fameReward(foe);
    expect(G.challenge(s)[0]).toMatchObject({ foe, firstMeeting: true });
    const first: G.GameEvent[] = [];
    G.advance(s, B.DUEL_TIME_LIMIT, (e) => first.push(e));
    const loss = first.find((e) => e.type === 'duelEnd');
    expect(loss).toMatchObject({ won: false, fame: 0 });
    expect(loss).not.toHaveProperty('firstVictory');
    const resumed = deserialize(serialize(s))!;
    expect(resumed.duelMemories).toEqual({ [foe]: 'met' });
    const ref = B.REFERENCE_LEVELS[B.STAGE_LAST];
    resumed.skills = { mentalArt: ref.swordArt, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    resumed.weapon = ref.weapon ?? 0;
    resumed.manuals = B.MANUALS.length;
    resumed.relics = B.RELICS.length;
    resumed.autoUlt = true;
    expect(G.challenge(resumed)).toEqual([{ type: 'duelStart', foe, repeat: false }]);
    const events: G.GameEvent[] = [];
    G.advance(resumed, B.DUEL_TIME_LIMIT, (e) => events.push(e));
    expect(events.find((e) => e.type === 'duelEnd')).toMatchObject({ firstVictory: true, won: true, fame: reward });
    expect(resumed.rank).toBe(foe + 1);
    expect(resumed.fame).toBe(reward);
    expect(G.rebirth(resumed)).not.toHaveLength(0);
    expect(resumed.duelMemories[foe]).toBe('won');
    Object.assign(resumed, { stage: s.stage, rank: foe, skills: { ...s.skills } });
    expect(G.challenge(resumed)[0]).not.toHaveProperty('firstMeeting');
    resumed.duel!.foeHp = 1;
    const next = G.tick(resumed).find((e) => e.type === 'duelEnd');
    expect(next).toMatchObject({ won: true });
    expect(next).not.toHaveProperty('firstVictory');
  });

  it('옛 저장은 서열과 진행 중인 비무에서만 복원하고 범위 밖 기록은 버린다', () => {
    const s = contender();
    s.rank += 2;
    G.challenge(s);
    const save = JSON.parse(serialize(s));
    delete save.state.duelMemories;
    const loaded = deserialize(JSON.stringify(save))!;
    const masters = Object.fromEntries(G.MASTER_FOES.filter(id => id < B.FOE_COUNT).map(id => [id, 'won']));
    expect(loaded.duelMemories).toEqual({ ...masters, 95: 'won', 96: 'won', 97: 'met' });
    expect(deserialize(serialize(loaded))!.duelMemories).toEqual(loaded.duelMemories);
    save.state.duel = null;
    save.state.duelMemories = { 400: 'won', 98: 'broken', 95: 'won' };
    expect(deserialize(JSON.stringify(save))!.duelMemories).toEqual({ 95: 'won' });
    expect(ending().duelMemories).toEqual(Object.fromEntries(G.ALBUM_FOES.map((id) => [id, 'won'])));
  });

  it.each([0, 600])('폐관에서 선방 1위에 이긴 기록은 한 번만 남는다 (틱 %i초)', (ticked) => {
    const s = ending();
    const foe = --s.rank;
    s.trueAt = 0;
    delete s.annals.true;
    delete s.duelMemories[foe];
    s.duel = null;
    s.autoDuel = s.autoKalpa = false;
    G.challenge(s);
    s.duel!.foeHp = 1;
    const events: G.GameEvent[] = [];
    const report = G.seclude(s, 601, (e) => events.push(e), ticked);
    expect(events.filter((e) => e.type === 'trueSummit')).toHaveLength(1);
    expect(seclusionReturnLines(report, true, events)).toContainEqual(['맞수 첫 승리', '태고 야차']);
    expect(s.duelMemories[foe]).toBe('won');
    expect(s.trueAt).toBeGreaterThan(0);
    s.autoDuel = true;
    const repeat: G.GameEvent[] = [];
    G.seclude(s, 601, (e) => repeat.push(e));
    expect(repeat.some((e) => e.type === 'trueSummit' || (e.type === 'duelEnd' && e.firstVictory))).toBe(false);
  });
});

describe('완결 뒤에 고르는 길', () => {
  it.each([0, 3, 5])('금제 %i개를 넘겼을 때 남은 수와 현재 문파를 보여 주고 보상은 건드리지 않는다', (seals) => {
    const s = ending();
    s.seals = seals;
    s.codexClaimed = 0;
    s.title = 'branch-all';
    const before = serialize(s);
    const { home, goals, rewards } = epilogue(s);
    expect(home).toBe('십방선종 · 제자 643명 · 분파 10곳');
    const seal = goals.find((goal) => goal.id === 'seals');
    if (seals === 5) expect(seal).toBeUndefined();
    else expect(seal?.detail).toContain(`${5 - seals}개 남음`);
    expect(goals.map((goal) => goal.id)).toContain('achievements');
    expect(goals.some(g => g.id === 'codex')).toBe(false);
    expect(rewards.map(g => g.id)).toEqual(['codex-reward', 'title-reward']);
    expect(rewards[0].detail).toContain('5개');
    expect(serialize(s)).toBe(before);
  });
  it('다 마치고 보상까지 받았거나 처음부터 미리 보면 할 일을 만들지 않는다', () => {
    const s = ending();
    s.seals = B.SEALS.length;
    G.syncAchievements(s);
    s.claimedAchievements = [...s.achievements];
    s.codexClaimed = B.CODEX_TIERS.length;
    expect(epilogue(s)).toMatchObject({ goals: [], rewards: [], record: '금제 5개 · 업적 26개 · 화첩 48점' });
    expect(epilogue(G.createState())).toEqual({ home: '', goals: [], rewards: [], record: '' });
  });
  it('오금제 완수 전에도 선방 제일 보상을 확인하고, 완주 후에는 수령과 무관하게 같은 그림을 연다', () => {
    const s = ending();
    const { goals, rewards, record } = epilogue(s);
    expect(goals.map(g => g.id)).toEqual(['seals', 'achievements']);
    expect(goals[1].detail).toContain('오금제 완수');
    expect(rewards[0].detail).toContain('1개');
    expect(record).toBe('');
    s.seals = B.SEALS.length;
    G.syncAchievements(s);
    const done = epilogue(s);
    expect(done.goals).toEqual([]);
    expect(done.rewards[0].detail).toContain('2개');
    expect(done.record).toBeTruthy();
    expect(G.claimAllAchievements(s)).toBe(2);
    expect(epilogue(s)).toMatchObject({ rewards: [], record: done.record });
    expect(G.claimAllAchievements(s)).toBe(0);
    s.trueAt = 0;
    expect(epilogue(s).record).toBe('');
  });
  it('미수집 그림과 이미 열린 이정표 보상을 함께 표시한다', () => {
    const s = ending();
    s.seals = B.SEALS.length;
    G.syncAchievements(s);
    s.artifacts--;
    s.codexClaimed = 3;
    const page = epilogue(s);
    expect(page.record).toBe('');
    expect(page.goals).toEqual([{ id: 'codex', label: '강호 화첩', detail: '1점 남음' }]);
    expect(page.rewards.find(r => r.id === 'codex-reward')?.detail).toContain('1개');
    expect(G.claimCodex(s)).toBe(1);
    expect(epilogue(s).goals).toEqual(page.goals);
  });
});
