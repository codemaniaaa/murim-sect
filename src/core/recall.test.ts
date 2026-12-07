import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';
import { SAVE_V3_IMMORTAL } from './save-fixture';

/** 등선으로 닫히는 하계의 수집 셋 */
const SEALED = ['weapon-master', 'manual-all', 'tour-ten'];

/** 천하제일이 되어 등선의 문 앞에 선 상태. 하계의 수집을 얼마나 했는지는 받아서 정한다 */
function atGate(weapon: number, manuals: number, tourBest: number): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_LAST) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  for (const key of ['autoUpgrade', 'autoDuel', 'autoBreak', 'autoExplore', 'autoWar', 'autoMeridian', 'autoTour', 'autoUlt'] as const) s[key] = false;
  s.skills = { mentalArt: 500, swordArt: 480, footwork: 480, bodyGuard: 480 };
  s.rank = B.FOE_COUNT;
  s.summitAt = 1000;
  s.bone = 9.4e13;
  s.relics = B.RELICS.length;
  s.rivals = B.RIVALS.length;
  s.disciples = [160, 150, 150, 150];
  s.weapon = weapon;
  s.manuals = manuals;
  s.tourBest = tourBest;
  s.silver = 1e30;
  return s;
}

/** 등선해서 선계의 수집(법보, 호신 법보, 영수, 경지)을 다 채운 상태. 선방 1위와는 아직 겨루지 않았다 */
function immortal(weapon: number, manuals: number, tourBest: number): G.GameState {
  const s = atGate(weapon, manuals, tourBest);
  G.ascend(s);
  while (s.stage < B.IMMORTAL_STAGE_END) {
    s.qi = 1e200;
    s.fame = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.artifacts = B.ARTIFACTS.length;
  s.guard = true;
  s.pills = 130;
  s.branches = B.BRANCHES.length;
  s.skills = { mentalArt: 320, swordArt: 290, footwork: 290, bodyGuard: 290 };
  s.beast = 290;
  G.tick(s);
  return s;
}

/** 선방 1위를 실제로 꺾어 선계의 문을 연다. 그사이의 사건을 돌려준다 */
function openDoor(s: G.GameState): G.GameEvent[] {
  s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1;
  s.autoDuel = true;
  const seen: G.GameEvent[] = [];
  G.advance(s, 30, (e) => seen.push(e));
  s.autoDuel = false;
  expect(G.trueSummitReached(s)).toBe(true);
  return seen;
}

/** 받을 수 있는 업적과 화첩의 보상을 다 받는다 */
function claimEverything(s: G.GameState): { achievements: number; codex: number } {
  return { achievements: G.claimAllAchievements(s), codex: G.claimCodex(s) };
}

function gotSealed(s: G.GameState): string[] {
  return SEALED.filter((id) => s.achievements.includes(id));
}

describe('등선하면 닫히는 하계의 수집', () => {
  it('못다 한 것을 얼마나 이뤘는지와 함께 알려 준다', () => {
    const s = atGate(2, 6, 7);
    expect(G.mortalLeftovers(s)).toEqual([
      { kind: 'weapon', have: 3, need: B.WEAPONS.length },
      { kind: 'manuals', have: 6, need: B.MANUALS.length },
      { kind: 'tour', have: 7, need: B.TOUR_FEAT_WINS },
    ]);
    expect(G.mortalLeftovers(atGate(B.WEAPONS.length - 1, B.MANUALS.length, B.TOUR_FEAT_WINS))).toEqual([]);
    // 하나만 남았으면 그것만 적는다
    expect(G.mortalLeftovers(atGate(B.WEAPONS.length - 1, B.MANUALS.length, 9)).map((item) => item.kind)).toEqual(['tour']);
  });

  it('등선할 때 저절로 마무리되는 것은 못다 한 것으로 세지 않는다', () => {
    // 마지막 비급을 해독하는 중이다. 값을 치렀으므로 등선해도 끝까지 간다
    const reading = atGate(B.WEAPONS.length - 1, B.MANUALS.length - 1, 99);
    expect(G.mortalLeftovers(reading).map((item) => item.kind)).toEqual(['manuals']);
    G.startStudy(reading);
    expect(reading.studying).toBe(true);
    expect(G.mortalLeftovers(reading)).toEqual([]);

    // 대회에서 열 판을 이긴 채로 등선하면 그때까지 이긴 판이 기록으로 남는다
    const touring = atGate(B.WEAPONS.length - 1, B.MANUALS.length, 3);
    G.enterTour(touring);
    touring.tourWins = B.TOUR_FEAT_WINS;
    expect(G.mortalLeftovers(touring)).toEqual([]);
    G.ascend(touring);
    expect(touring.tourBest).toBe(B.TOUR_FEAT_WINS);
    expect(G.mortalLeftovers(touring)).toEqual([]);
  });
});

describe('선계의 문을 열면 거두는 하계의 수집', () => {
  it('못다 한 채 등선하면 선계의 문을 열기 전에는 얻지 못하고, 연 뒤에 한 번 얻는다', () => {
    const s = immortal(2, 6, 7);
    claimEverything(s);
    // 병기 한 등급만 빠진 화첩은 47점에서 멈춘다
    expect(gotSealed(s)).toEqual([]);
    expect(G.codexCount(s)).toBe(G.CODEX_ENTRIES.length - 1);
    expect(s.codexClaimed).toBe(B.CODEX_TIERS.length - 1);
    const before = { achievements: s.claimedAchievements.length, rate: G.qiRate(s) };
    // 등선한 뒤에는 하계에서 채울 길이 없다
    expect(G.canForge(s)).toBe(false);
    expect(G.canStudy(s)).toBe(false);
    expect(G.canEnterTour(s)).toBe(false);
    expect(G.mortalLeftovers(s).map((item) => item.kind)).toEqual(['weapon', 'manuals', 'tour']);

    const seen = openDoor(s);
    // 문을 연 틱에 세 업적이 한 번씩 열린다
    for (const id of SEALED) expect(seen.filter((e) => e.type === 'achievement' && e.id === id)).toHaveLength(1);
    expect(gotSealed(s)).toEqual(SEALED);
    expect(G.codexCount(s)).toBe(G.CODEX_ENTRIES.length);
    expect(G.codexReachableTier(s)).toBe(B.CODEX_TIERS.length);
    // 받기 전에는 생산이 그대로다. 손으로 받아야 붙는다
    expect(s.claimedAchievements.length).toBe(before.achievements);
    expect(s.codexClaimed).toBe(B.CODEX_TIERS.length - 1);

    // 세 업적과 선방 제일, 화첩의 마지막 단계를 받는다
    expect(claimEverything(s)).toEqual({ achievements: SEALED.length + 1, codex: 1 });
    expect(s.claimedAchievements.length).toBe(before.achievements + SEALED.length + 1);
    expect(G.achievementMult(s)).toBeCloseTo(1 + (before.achievements + SEALED.length + 1) * B.ACHIEVEMENT_BONUS, 9);
    expect(G.codexMult(s)).toBeCloseTo(1 + B.CODEX_TIERS.length * B.CODEX_TIER_BONUS, 9);
    expect(G.qiRate(s)).toBeGreaterThan(before.rate);

    // 실제로 이룬 것은 그대로다. 병기를 얻거나 권수와 기록이 늘지 않는다
    expect([s.weapon, s.manuals, s.tourBest]).toEqual([2, 6, 7]);
    expect(G.tourMult(s)).toBeCloseTo(B.TOUR_RECORD_MULT ** 7, 9);
    expect(G.nextWeapon(s)).toEqual(B.WEAPONS[3]);
  });

  it('거둔 보상은 그만큼만 생산을 올린다', () => {
    // 문만 열린 것으로 두고 받기 전과 뒤의 생산을 견준다. 다른 것은 바뀌지 않는다
    const s = immortal(2, 6, 7);
    claimEverything(s);
    s.trueAt = s.time;
    G.syncAchievements(s);
    const before = { rate: G.qiRate(s), achievement: G.achievementMult(s), codex: G.codexMult(s) };
    expect(claimEverything(s)).toEqual({ achievements: SEALED.length + 1, codex: 1 });
    const grown = (G.achievementMult(s) / before.achievement) * (G.codexMult(s) / before.codex);
    expect(G.achievementMult(s) - before.achievement).toBeCloseTo((SEALED.length + 1) * B.ACHIEVEMENT_BONUS, 9);
    expect(G.codexMult(s) - before.codex).toBeCloseTo(B.CODEX_TIER_BONUS, 9);
    expect(G.qiRate(s) / before.rate).toBeCloseTo(grown, 9);
  });

  it('마지막 비급을 해독하다 등선하면 문을 열기 전에 실제로 완독해서 얻는다', () => {
    const mortal = atGate(B.WEAPONS.length - 1, B.MANUALS.length - 1, 99);
    G.startStudy(mortal);
    G.ascend(mortal);
    G.tick(mortal);
    expect(mortal.achievements).not.toContain('manual-all');
    G.advance(mortal, B.MANUALS[B.MANUALS.length - 1].seconds + 1);
    expect(mortal.manuals).toBe(B.MANUALS.length);
    expect(mortal.achievements).toContain('manual-all');
    expect(G.trueSummitReached(mortal)).toBe(false);
    expect(G.mortalRecalled(mortal)).toBe(false);
  });

  it('이미 등선한 3판의 저장도 문을 연 뒤에 얻는다', () => {
    // 병기 한 등급과 비급 두 권, 대회의 기록이 모자란 채로 등선한 저장이다
    const raw = JSON.parse(SAVE_V3_IMMORTAL) as { version: number; state: Record<string, unknown> };
    expect(raw.version).toBe(3);
    Object.assign(raw.state, { weapon: 2, manuals: 6, tourBest: 7 });
    const s = deserialize(JSON.stringify(raw))!;
    expect(s).not.toBeNull();
    G.tick(s);
    expect(gotSealed(s)).toEqual([]);
    expect(G.mortalLeftovers(s).map((item) => item.kind)).toEqual(['weapon', 'manuals', 'tour']);
    claimEverything(s);
    const before = s.claimedAchievements.length;

    // 문이 열린 뒤에 다시 들어온 것처럼 저장을 거친다
    s.trueAt = s.time;
    const back = deserialize(serialize(s))!;
    G.tick(back);
    expect(gotSealed(back)).toEqual(SEALED);
    expect(G.claimAllAchievements(back)).toBe(back.achievements.length - before);
    expect(back.claimedAchievements).toEqual(expect.arrayContaining(SEALED));
    expect([back.weapon, back.manuals, back.tourBest]).toEqual([2, 6, 7]);
  });

  it('하계에서 다 이루고 다 받은 진행에는 더 붙는 것이 없다', () => {
    const s = immortal(B.WEAPONS.length - 1, B.MANUALS.length, B.TOUR_FEAT_WINS);
    expect(gotSealed(s)).toEqual(SEALED);
    claimEverything(s);
    expect(s.codexClaimed).toBe(B.CODEX_TIERS.length);
    const before = { achievements: [...s.achievements], claimed: s.claimedAchievements.length, codex: G.codexMult(s) };

    const seen = openDoor(s);
    // 새로 열리는 것은 선방 제일 하나뿐이다
    expect(seen.filter((e) => e.type === 'achievement')).toEqual([{ type: 'achievement', id: 'true-summit' }]);
    expect(s.achievements).toEqual([...before.achievements, 'true-summit']);
    expect(claimEverything(s)).toEqual({ achievements: 1, codex: 0 });
    expect(s.claimedAchievements.length).toBe(before.claimed + 1);
    expect(G.codexMult(s)).toBe(before.codex);
  });

  it('다시 들어오거나 다시 받아도 같은 보상이 두 번 붙지 않는다', () => {
    const s = immortal(2, 6, 7);
    openDoor(s);
    claimEverything(s);
    const settled = { achievements: [...s.achievements], claimed: [...s.claimedAchievements], codex: s.codexClaimed, rate: G.qiRate(s) };

    // 다시 받기
    expect(claimEverything(s)).toEqual({ achievements: 0, codex: 0 });
    for (const id of SEALED) expect(G.claimAchievement(s, id)).toBe(false);
    G.advance(s, 5);
    expect(claimEverything(s)).toEqual({ achievements: 0, codex: 0 });

    // 다시 들어오기. 천겁을 넘겨도 문은 열린 채다
    const back = deserialize(serialize(s))!;
    G.advance(back, 5);
    expect(claimEverything(back)).toEqual({ achievements: 0, codex: 0 });
    expect(back.achievements).toEqual(settled.achievements);
    expect(new Set(back.achievements).size).toBe(back.achievements.length);
    expect(back.claimedAchievements).toEqual(settled.claimed);
    expect(new Set(back.claimedAchievements).size).toBe(back.claimedAchievements.length);
    expect(back.codexClaimed).toBe(settled.codex);
    expect(G.achievementMult(back)).toBeCloseTo(1 + settled.claimed.length * B.ACHIEVEMENT_BONUS, 9);
    expect(G.codexMult(back)).toBeCloseTo(1 + B.CODEX_TIERS.length * B.CODEX_TIER_BONUS, 9);
    // 그사이에 다른 것이 자라지 않게 자동화를 꺼 두었다. 배수가 같으니 생산도 같다
    expect(G.qiRate(back)).toBeCloseTo(settled.rate, 6);
  });

  it('하계에서는 조건이 그대로다', () => {
    // 선계의 문은 등선한 뒤에만 열린다. 등선하기 전의 조건은 바뀌지 않는다
    const s = atGate(2, 6, 7);
    G.tick(s);
    expect(G.mortalRecalled(s)).toBe(false);
    expect(gotSealed(s)).toEqual([]);
    s.weapon = B.WEAPONS.length - 1;
    G.tick(s);
    expect(gotSealed(s)).toEqual(['weapon-master']);
  });
});
