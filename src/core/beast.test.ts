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
  s.rivals = 9;
  s.disciples = [120, 100, 85, 75];
  s.halls = { trainingGround: 20, escortAgency: 20, seclusionRoom: 5 };
  G.ascend(s);
  while (s.stage < stage) {
    s.qi = 1e200;
    s.fame = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.silver = 0;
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

describe('영수', () => {
  it('원영 초입에 오르면 1레벨로 곁에 온다', () => {
    const s = immortalAt(B.STAGE_BEAST - 1);
    expect(G.beastUnlocked(s)).toBe(false);
    expect(G.beastAtk(s)).toBe(0);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'beast' });
    expect(G.stageName(s.stage)).toBe('원영 초입');
    expect(s.beast).toBe(1);
    expect(G.beastUnlocked(s)).toBe(true);
  });

  it('영력으로 기른다. 값은 전투 공법과 같다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    expect(G.beastCost(1)).toBe(G.skillCost('swordArt', 1));
    expect(G.beastCost(120)).toBe(G.skillCost('swordArt', 120));
    s.qi = G.beastCost(1) - 1;
    expect(G.buyBeast(s)).toEqual([]);
    s.qi = G.beastCost(1) + G.beastCost(2) + 3;
    expect(G.buyBeast(s, 10)).toEqual([{ type: 'beast', level: 3, milestone: false }]);
    expect(s.beast).toBe(3);
    expect(s.qi).toBeCloseTo(3);
  });

  it('영수의 공격은 같은 레벨의 검법과 같고 주인공의 공격에 더해진다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    s.skills.swordArt = 120;
    s.artifacts = 3;
    s.beast = 0;
    const alone = G.heroStats(s);
    s.beast = 120;
    const together = G.heroStats(s);
    expect(together.atk).toBeCloseTo(alone.atk * 2);
    expect(together.hp).toBeCloseTo(alone.hp);
    expect(together.spd).toBeCloseTo(alone.spd);
    // 법보는 둘의 공격에 함께 곱해진다. 세 점 가운데 공격 법보는 둘이고, 한 점만 남기면 하나다
    s.artifacts = 1;
    expect(G.heroStats(s).atk).toBeCloseTo(together.atk / B.ARTIFACT_MULT);
  });

  it('공법과 같은 레벨에서 공격이 두 배가 된다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    s.beast = 99;
    const before = G.beastAtk(s);
    s.qi = G.beastCost(99);
    expect(G.buyBeast(s)).toEqual([{ type: 'beast', level: 100, milestone: true }]);
    expect(G.beastAtk(s) / before).toBeCloseTo((100 / 99) * 2);
  });

  it('대리 강화가 영수도 싼 것부터 기른다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    s.skills = { mentalArt: 150, swordArt: 118, footwork: 118, bodyGuard: 118 };
    s.autoUpgrade = true;
    s.qi = 1e13;
    G.advance(s, 30);
    // 값이 같아질 때까지 따라붙는다
    expect(s.beast).toBeGreaterThan(110);
    expect(Math.abs(s.beast - s.skills.swordArt)).toBeLessThanOrEqual(1);
  });

  it('원영 숙련부터의 상대는 영수를 기른 것으로 셈한다', () => {
    expect(B.IMMORTAL_REFERENCE_LEVELS[9].beast ?? false).toBe(false);
    expect(B.IMMORTAL_REFERENCE_LEVELS[10].beast).toBe(true);
    const s = immortalAt(B.STAGE_BEAST + 1);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[10];
    s.skills = { mentalArt: 160, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    // 기준 성장은 공격 법보 세 점을 다 가졌다. 다섯 점을 다 벼린 것이다
    s.artifacts = B.ARTIFACTS.length;
    s.beast = ref.swordArt;
    expect(G.heroStats(s).atk).toBeCloseTo(G.referenceStats(s.stage).atk);
    const last = B.IMMORTAL_FOE + 10 * B.FOES_PER_STAGE + 3;
    expect(G.forecast(s, last)).toBe('win');
    // 영수를 기르지 않으면 공격이 기준의 절반쯤이다
    s.beast = 1;
    expect(G.heroStats(s).atk / G.referenceStats(s.stage).atk).toBeLessThan(0.51);
  });

  it('원영 초입의 상대는 영수 없이도 기준 성장으로 꺾는다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[9];
    s.skills = { mentalArt: 150, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    s.artifacts = B.ARTIFACTS.length;
    s.beast = 1;
    for (let foe = B.IMMORTAL_FOE + 36; foe < B.IMMORTAL_FOE + 40; foe++) expect(G.forecast(s, foe)).toBe('win');
  });

  it('원영과 화신의 상대는 만년, 십만년 묵은 것이다', () => {
    expect(G.foeName(B.IMMORTAL_FOE + 36)).toBe('선방 72위 만년 요호');
    expect(G.foeName(B.IMMORTAL_FOE + 48)).toBe('선방 60위 십만년 요호');
    expect(G.foeRank(B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT - 1)).toBe(49);
  });
});

describe('분신', () => {
  it('화신 초입에 오르면 문파를 맡은 채로 생긴다', () => {
    const s = immortalAt(B.STAGE_AVATAR - 1);
    expect(G.avatarUnlocked(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'avatar' });
    expect(G.stageName(s.stage)).toBe('화신 초입');
    expect(s.autoSect).toBe(true);
  });

  it('은자가 모이면 가장 싼 것부터 들인다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, true);
    const before = G.totalDisciples(s);
    const costs = B.DISCIPLE_TIERS.map((_, t) => G.discipleCost(t, s.disciples[t]));
    const cheapest = costs.indexOf(Math.min(...costs));
    const hallCheapest = Math.min(G.hallCost('trainingGround', s.halls.trainingGround), G.hallCost('escortAgency', s.halls.escortAgency));
    expect(costs[cheapest]).toBeLessThan(hallCheapest);
    s.silver = costs[cheapest];
    const tier = s.disciples[cheapest];
    G.advance(s, B.AVATAR_INTERVAL + 0.2);
    expect(s.disciples[cheapest]).toBe(tier + 1);
    expect(G.totalDisciples(s)).toBeGreaterThanOrEqual(before + 1);
  });

  it('꺼 두면 은자를 쓰지 않는다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, false);
    s.silver = 1e30;
    const before = G.totalDisciples(s);
    G.advance(s, 5);
    expect(G.totalDisciples(s)).toBe(before);
  });

  it('화신에 오르기 전에는 켜 두어도 움직이지 않는다', () => {
    const s = immortalAt(B.STAGE_AVATAR - 1);
    s.autoSect = true;
    s.silver = 1e30;
    const before = G.totalDisciples(s);
    G.advance(s, 5);
    expect(G.totalDisciples(s)).toBe(before);
  });

  it('연무장과 표국은 올리고 폐관실은 올리지 않는다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, true);
    s.halls = { trainingGround: 1, escortAgency: 1, seclusionRoom: 0 };
    s.silver = 1e9;
    G.advance(s, 20);
    expect(s.halls.trainingGround).toBeGreaterThan(1);
    expect(s.halls.escortAgency).toBeGreaterThan(1);
    expect(s.halls.seclusionRoom).toBe(0);
  });

  it('제자를 들일 때마다 알리지는 않는다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, true);
    s.silver = 1e30;
    const seen: G.GameEvent[] = [];
    G.advance(s, 3, (e) => seen.push(e));
    expect(seen.some((e) => e.type === 'recruit')).toBe(false);
    expect(G.totalDisciples(s)).toBeGreaterThan(380);
  });

  it('제자가 늘면 향화가 는다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, true);
    const before = G.incenseRate(s);
    s.silver = 1e30;
    G.advance(s, 10);
    expect(G.incenseRate(s)).toBeGreaterThan(before);
  });

  it('자리를 비운 동안에도 문파를 굴린다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    G.setAutoSect(s, true);
    const before = G.totalDisciples(s);
    const report = G.seclude(s, 8 * 3600);
    expect(report.disciples).toBeGreaterThan(0);
    expect(G.totalDisciples(s)).toBe(before + report.disciples);
  });

  it('분신이 없으면 자리를 비운 동안 제자가 늘지 않는다', () => {
    const s = immortalAt(B.STAGE_AVATAR - 1);
    const report = G.seclude(s, 8 * 3600);
    expect(report.disciples).toBe(0);
  });
});

describe('영근의 값', () => {
  it('열두 번까지는 1.6배씩, 그 뒤로는 1.15배씩 는다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    s.rootGrown = 11;
    const eleventh = G.rootCost(s);
    s.rootGrown = 12;
    const twelfth = G.rootCost(s);
    s.rootGrown = 13;
    const thirteenth = G.rootCost(s);
    expect(twelfth / eleventh).toBeCloseTo(B.ROOT_COST_GROWTH, 3);
    expect(thirteenth / twelfth).toBeCloseTo(B.ROOT_COST_GROWTH_LATE, 3);
  });
});

describe('3부의 저장', () => {
  it('영수와 분신이 저장을 오간다', () => {
    const s = immortalAt(B.STAGE_AVATAR);
    s.beast = 140;
    G.setAutoSect(s, true);
    const back = deserialize(serialize(s))!;
    expect(back.beast).toBe(140);
    expect(back.autoSect).toBe(true);
    expect(G.heroStats(back).atk).toBeCloseTo(G.heroStats(s).atk);
  });

  it('2부에서 원영 초입에 닿아 있던 저장은 영수가 1레벨로 곁에 온다', () => {
    const s = immortalAt(B.STAGE_BEAST);
    const raw = JSON.parse(serialize(s));
    delete raw.state.beast;
    delete raw.state.autoSect;
    delete raw.state.autoSectTimer;
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.beast).toBe(1);
    expect(G.beastUnlocked(back)).toBe(true);
    expect(back.autoSect).toBe(false);
    expect(G.breakRequirement(back.stage)).not.toBeNull();
  });

  it('지금 만든 끝은 합체 초입이다', () => {
    expect(G.stageName(B.IMMORTAL_STAGE_END)).toBe('합체 초입');
    expect(G.breakRequirement(B.IMMORTAL_STAGE_END)).toBeNull();
    expect(B.IMMORTAL_BREAK_QI_STEPS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE - 1);
    expect(B.IMMORTAL_REFERENCE_LEVELS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE);
  });
});
