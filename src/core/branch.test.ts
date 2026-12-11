import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 등선해서 그 소단계까지 오른 상태. 자동화는 모두 꺼 둔다 */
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
  s.springs = 40;
  s.rivals = 10;
  s.tourBest = 99;
  s.disciples = [160, 150, 150, 150];
  s.halls = { trainingGround: 26, escortAgency: 22, seclusionRoom: 5 };
  G.ascend(s);
  while (s.stage < stage) {
    s.qi = 1e200;
    s.fame = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.silver = 0;
  s.incense = 0;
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

describe('하계 분파', () => {
  it('합체 초입에 오르면 열린다', () => {
    const s = immortalAt(B.STAGE_BRANCH - 1);
    expect(G.branchUnlocked(s)).toBe(false);
    expect(G.canBuild(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'branch' });
    expect(G.stageName(s.stage)).toBe('합체 초입');
    expect(G.canBuild(s)).toBe(true);
  });

  it('문파 전력이 공사를 깎아서 세운다. 전력이 클수록 빨리 선다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    expect(G.startBranch(s)).toEqual([{ type: 'branchStart', branch: 0 }]);
    // 세우는 동안에는 다음 것을 시작하지 못한다
    expect(G.startBranch(s)).toEqual([]);
    const left = G.branchSecondsLeft(s);
    expect(left).toBeCloseTo(B.BRANCHES[0].work / G.sectPower(s));
    s.disciples[3] *= 2;
    expect(G.branchSecondsLeft(s)).toBeLessThan(left);
  });

  it('다 깎으면 분파가 서고 향화가 는다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    const before = G.incenseRate(s);
    G.startBranch(s);
    const seen: G.GameEvent[] = [];
    G.advance(s, Math.ceil(G.branchSecondsLeft(s)) + 1, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'branch', branch: 0 });
    expect(s.branches).toBe(1);
    expect(s.building).toBe(false);
    expect(G.incenseRate(s)).toBeCloseTo(before * (1 + B.BRANCH_INCENSE_BONUS));
  });

  it('분신이 문파를 맡고 있으면 이어서 세운다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    G.setAutoSect(s, true);
    expect(G.tick(s)).toContainEqual({ type: 'branchStart', branch: 0 });
    G.advance(s, Math.ceil(G.branchSecondsLeft(s)) + 2);
    expect(s.branches).toBe(1);
    expect(s.building).toBe(true);
  });

  it('분신을 꺼 두면 이어서 세우지 않는다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    G.startBranch(s);
    G.advance(s, Math.ceil(G.branchSecondsLeft(s)) + 2);
    expect(s.branches).toBe(1);
    expect(s.building).toBe(false);
  });

  it('열 곳을 다 세우면 향화가 여섯 배다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    s.branches = B.BRANCHES.length;
    expect(G.branchMult(s)).toBeCloseTo(6);
    expect(G.nextBranch(s)).toBeNull();
    expect(G.canBuild(s)).toBe(false);
    expect(G.branchSecondsLeft(s)).toBe(0);
  });

  it('자리를 비운 동안에도 세운다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    G.setAutoSect(s, true);
    const hours = (B.BRANCHES[0].work + B.BRANCHES[1].work) / G.sectPower(s) / 3600;
    const report = G.seclude(s, (hours + 0.5) * 3600);
    expect(report.branches).toBeGreaterThanOrEqual(2);
    expect(s.branches).toBe(report.branches);
  });

  it('공사량은 뒤로 갈수록 크다', () => {
    for (let i = 1; i < B.BRANCHES.length; i++) expect(B.BRANCHES[i].work).toBeGreaterThan(B.BRANCHES[i - 1].work);
    expect(B.BRANCHES.length).toBe(10);
  });
});

describe('호신 법보', () => {
  it('대승 초입에 오르면 벼릴 수 있다', () => {
    const s = immortalAt(B.STAGE_KALPA - 1);
    s.incense = 1e12;
    expect(G.kalpaUnlocked(s)).toBe(false);
    expect(G.canForgeGuard(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'kalpa' });
    expect(G.stageName(s.stage)).toBe('대승 초입');
    expect(G.canForgeGuard(s)).toBe(true);
  });

  it('향화를 바쳐 한 번 벼린다. 체력이 두 배가 된다', () => {
    const s = immortalAt(B.STAGE_KALPA);
    const before = G.heroStats(s);
    s.incense = B.GUARD.cost - 1;
    expect(G.forgeGuard(s)).toEqual([]);
    s.incense = B.GUARD.cost + 7;
    expect(G.forgeGuard(s)).toEqual([{ type: 'guard' }]);
    expect(s.incense).toBe(7);
    expect(G.heroStats(s).hp).toBeCloseTo(before.hp * B.GUARD.mult);
    expect(G.heroStats(s).atk).toBeCloseTo(before.atk);
    s.incense = 1e12;
    expect(G.canForgeGuard(s)).toBe(false);
  });

  it('대승 대성의 상대는 호신 법보를 벼린 것으로 셈한다', () => {
    expect(B.IMMORTAL_REFERENCE_LEVELS[19].guard ?? false).toBe(false);
    expect(B.IMMORTAL_REFERENCE_LEVELS[20].guard).toBe(true);
  });
});

describe('천겁의 전망', () => {
  it('번개는 아홉 줄기이고 뒤로 갈수록 세다', () => {
    const bolts = G.kalpaBolts();
    expect(bolts.length).toBe(9);
    for (let j = 1; j < bolts.length; j++) expect(bolts[j] / bolts[j - 1]).toBeCloseTo(B.KALPA_BOLT_GROWTH);
    const total = bolts.reduce((a, b) => a + b, 0);
    // 대승 대성의 기준 레벨로 도겁 초입에 섰을 때의 체력이 바탕이다
    const s = immortalAt(B.STAGE_TRIBULATION);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[20];
    s.skills = { mentalArt: 230, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    s.guard = true;
    expect(total).toBeCloseTo(G.heroStats(s).hp * B.KALPA_HP_RATIO);
  });

  it('도겁 초입의 기준 성장은 호신 법보가 있으면 넘고 없으면 넘지 못한다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[20];
    s.skills = { mentalArt: 230, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    s.guard = true;
    expect(G.kalpaForecast(s).withstood).toBe(9);
    s.guard = false;
    const bare = G.kalpaForecast(s);
    expect(bare.withstood).toBeLessThan(9);
    expect(bare.withstood).toBeGreaterThan(3);
  });

  it('대승 초입에서는 몇 줄기 버티지 못한다', () => {
    const s = immortalAt(B.STAGE_KALPA);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[18];
    s.skills = { mentalArt: 212, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    const now = G.kalpaForecast(s);
    expect(now.withstood).toBeLessThan(4);
    expect(now.hp).toBeLessThan(now.total);
  });
});

describe('4부의 저장', () => {
  it('분파와 호신 법보가 저장을 오간다', () => {
    const s = immortalAt(B.STAGE_KALPA);
    s.branches = 6;
    s.guard = true;
    G.startBranch(s);
    G.advance(s, 60);
    const back = deserialize(serialize(s))!;
    expect(back.branches).toBe(6);
    expect(back.building).toBe(true);
    expect(back.buildProgress).toBeCloseTo(s.buildProgress);
    expect(back.guard).toBe(true);
    expect(G.incenseRate(back)).toBeCloseTo(G.incenseRate(s));
  });

  it('3부에서 합체 초입에 닿아 있던 저장은 분파가 열린 채로 이어진다', () => {
    const s = immortalAt(B.STAGE_BRANCH);
    const raw = JSON.parse(serialize(s));
    delete raw.state.branches;
    delete raw.state.building;
    delete raw.state.buildProgress;
    delete raw.state.guard;
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.branches).toBe(0);
    expect(back.guard).toBe(false);
    expect(G.canBuild(back)).toBe(true);
    expect(Number.isFinite(G.incenseRate(back))).toBe(true);
    expect(G.breakRequirement(back.stage)).not.toBeNull();
  });

  it('합체의 첫 상대는 선방 48위, 대승의 마지막 상대는 25위다', () => {
    expect(G.foeName(B.IMMORTAL_FOE + 60)).toBe('선방 48위 백만 년 요호');
    expect(G.foeRank(B.IMMORTAL_FOE + 83)).toBe(25);
    expect(G.foeStage(B.IMMORTAL_FOE + 83)).toBe(B.STAGE_KALPA + 2);
  });
});

describe('인뢰 세례', () => {
  it('대승 숙련에 오르면 열린다', () => {
    const s = immortalAt(B.STAGE_LIGHTNING_TEMPER - 1);
    expect(G.lightningTemperUnlocked(s)).toBe(false);
    expect(G.canLightningTemper(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'lightningTemper' });
    expect(G.stageName(s.stage)).toBe('대승 숙련');
    expect(G.lightningTemperUnlocked(s)).toBe(true);
  });

  it('요구 줄기를 버틸 체력과 영력이 모두 차야 받을 수 있다', () => {
    const s = immortalAt(B.STAGE_LIGHTNING_TEMPER);
    // 1레벨 금신결로는 1줄기도 버티지 못한다
    s.qi = B.LIGHTNING_TEMPERS[0].cost * 10;
    expect(G.kalpaForecast(s).withstood).toBeLessThan(B.LIGHTNING_TEMPERS[0].bolts);
    expect(G.canLightningTemper(s)).toBe(false);
    expect(G.temperLightning(s)).toEqual([]);

    // 대승 숙련 기준 체력(208레벨)이면 1~2단계를, 호심경을 벼리면 3단계까지 버틴다
    s.skills.bodyGuard = 208;
    expect(G.kalpaForecast(s).withstood).toBeGreaterThanOrEqual(B.LIGHTNING_TEMPERS[0].bolts);
    s.qi = B.LIGHTNING_TEMPERS[0].cost * 0.99;
    expect(G.canLightningTemper(s)).toBe(false);
    s.qi = B.LIGHTNING_TEMPERS[0].cost;
    expect(G.canLightningTemper(s)).toBe(true);
    expect(G.temperLightning(s)).toEqual([{ type: 'lightningTemper', index: 0 }]);
    expect(s.lightningTempers).toBe(1);
    expect(s.qi).toBe(0);
    expect(G.lightningTemperMult(s)).toBeCloseTo(B.LIGHTNING_TEMPER_MULT);
  });

  it('다섯 단계를 차례로 마치면 영력 생산이 누적 배수만큼 오르고, 천겁을 넘겨도 남는다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.skills = { mentalArt: 250, swordArt: 215, footwork: 215, bodyGuard: 215 };
    s.guard = true;
    const baseRate = G.steadyQiRate(s);
    for (let i = 0; i < B.LIGHTNING_TEMPERS.length; i++) {
      const step = B.LIGHTNING_TEMPERS[i];
      s.qi = step.cost;
      expect(G.temperLightning(s)).toEqual([{ type: 'lightningTemper', index: i }]);
      expect(G.lightningTemperMult(s)).toBeCloseTo(B.LIGHTNING_TEMPER_MULT ** (i + 1));
    }
    expect(G.nextLightningTemper(s)).toBeNull();
    expect(G.canLightningTemper(s)).toBe(false);
    expect(G.steadyQiRate(s)).toBeCloseTo(baseRate * B.LIGHTNING_TEMPER_MULT ** B.LIGHTNING_TEMPERS.length);
    expect(G.qiBreakdown(s).factors.find((f) => f.label === '인뢰 세례')?.mult).toBeCloseTo(G.lightningTemperMult(s));

    // 천겁을 넘겨도 남는다
    s.lifeQi = B.SBONE_QI_UNIT * 100;
    expect(G.tribulate(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.lightningTempers).toBe(B.LIGHTNING_TEMPERS.length);
    expect(G.lightningTemperMult(s)).toBeCloseTo(B.LIGHTNING_TEMPER_MULT ** B.LIGHTNING_TEMPERS.length);
  });

  it('저장을 오가고 이전 저장에서는 0으로 읽히며 범위를 넘지 않는다', () => {
    const s = immortalAt(B.STAGE_LIGHTNING_TEMPER);
    s.lightningTempers = 3;
    const back = deserialize(serialize(s))!;
    expect(back.lightningTempers).toBe(3);

    const raw = JSON.parse(serialize(s));
    delete raw.state.lightningTempers;
    expect(deserialize(JSON.stringify(raw))!.lightningTempers).toBe(0);

    raw.state.lightningTempers = 99;
    expect(deserialize(JSON.stringify(raw))!.lightningTempers).toBe(B.LIGHTNING_TEMPERS.length);
  });
});
