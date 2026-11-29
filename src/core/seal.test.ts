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

/** 선계의 문을 연 상태. 진선 대성에서 선방 1위까지 꺾었다 */
function atGate(): G.GameState {
  const s = immortalAt(B.IMMORTAL_STAGE_END);
  s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT;
  s.sbone = 6390;
  s.kalpas = 7;
  s.trueAt = 880_000;
  s.time = 890_000;
  return s;
}

/** 금제를 건 채로 도겁 초입까지 돌파만 해서 오른다 */
function climbToGoal(s: G.GameState): G.GameEvent[] {
  const events: G.GameEvent[] = [];
  while (s.stage < B.STAGE_TRIBULATION) {
    s.qi = 1e200;
    s.fame = 1e200;
    events.push(...G.breakthrough(s));
  }
  return events;
}

describe('금제 수련', () => {
  it('진선 숙련에 오르면 열린다', () => {
    const s = immortalAt(B.STAGE_SEAL - 1);
    expect(G.sealUnlocked(s)).toBe(false);
    expect(G.canStartSeal(s)).toBe(false);
    expect(G.startSeal(s)).toEqual([]);
    s.qi = 1e200;
    s.fame = 1e200;
    expect(G.breakthrough(s)).toContainEqual({ type: 'unlock', what: 'seal' });
    expect(G.stageName(s.stage)).toBe('진선 숙련');
    expect(G.sealUnlocked(s)).toBe(true);
    expect(G.canStartSeal(s)).toBe(true);
    expect(G.nextSeal(s)?.name).toBe('봉수');
  });

  it('걸면 천겁을 넘긴 것처럼 연기 초입으로 돌아간다', () => {
    const s = atGate();
    const events = G.startSeal(s);
    expect(events.map((e) => e.type)).toEqual(['tribulation', 'sealStart']);
    expect(s.sealing).toBe(true);
    expect(s.stage).toBe(B.IMMORTAL_STAGE);
    expect(s.kalpas).toBe(8);
    expect(s.skills.mentalArt).toBe(1);
    // 걸려 있는 동안에는 다시 걸지 못한다
    expect(G.canStartSeal(s)).toBe(false);
  });

  it('얻을 선골이 없어도 걸 수 있다', () => {
    const s = atGate();
    s.pastQi = 0;
    s.lifeQi = 0;
    expect(G.tribulationGain(s)).toBe(0);
    expect(G.canTribulate(s)).toBe(false);
    expect(G.canStartSeal(s)).toBe(true);
  });

  it('도겁 아래에서는 걸지 못한다', () => {
    const s = atGate();
    s.stage = B.STAGE_TRIBULATION - 1;
    expect(G.canStartSeal(s)).toBe(false);
  });

  it('봉한 것은 걸려 있는 동안 듣지 않는다', () => {
    const kinds: B.SealKind[] = ['beast', 'artifact', 'pill', 'root', 'sbone'];
    for (let i = 0; i < B.SEALS.length; i++) {
      const s = atGate();
      s.seals = i;
      s.stage = B.STAGE_TRIBULATION - 1;
      const rate = G.steadyQiRate(s);
      const atk = G.heroStats(s).atk;
      s.sealing = true;
      const kind = B.SEALS[i].kind;
      expect(kind).toBe(kinds[i]);
      expect(G.sealed(s, kind)).toBe(true);
      if (kind === 'root') expect(G.steadyQiRate(s)).toBeCloseTo(rate / (1 + B.ROOT_MULT_PER * s.root), -6);
      if (kind === 'pill') expect(G.steadyQiRate(s)).toBeCloseTo(rate / (1 + B.PILL_BONUS * s.pills), -6);
      if (kind === 'sbone') expect(G.steadyQiRate(s) * (1 + B.SBONE_BONUS * s.sbone)).toBeCloseTo(rate, -8);
      if (kind === 'beast') {
        expect(G.beastAtk(s)).toBe(0);
        expect(G.heroStats(s).atk).toBeLessThan(atk);
      }
      if (kind === 'artifact') {
        expect(G.heroStats(s).atk).toBeCloseTo(atk / 8, -6);
        expect(G.steadyQiRate(s)).toBeCloseTo(rate / 4, -6);
        // 호심경은 남는다
        expect(G.guardMult(s)).toBe(B.GUARD.mult);
      }
    }
  });

  it('도겁 초입에 다시 오르면 풀리고 영력 생산이 두 배가 된다', () => {
    const s = atGate();
    s.stage = B.STAGE_TRIBULATION;
    s.skills.mentalArt = 240;
    const before = G.steadyQiRate(s);
    s.stage = B.IMMORTAL_STAGE_END;
    G.startSeal(s);
    s.lifeTime = 3600;
    const events = climbToGoal(s);
    expect(events).toContainEqual({ type: 'seal', index: 0, seconds: 3600, count: 1 });
    expect(s.sealing).toBe(false);
    expect(s.seals).toBe(1);
    expect(G.sealMult(s)).toBe(2);
    expect(G.nextSeal(s)?.name).toBe('봉보');
    s.skills.mentalArt = 240;
    expect(G.steadyQiRate(s)).toBeCloseTo(before * 2, -8);
  });

  it('도겁에 닿기 전에는 풀리지 않는다', () => {
    const s = atGate();
    G.startSeal(s);
    while (s.stage < B.STAGE_TRIBULATION - 1) {
      s.qi = 1e200;
      s.fame = 1e200;
      G.breakthrough(s);
    }
    expect(s.sealing).toBe(true);
    expect(s.seals).toBe(0);
  });

  it('그만두면 봉한 것이 풀리고 넘긴 것으로 치지 않는다', () => {
    const s = atGate();
    G.startSeal(s);
    const stage = s.stage;
    expect(G.liftSeal(s)).toEqual([{ type: 'sealLift', index: 0 }]);
    expect(s.sealing).toBe(false);
    expect(s.seals).toBe(0);
    expect(s.stage).toBe(stage);
    expect(G.liftSeal(s)).toEqual([]);
  });

  it('다섯을 다 넘기면 더 걸 것이 없다', () => {
    const s = atGate();
    for (let i = 0; i < B.SEALS.length; i++) {
      s.stage = B.STAGE_TRIBULATION;
      // 번개를 버틸 만큼 금신결을 다시 올려 둔다
      s.skills.bodyGuard = 260;
      expect(G.startSeal(s).length).toBe(2);
      climbToGoal(s);
    }
    expect(s.seals).toBe(5);
    expect(G.nextSeal(s)).toBeNull();
    expect(G.canStartSeal(s)).toBe(false);
    expect(G.sealMult(s)).toBe(32);
  });

  it('저장하고 되돌려도 걸린 금제가 남는다', () => {
    const s = atGate();
    s.seals = 2;
    G.fillAnnals(s);
    G.startSeal(s);
    const back = deserialize(serialize(s));
    expect(back?.sealing).toBe(true);
    expect(back?.seals).toBe(2);
    expect(back && G.sealed(back, 'pill')).toBe(true);
  });
});

describe('강호 기록', () => {
  it('처음에는 입문만 적혀 있다', () => {
    const s = G.createState();
    expect(G.annals(s)).toEqual([{ key: 'realm-0', label: '삼류로 입문했다', at: 0 }]);
  });

  it('경지에 처음 오른 때를 적는다', () => {
    const s = G.createState();
    s.time = 120;
    s.fame = 1e200;
    while (s.stage < 3) {
      s.qi = 1e200;
      G.breakthrough(s);
    }
    expect(G.annals(s).map((e) => e.label)).toEqual(['삼류로 입문했다', '이류에 올랐다']);
    expect(s.annals['realm-1']).toBe(120);
  });

  it('다시 올라도 처음의 때가 남는다', () => {
    const s = atGate();
    const first = s.annals['realm-9'];
    s.time += 5000;
    G.startSeal(s);
    climbToGoal(s);
    expect(s.annals['realm-9']).toBe(first);
  });

  it('등선, 천겁, 금제를 이룬 차례대로 돌려준다', () => {
    const s = atGate();
    s.time = 900_000;
    G.startSeal(s);
    s.time = 903_000;
    climbToGoal(s);
    const labels = G.annals(s).map((e) => e.label);
    expect(labels.indexOf('등선했다')).toBeGreaterThan(labels.indexOf('생사경에 올랐다'));
    expect(labels.indexOf('처음으로 천겁을 넘겼다')).toBeGreaterThan(labels.indexOf('도겁에 올랐다'));
    expect(labels[labels.length - 1]).toBe('봉수 금제를 넘겼다');
    expect(s.annals['seal-0']).toBe(903_000);
    expect(s.annals['kalpa']).toBe(900_000);
  });

  it('기록이 없던 저장은 이룬 일을 채우고 때를 모르는 것은 -1로 적는다', () => {
    const s = atGate();
    s.annals = {};
    G.fillAnnals(s);
    expect(s.annals['realm-0']).toBe(0);
    expect(s.annals['realm-5']).toBe(-1);
    expect(s.annals['summit']).toBe(1000);
    expect(s.annals['ascend']).toBe(s.ascendedAt > 0 ? s.ascendedAt : -1);
    expect(s.annals['kalpa']).toBe(-1);
    expect(s.annals['true']).toBe(880_000);
    expect(s.annals['seal-0']).toBeUndefined();
    // 다 채우면 금제 다섯만 남는다
    expect(G.annals(s).length).toBe(G.annalTotal() - B.SEALS.length);
  });

  it('하계에 있는 저장은 오른 경지까지만 채운다', () => {
    const s = G.createState();
    s.stage = 13;
    s.peak = 16;
    s.rebirths = 3;
    s.annals = {};
    G.fillAnnals(s);
    expect(Object.keys(s.annals).sort()).toEqual(['realm-0', 'realm-1', 'realm-2', 'realm-3', 'realm-4', 'realm-5', 'rebirth']);
  });
});

describe('자리를 비운 동안의 금제', () => {
  it('폐관 수련 중에 도겁에 닿으면 금제가 풀린다', () => {
    const s = atGate();
    s.autoUpgrade = true;
    s.autoDuel = true;
    s.autoBreak = true;
    G.startSeal(s);
    const events: G.GameEvent[] = [];
    G.seclude(s, 6 * 3600, (e) => events.push(e));
    expect(s.seals).toBe(1);
    expect(s.sealing).toBe(false);
    expect(events.some((e) => e.type === 'seal')).toBe(true);
    expect(s.stage).toBeGreaterThanOrEqual(B.STAGE_TRIBULATION);
  });
});
