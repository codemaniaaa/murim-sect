import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 등선해서 그 소단계까지 오른 상태. 법보와 호심경, 영수를 다 갖췄고 자동화는 모두 꺼 둔다 */
function immortalAt(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_LAST) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.rank = B.FOE_COUNT;
  s.summitAt = 1000;
  s.bone = 9.4e13;
  s.relics = B.RELICS.length;
  s.springs = 400;
  s.rivals = 10;
  s.disciples = [160, 150, 150, 150];
  G.ascend(s);
  while (s.stage < stage) {
    s.qi = 1e200;
    s.fame = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.artifacts = B.ARTIFACTS.length;
  s.guard = true;
  s.pills = 130;
  s.branches = 10;
  s.root = 43;
  const ref = B.IMMORTAL_REFERENCE_LEVELS[Math.min(stage - B.IMMORTAL_STAGE, B.IMMORTAL_REFERENCE_LEVELS.length - 1)];
  s.skills = { mentalArt: ref.swordArt + 32, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
  s.beast = ref.swordArt;
  s.autoUpgrade = false;
  s.autoDuel = false;
  s.autoBreak = false;
  s.autoExplore = false;
  s.autoWar = false;
  s.autoTour = false;
  s.autoBake = false;
  s.autoSect = false;
  return s;
}

describe('천겁', () => {
  it('도겁 초입에 오르면 넘을 수 있다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION - 1);
    s.lifeQi = 4e17;
    expect(G.tribulationUnlocked(s)).toBe(false);
    expect(G.canTribulate(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'tribulation' });
    expect(G.stageName(s.stage)).toBe('도겁 초입');
    expect(G.canTribulate(s)).toBe(true);
  });

  it('선골은 선계에서 쌓은 영력의 제곱근으로 셈한다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.pastQi = 0;
    s.lifeQi = B.SBONE_QI_UNIT * 100 * 100;
    expect(G.tribulationGain(s)).toBe(100);
    s.sbone = 40;
    expect(G.tribulationGain(s)).toBe(60);
    s.pastQi = B.SBONE_QI_UNIT * 100 * 100 * 3;
    expect(G.tribulationGain(s)).toBe(160);
  });

  it('선골 하나마다 영력 생산이 10% 는다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    const rate = G.steadyQiRate(s);
    s.sbone = 90;
    expect(G.sboneMult(s)).toBeCloseTo(10);
    expect(G.steadyQiRate(s)).toBeCloseTo(rate * 10);
  });

  it('번개를 다 버티지 못하면 넘지 못한다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.lifeQi = 4e17;
    expect(G.withstandsKalpa(s)).toBe(true);
    // 금신결이 200레벨의 초식에 못 미치고 호심경도 없으면 버티지 못한다
    s.skills.bodyGuard = 198;
    expect(G.withstandsKalpa(s)).toBe(true);
    s.guard = false;
    expect(G.withstandsKalpa(s)).toBe(false);
    expect(G.canTribulate(s)).toBe(false);
    expect(G.tribulate(s)).toEqual([]);
  });

  it('넘기면 선계의 몸이 처음으로 돌아가고, 얻어 둔 것은 남는다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.lifeQi = 4e17;
    s.qi = 5e15;
    s.fame = 1e12;
    s.rank = B.IMMORTAL_FOE + 80;
    const gain = G.tribulationGain(s);
    const incense = G.incenseRate(s);
    expect(G.tribulate(s)).toEqual([{ type: 'tribulation', gained: gain, sbone: gain, count: 1 }]);
    expect(G.stageName(s.stage)).toBe('연기 초입');
    expect(s.qi).toBe(0);
    expect(s.fame).toBe(0);
    expect(s.rank).toBe(B.IMMORTAL_FOE);
    expect(s.skills).toEqual({ mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 });
    expect(s.lifeQi).toBe(0);
    expect(s.pastQi).toBe(4e17);
    // 남는 것
    expect(s.sbone).toBe(gain);
    expect(s.artifacts).toBe(B.ARTIFACTS.length);
    expect(s.guard).toBe(true);
    expect(s.pills).toBe(130);
    expect(s.beast).toBeGreaterThan(100);
    expect(s.root).toBe(43);
    expect(s.branches).toBe(10);
    expect(G.incenseRate(s)).toBeCloseTo(incense);
    // 열린 기능은 닫히지 않는다
    expect(G.artifactUnlocked(s)).toBe(true);
    expect(G.furnaceUnlocked(s)).toBe(true);
    expect(G.beastUnlocked(s)).toBe(true);
    expect(G.avatarUnlocked(s)).toBe(true);
    expect(G.tribulationUnlocked(s)).toBe(true);
    // 다시 도겁에 오르기 전에는 넘지 못한다
    s.lifeQi = 4e18;
    expect(G.canTribulate(s)).toBe(false);
  });

  it('넘긴 뒤에는 대리 강화가 공법을 금방 되올리고 선방의 앞쪽 상대를 다시 꺾는다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.lifeQi = 4e17;
    G.tribulate(s);
    s.autoUpgrade = true;
    s.autoDuel = true;
    s.autoBreak = true;
    G.advance(s, 600);
    expect(s.skills.bodyGuard).toBeGreaterThan(50);
    expect(s.rank).toBeGreaterThan(B.IMMORTAL_FOE + 3);
    expect(s.stage).toBeGreaterThan(B.IMMORTAL_STAGE);
  });

  it('거듭 넘겨도 번개의 세기는 같다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    const before = G.kalpaForecast(s).total;
    s.kalpas = 5;
    expect(G.kalpaForecast(s).total).toBeCloseTo(before);
  });
});

describe('천겁 자동', () => {
  it('진선 초입에 오르면 꺼진 채로 열린다', () => {
    const s = immortalAt(B.STAGE_TRUE - 1);
    expect(G.autoKalpaUnlocked(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    expect(G.breakthrough(s)).toContainEqual({ type: 'unlock', what: 'autoKalpa' });
    expect(G.stageName(s.stage)).toBe('진선 초입');
    expect(s.autoKalpa).toBe(false);
  });

  it('켜 두면 선골 배수가 두 배가 될 때 넘긴다', () => {
    const s = immortalAt(B.STAGE_TRUE);
    s.sbone = 90;
    s.pastQi = B.SBONE_QI_UNIT * 90 * 90;
    s.lifeQi = 0;
    G.setAutoKalpa(s, true);
    // 10배에서 19배쯤으로는 넘기지 않는다
    s.lifeQi = B.SBONE_QI_UNIT * (180 * 180 - 90 * 90);
    expect(G.sboneMultAfter(s) / G.sboneMult(s)).toBeLessThan(B.AUTO_KALPA_RATIO);
    expect(G.tick(s).some((e) => e.type === 'tribulation')).toBe(false);
    s.lifeQi = B.SBONE_QI_UNIT * (200 * 200 - 90 * 90);
    expect(G.tick(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.kalpas).toBe(1);
  });

  it('꺼 두면 넘기지 않는다', () => {
    const s = immortalAt(B.STAGE_TRUE);
    s.lifeQi = 1e30;
    expect(G.tick(s).some((e) => e.type === 'tribulation')).toBe(false);
  });
});

describe('자동 천겁은 하던 비무를 기다린다', () => {
  /**
   * 선방 1위와 겨루는 중이고, 자동 천겁이 넘길 조건(선골 배수 두 배)은 다 갖췄다.
   * seconds초 뒤에 이긴다
   */
  function fightingFirst(seconds: number): G.GameState {
    const s = immortalAt(B.IMMORTAL_STAGE_END);
    s.skills = { mentalArt: 320, swordArt: 290, footwork: 290, bodyGuard: 290 };
    s.beast = 290;
    s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1;
    s.autoUlt = false;
    s.sbone = 90;
    s.pastQi = B.SBONE_QI_UNIT * 90 * 90;
    s.lifeQi = B.SBONE_QI_UNIT * (200 * 200 - 90 * 90);
    G.setAutoKalpa(s, true);
    expect(G.challenge(s)).toEqual([{ type: 'duelStart', foe: s.rank, repeat: false, firstMeeting: true }]);
    const hero = G.heroStats(s);
    s.duel!.foeHp = hero.atk * hero.spd * (seconds - B.TICK / 2);
    s.duel!.heroHp = 1e200;
    return s;
  }

  it('비무 밖에서는 선골 배수가 두 배가 되는 틱에 넘긴다', () => {
    const s = fightingFirst(0.5);
    s.duel = null;
    expect(G.tick(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.kalpas).toBe(1);
    expect(s.rank).toBe(B.IMMORTAL_FOE);
  });

  it('선방 1위와 겨루는 중에는 넘기지 않고, 승패가 난 다음 틱에 넘긴다', () => {
    // 전에는 조건이 맞은 다음 틱에 연기 초입으로 돌아가 선계의 문이 열리지 않았다
    const s = fightingFirst(0.5);
    const foe = s.rank;
    const first = G.tick(s);
    expect(first.some((e) => e.type === 'tribulation')).toBe(false);
    expect(s.duel).toMatchObject({ foe });
    expect(s.stage).toBe(B.IMMORTAL_STAGE_END);

    const seen: G.GameEvent[] = [...first];
    for (let i = 0; i < 20 && s.duel; i++) seen.push(...G.tick(s));
    expect(seen.filter((e) => e.type === 'duelEnd')).toEqual([expect.objectContaining({ foe, won: true, repeat: false })]);
    expect(seen.filter((e) => e.type === 'trueSummit')).toHaveLength(1);
    expect(seen.some((e) => e.type === 'tribulation')).toBe(false);
    expect(s.rank).toBe(B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT);
    expect(G.trueSummitReached(s)).toBe(true);
    const opened = s.trueAt;

    // 비무가 끝났으니 켜 둔 자동 천겁이 바로 넘긴다. 열린 문은 천겁을 넘겨도 그대로다
    expect(G.tick(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.kalpas).toBe(1);
    expect(s.stage).toBe(B.IMMORTAL_STAGE);
    expect(s.trueAt).toBe(opened);
    const later: G.GameEvent[] = [];
    G.advance(s, 5, (e) => later.push(e));
    expect(later.some((e) => e.type === 'trueSummit')).toBe(false);
  });

  it('손으로 넘기는 천겁은 하던 비무를 기다리지 않는다', () => {
    const s = fightingFirst(0.5);
    expect(G.tribulate(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.duel).toBeNull();
    expect(G.trueSummitReached(s)).toBe(false);
  });

  it('깊은 폐관의 구간이 끝날 때 비무가 남았으면 다음 구간에서 승패를 보고 넘긴다', () => {
    // 구간 하나는 10초다. 14초 걸리는 비무는 첫 구간이 끝날 때 아직 남아 있다
    const s = fightingFirst(14);
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, 60, (e) => seen.push(e), 0);
    const opened = seen.findIndex((e) => e.type === 'trueSummit');
    const crossed = seen.findIndex((e) => e.type === 'tribulation');
    expect(seen.filter((e) => e.type === 'trueSummit')).toHaveLength(1);
    expect(opened).toBeGreaterThanOrEqual(0);
    expect(crossed).toBeGreaterThan(opened);
    expect(G.trueSummitReached(s)).toBe(true);
    // 기다리던 천겁은 끝내 넘긴다
    expect(report.kalpas).toBeGreaterThanOrEqual(1);
  });

  it('폐관이 끝날 때까지 승패가 나지 않은 비무는 돌아와서 마저 겨루고 넘긴다', () => {
    const s = fightingFirst(14);
    const foe = s.rank;
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, 10, (e) => seen.push(e), 0);
    expect(report.kalpas).toBe(0);
    expect(seen.some((e) => e.type === 'tribulation')).toBe(false);
    expect(s.duel).toMatchObject({ foe });
    expect(s.stage).toBe(B.IMMORTAL_STAGE_END);

    G.advance(s, 6, (e) => seen.push(e));
    expect(seen.filter((e) => e.type === 'trueSummit')).toHaveLength(1);
    expect(seen.findIndex((e) => e.type === 'tribulation')).toBeGreaterThan(seen.findIndex((e) => e.type === 'trueSummit'));
    expect(G.trueSummitReached(s)).toBe(true);
    expect(s.kalpas).toBe(1);
  });
});

describe('선계의 문', () => {
  it('선방은 백여덟 명이고 마지막이 1위다', () => {
    expect(B.IMMORTAL_FOE_COUNT).toBe(B.IMMORTAL_RANK_BOTTOM);
    expect(G.foeRank(B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1)).toBe(1);
    expect(G.foeStage(B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1)).toBe(B.IMMORTAL_STAGE_END);
    expect(G.stageName(B.IMMORTAL_STAGE_END)).toBe('진선 대성');
    expect(G.breakRequirement(B.IMMORTAL_STAGE_END)).toBeNull();
    expect(B.IMMORTAL_BREAK_QI_STEPS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE - 1);
    expect(B.IMMORTAL_REFERENCE_LEVELS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE + 1);
  });

  it('선방 1위를 꺾으면 열린다', () => {
    const s = immortalAt(B.IMMORTAL_STAGE_END);
    s.skills = { mentalArt: 320, swordArt: 290, footwork: 290, bodyGuard: 290 };
    s.beast = 290;
    s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1;
    s.autoDuel = true;
    expect(G.trueSummitReached(s)).toBe(false);
    const seen: G.GameEvent[] = [];
    G.advance(s, 30, (e) => seen.push(e));
    expect(seen.some((e) => e.type === 'trueSummit')).toBe(true);
    expect(G.trueSummitReached(s)).toBe(true);
    expect(G.allFoesBeaten(s)).toBe(true);
    // 한 번만 알린다
    const again: G.GameEvent[] = [];
    G.advance(s, 30, (e) => again.push(e));
    expect(again.some((e) => e.type === 'trueSummit')).toBe(false);
  });

  it('하계의 천하제일은 선계의 문이 아니다', () => {
    const s = G.createState();
    s.rank = B.FOE_COUNT;
    s.summitAt = 1;
    expect(G.trueSummitReached(s)).toBe(false);
  });
});

describe('5부의 저장과 폐관', () => {
  it('선골과 천겁의 횟수가 저장을 오간다', () => {
    const s = immortalAt(B.STAGE_TRUE);
    s.sbone = 1590;
    s.kalpas = 5;
    s.autoKalpa = true;
    s.trueAt = 12345;
    const back = deserialize(serialize(s))!;
    expect(back.sbone).toBe(1590);
    expect(back.kalpas).toBe(5);
    expect(back.autoKalpa).toBe(true);
    expect(back.trueAt).toBe(12345);
    expect(G.steadyQiRate(back)).toBeCloseTo(G.steadyQiRate(s));
  });

  it('4부에서 도겁 초입에 닿아 있던 저장은 천겁이 열린 채로 이어진다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.lifeQi = 4e17;
    const raw = JSON.parse(serialize(s));
    delete raw.state.sbone;
    delete raw.state.kalpas;
    delete raw.state.autoKalpa;
    delete raw.state.trueAt;
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.sbone).toBe(0);
    expect(G.canTribulate(back)).toBe(true);
    expect(G.breakRequirement(back.stage)).not.toBeNull();
    expect(Number.isFinite(G.steadyQiRate(back))).toBe(true);
  });

  it('자리를 비운 동안 천겁을 넘겨도 쌓인 영력이 음수로 적히지 않는다', () => {
    const s = immortalAt(B.STAGE_TRUE);
    s.sbone = 90;
    s.pastQi = B.SBONE_QI_UNIT * 90 * 90;
    s.lifeQi = B.SBONE_QI_UNIT * (300 * 300 - 90 * 90);
    G.setAutoKalpa(s, true);
    const report = G.seclude(s, 3600);
    expect(report.kalpas).toBe(1);
    expect(report.qi).toBeGreaterThan(0);
  });
});
