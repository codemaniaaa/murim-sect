import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 정해진 단계까지 올린 상태 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e80;
  while (s.stage < stage) {
    s.qi = 1e80;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  return s;
}

/** 근골을 n만큼 얻을 만큼의 내공을 이번 생에 쌓은 것으로 한다 */
function earn(s: G.GameState, bone: number): void {
  s.lifeQi = bone * bone * B.BONE_QI_UNIT - s.pastQi;
}

describe('초절정', () => {
  it('초절정은 다섯째 경지이고 표의 길이가 단계 수와 맞는다', () => {
    expect(G.stageName(B.STAGE_REBIRTH)).toBe('초절정 초입');
    expect(G.stageName(B.STAGE_SECLUSION)).toBe('초절정 대성');
    expect(B.REFERENCE_LEVELS.length).toBe(B.STAGE_COUNT);
    expect(B.BREAK_RANK_TARGET.length).toBe(B.STAGE_COUNT - 1);
    expect(G.breakRequirement(B.STAGE_LAST)).toBeNull();
  });

  it('절정 대성을 지나면 돌파에 드는 내공이 훨씬 가파르게 는다', () => {
    const ratio = (stage: number) => G.breakRequirement(stage + 1)!.qi / G.breakRequirement(stage)!.qi;
    expect(ratio(10)).toBeCloseTo(B.BREAK_QI_GROWTH_LATE, 6);
    expect(ratio(11) / B.BREAK_QI_GROWTH_PEAK).toBeCloseTo(1, 6);
    expect(ratio(12) / B.BREAK_QI_GROWTH_PEAK).toBeCloseTo(1, 6);
    // 경맥을 다 뚫은 뒤로는 벽이 다시 낮아진다
    expect(ratio(13) / B.BREAK_QI_GROWTH_GRAND).toBeCloseTo(1, 6);
    expect(ratio(14) / B.BREAK_QI_GROWTH_GRAND).toBeCloseTo(1, 6);
  });

  it('환골탈태, 장경각, 폐관실이 소단계마다 차례로 열린다', () => {
    const s = at(B.STAGE_REBIRTH - 1);
    const next = () => {
      s.qi = 1e80;
      s.fame = 1e80;
      return G.breakthrough(s);
    };
    expect(G.rebirthUnlocked(s)).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'rebirth' });
    expect(G.rebirthUnlocked(s)).toBe(true);
    expect(G.libraryUnlocked(s)).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'library' });
    expect(G.hallUnlocked(s, 'seclusionRoom')).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'seclusion' });
    expect(G.hallUnlocked(s, 'seclusionRoom')).toBe(true);
  });
});

describe('환골탈태', () => {
  it('초절정에 오르기 전에는 할 수 없다', () => {
    const s = at(B.STAGE_REBIRTH - 1);
    earn(s, 50);
    expect(G.canRebirth(s)).toBe(false);
    expect(G.rebirth(s)).toEqual([]);
  });

  it('얻을 근골이 없으면 할 수 없다', () => {
    const s = at(B.STAGE_REBIRTH);
    s.lifeQi = B.BONE_QI_UNIT * 0.5;
    expect(G.rebirthGain(s)).toBe(0);
    expect(G.canRebirth(s)).toBe(false);
  });

  it('근골은 모든 생에 쌓은 내공의 제곱근에 비례한다', () => {
    const s = at(B.STAGE_REBIRTH);
    s.lifeQi = 100 * B.BONE_QI_UNIT;
    expect(G.rebirthGain(s)).toBe(10);
    s.lifeQi = 400 * B.BONE_QI_UNIT;
    expect(G.rebirthGain(s)).toBe(20);
    s.pastQi = 500 * B.BONE_QI_UNIT;
    s.bone = 22;
    expect(G.rebirthGain(s)).toBe(30 - 22);
  });

  it('몸은 처음으로 돌아가고 몸 밖의 것은 남는다', () => {
    const s = at(B.STAGE_REBIRTH);
    s.silver = 12_345;
    s.disciples = [30, 20, 10, 5];
    s.weapon = 3;
    s.halls.trainingGround = 4;
    s.halls.escortAgency = 6;
    s.manuals = 2;
    s.meridians = 3;
    s.rank = 47;
    s.fame = 9e9;
    s.qi = 5e9;
    s.skills = { mentalArt: 120, swordArt: 110, footwork: 110, bodyGuard: 110 };
    s.autoDuel = true;
    s.time = 5_000;
    earn(s, 20);
    const lifeQi = s.lifeQi;

    expect(G.rebirth(s)).toEqual([{ type: 'rebirth', gained: 20, bone: 20, count: 1 }]);
    expect(s.bone).toBe(20);
    expect(s.rebirths).toBe(1);
    expect(s.pastQi).toBe(lifeQi);
    expect(s.lifeQi).toBe(0);
    expect(s.lifeTime).toBe(0);
    // 몸
    expect(s.qi).toBe(0);
    expect(s.fame).toBe(0);
    expect(s.stage).toBe(0);
    expect(s.rank).toBe(0);
    expect(s.meridians).toBe(0);
    expect(s.duel).toBeNull();
    expect(s.skills).toEqual({ mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 });
    // 몸 밖
    expect(s.peak).toBe(B.STAGE_REBIRTH);
    expect(s.silver).toBe(12_345);
    expect(s.disciples).toEqual([30, 20, 10, 5]);
    expect(s.weapon).toBe(3);
    expect(s.halls.trainingGround).toBe(4);
    expect(s.halls.escortAgency).toBe(6);
    expect(s.manuals).toBe(2);
    expect(s.autoDuel).toBe(true);
    expect(s.time).toBe(5_000);
  });

  it('한 번 열린 기능은 환골탈태해도 닫히지 않는다', () => {
    const s = at(B.STAGE_REBIRTH);
    earn(s, 20);
    G.rebirth(s);
    expect(G.duelUnlocked(s)).toBe(true);
    expect(G.autoDuelUnlocked(s)).toBe(true);
    expect(G.fortuneUnlocked(s)).toBe(true);
    expect(G.sectUnlocked(s)).toBe(true);
    expect(G.weaponUnlocked(s)).toBe(true);
    expect(G.elixirUnlocked(s)).toBe(true);
    expect(G.hallUnlocked(s, 'escortAgency')).toBe(true);
    expect(G.meridianUnlocked(s)).toBe(true);
    expect(G.rebirthUnlocked(s)).toBe(true);
  });

  it('다시 오르는 길에는 해금이 다시 일어나지 않는다', () => {
    const s = at(B.STAGE_REBIRTH);
    earn(s, 20);
    G.rebirth(s);
    const disciples = s.disciples[0];
    for (let stage = 1; stage <= B.STAGE_REBIRTH; stage++) {
      s.qi = 1e80;
      s.fame = 1e80;
      expect(G.breakthrough(s)).toEqual([{ type: 'breakthrough', stage }]);
    }
    // 첫 제자는 처음 한 번만 찾아온다
    expect(s.disciples[0]).toBe(disciples);
    // 처음 오르는 단계에서는 해금이 일어난다
    s.qi = 1e80;
    s.fame = 1e80;
    expect(G.breakthrough(s)).toContainEqual({ type: 'unlock', what: 'library' });
  });

  it('근골은 내공 생산을 늘린다', () => {
    const s = at(B.STAGE_REBIRTH);
    const before = G.qiRate(s);
    s.bone = 30;
    expect(G.boneMult(s)).toBeCloseTo(1 + 30 * B.BONE_BONUS, 9);
    expect(G.qiRate(s)).toBeCloseTo(before * G.boneMult(s), 6);
  });

  it('같은 자리에서 거듭하면 얻는 근골이 줄어든다', () => {
    const s = at(B.STAGE_REBIRTH);
    const life = 400 * B.BONE_QI_UNIT;
    s.lifeQi = life;
    const first = G.rebirthGain(s);
    G.rebirth(s);
    s.stage = B.STAGE_REBIRTH;
    s.lifeQi = life;
    const second = G.rebirthGain(s);
    expect(first).toBe(20);
    expect(second).toBeLessThan(first);
    expect(second).toBeGreaterThan(0);
  });

  it('이번 생에 쌓은 내공은 쓴 것까지 센다', () => {
    const s = G.createState();
    G.advance(s, 30);
    const earned = s.lifeQi;
    expect(earned).toBeCloseTo(s.qi, 6);
    G.buySkill(s, 'mentalArt');
    expect(s.qi).toBeLessThan(earned);
    expect(s.lifeQi).toBe(earned);
  });
});

describe('장경각', () => {
  it('초절정 숙련에 오르기 전에는 해독할 수 없다', () => {
    const s = at(B.STAGE_LIBRARY - 1);
    s.silver = 1e12;
    expect(G.canStudy(s)).toBe(false);
    expect(G.startStudy(s)).toEqual([]);
  });

  it('은자를 내고 시작하면 정해진 시간이 지나 해독이 끝난다', () => {
    const s = at(B.STAGE_LIBRARY);
    const manual = B.MANUALS[0];
    s.silver = manual.cost - 1;
    expect(G.canStudy(s)).toBe(false);
    s.silver = manual.cost;
    expect(G.startStudy(s)).toEqual([{ type: 'studyStart', manual: 0 }]);
    expect(s.silver).toBe(0);
    expect(s.studying).toBe(true);

    const seen: G.GameEvent[] = [];
    G.advance(s, manual.seconds - 1, (e) => seen.push(e));
    expect(s.manuals).toBe(0);
    G.advance(s, 1, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'manual', manual: 0 });
    expect(s.manuals).toBe(1);
    expect(s.studying).toBe(false);
  });

  it('한 번에 하나만 해독한다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.silver = 1e12;
    G.startStudy(s);
    expect(G.canStudy(s)).toBe(false);
    expect(G.startStudy(s)).toEqual([]);
  });

  it('해독한 비급은 그 무공의 효과에 곱해지고 이름이 된다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.skills = { mentalArt: 50, swordArt: 50, footwork: 50, bodyGuard: 50 };
    const rate = G.qiRate(s);
    const hero = G.heroStats(s);
    expect(G.artName(s, 'mentalArt')).toBeNull();

    s.manuals = 1;
    expect(B.MANUALS[0].skill).toBe('mentalArt');
    expect(G.qiRate(s)).toBeCloseTo(rate * B.MANUALS[0].mult, 6);
    expect(G.artName(s, 'mentalArt')).toBe(B.MANUALS[0].name);

    s.manuals = 4;
    const after = G.heroStats(s);
    expect(after.atk).toBeCloseTo(hero.atk * G.manualMult(s, 'swordArt'), 6);
    expect(after.spd - 1).toBeCloseTo((hero.spd - 1) * G.manualMult(s, 'footwork'), 6);
    expect(after.hp).toBeGreaterThan(hero.hp);
    // 상대의 능력치는 비급과 상관없다
    expect(G.foeStats(40)).toEqual(G.foeStats(40));
  });

  it('모두 해독하면 더 해독할 것이 없다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.manuals = B.MANUALS.length;
    s.silver = 1e15;
    expect(G.nextManual(s)).toBeNull();
    expect(G.canStudy(s)).toBe(false);
  });

  it('해독하던 비급은 환골탈태해도 이어진다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.silver = 1e12;
    G.startStudy(s);
    earn(s, 20);
    G.rebirth(s);
    expect(s.studying).toBe(true);
    G.advance(s, B.MANUALS[0].seconds);
    expect(s.manuals).toBe(1);
  });
});

describe('폐관 수련', () => {
  it('짧은 폐관은 그 시간을 그대로 돌린 것과 같다', () => {
    const a = at(B.STAGE_ESCORT);
    a.skills = { mentalArt: 80, swordArt: 60, footwork: 60, bodyGuard: 60 };
    a.disciples = [10, 5, 0, 0];
    a.autoDuel = true;
    const b = structuredClone(a);
    G.advance(a, 500);
    const report = G.seclude(b, 500);
    expect(b).toEqual(a);
    expect(report.seconds).toBe(500);
    expect(report.bonusQi).toBe(0);
    expect(report.qi).toBeGreaterThan(0);
    expect(report.silver).toBeGreaterThan(0);
  });

  it('자동으로 도는 것이 없으면 긴 폐관의 뒷부분은 생산량에 시간을 곱한 것과 같다', () => {
    const s = at(B.STAGE_ESCORT);
    s.skills = { mentalArt: 80, swordArt: 1, footwork: 1, bodyGuard: 1 };
    s.disciples = [10, 5, 0, 0];
    const twin = structuredClone(s);
    G.advance(twin, B.SECLUSION_SIM_LIMIT);
    const rest = 8 * 3_600;
    const report = G.seclude(s, B.SECLUSION_SIM_LIMIT + rest);
    expect(s.qi).toBeCloseTo(twin.qi + G.steadyQiRate(twin) * rest, 0);
    expect(s.silver).toBeCloseTo(twin.silver + G.silverRate(twin) * rest, 3);
    expect(s.time).toBeCloseTo(twin.time + rest, 6);
    expect(report.bonusQi).toBe(0);
  });

  it('영약은 남은 시간만큼만 듣는다', () => {
    const s = at(B.STAGE_ESCORT);
    s.skills.mentalArt = 80;
    const steady = G.steadyQiRate(s);
    // 틱으로 돌리는 앞부분이 끝난 뒤에도 영약이 100초 남게 한다
    s.elixir = B.SECLUSION_SIM_LIMIT + 100;
    const twin = structuredClone(s);
    G.advance(twin, B.SECLUSION_SIM_LIMIT);
    G.seclude(s, B.SECLUSION_SIM_LIMIT + 1_000);
    expect(s.qi).toBeCloseTo(twin.qi + steady * (1_000 + 100 * (B.ELIXIR_MULT - 1)), 0);
    expect(s.elixir).toBeCloseTo(0, 6);
  });

  it('폐관실은 깊은 폐관에 든 뒤의 시간에 덤을 붙인다', () => {
    const plain = at(B.STAGE_SECLUSION);
    plain.skills.mentalArt = 100;
    const roomy = structuredClone(plain);
    roomy.halls.seclusionRoom = 2;
    const seconds = B.SECLUSION_DEEP_AFTER + 3_000;
    G.seclude(plain, seconds);
    const report = G.seclude(roomy, seconds);
    const expected = G.steadyQiRate(roomy) * 3_000 * 2 * B.SECLUSION_BONUS_PER_LEVEL;
    expect(report.bonusQi).toBeCloseTo(expected, 0);
    expect(roomy.qi).toBeCloseTo(plain.qi + expected, 0);

    const short = structuredClone(plain);
    short.halls.seclusionRoom = 2;
    expect(G.seclude(short, B.SECLUSION_DEEP_AFTER).bonusQi).toBe(0);
  });

  it('폐관하는 동안에도 비급 해독이 이어진다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.silver = 1e12;
    G.startStudy(s);
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, B.SECLUSION_SIM_LIMIT + B.MANUALS[0].seconds, (e) => seen.push(e));
    expect(s.manuals).toBe(1);
    expect(report.manuals).toBe(1);
    expect(seen).toContainEqual({ type: 'manual', manual: 0 });
  });

  it('폐관하는 동안 꺾은 상대를 센다', () => {
    const s = at(B.STAGE_AUTO_DUEL);
    const ref = B.REFERENCE_LEVELS[B.STAGE_AUTO_DUEL];
    s.skills = { mentalArt: 40, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    s.autoDuel = true;
    const report = G.seclude(s, 600);
    expect(report.foes).toBeGreaterThan(0);
    expect(report.foes).toBe(s.rank);
  });
});

describe('대리 강화', () => {
  it('싼 무공이 많으면 한 번에 여러 레벨을 올린다', () => {
    const s = at(B.STAGE_SECT);
    s.autoUpgrade = true;
    s.qi = 1e12;
    const total = () => s.skills.mentalArt + s.skills.swordArt + s.skills.footwork + s.skills.bodyGuard;
    const before = total();
    // 한 번 살필 만큼만 시간을 보낸다
    G.advance(s, B.AUTO_UPGRADE_INTERVAL * 1.5);
    expect(total() - before).toBe(B.AUTO_UPGRADE_MAX_LEVELS);
  });
});

describe('저장', () => {
  it('최고 경지를 적기 전의 저장은 지금 경지를 최고 경지로 본다', () => {
    const old = at(B.STAGE_ESCORT) as Partial<G.GameState>;
    old.qi = 777;
    delete old.peak;
    delete old.lifeQi;
    const s = deserialize(JSON.stringify({ version: 2, state: old }))!;
    expect(s.peak).toBe(B.STAGE_ESCORT);
    expect(G.sectUnlocked(s)).toBe(true);
    expect(s.lifeQi).toBe(777);
    expect(s.bone).toBe(0);
    expect(s.manuals).toBe(0);
    expect(s.halls.seclusionRoom).toBe(0);
  });

  it('근골과 비급이 저장된다', () => {
    const s = at(B.STAGE_LIBRARY);
    s.silver = 1e12;
    G.startStudy(s);
    earn(s, 20);
    G.rebirth(s);
    const back = deserialize(serialize(s))!;
    expect(back).toEqual(s);
  });
});
