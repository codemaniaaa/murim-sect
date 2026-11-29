import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { formatNumber } from './format';
import { deserialize, serialize } from './save';

/** 정해진 단계까지 올린 상태 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e60;
  while (s.stage < stage) {
    s.qi = 1e60;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  return s;
}

describe('절정', () => {
  it('절정은 넷째 경지이고 표의 길이가 단계 수와 맞는다', () => {
    expect(G.stageName(B.STAGE_MERIDIAN)).toBe('절정 초입');
    expect(G.stageName(B.STAGE_REBIRTH - 1)).toBe('절정 대성');
    expect(B.REFERENCE_LEVELS.length).toBe(B.STAGE_COUNT);
    expect(B.BREAK_RANK_TARGET.length).toBe(B.STAGE_COUNT - 1);
  });

  it('일류 대성부터는 돌파에 드는 내공이 더 가파르게 는다', () => {
    const ratio = (stage: number) => G.breakRequirement(stage + 1)!.qi / G.breakRequirement(stage)!.qi;
    expect(ratio(6)).toBeCloseTo(B.BREAK_QI_GROWTH, 6);
    expect(ratio(8)).toBeCloseTo(B.BREAK_QI_GROWTH_LATE, 6);
    expect(ratio(9)).toBeCloseTo(B.BREAK_QI_GROWTH_LATE, 6);
  });

  it('기능이 소단계마다 차례로 열린다', () => {
    const s = at(B.STAGE_HALLS - 1);
    const next = () => {
      s.qi = 1e60;
      s.fame = 1e60;
      return G.breakthrough(s);
    };
    expect(next()).toContainEqual({ type: 'unlock', what: 'halls' });
    expect(next()).toContainEqual({ type: 'unlock', what: 'meridian' });
    expect(next()).toContainEqual({ type: 'unlock', what: 'escort' });
    expect(next()).toEqual([{ type: 'breakthrough', stage: B.STAGE_REBIRTH - 1 }]);
  });
});

describe('전각', () => {
  it('연무장은 제자의 은자 수입만 늘린다', () => {
    const s = at(B.STAGE_ESCORT);
    s.disciples[0] = 10;
    const base = G.silverRate(s);
    s.silver = G.hallCost('trainingGround', 0);
    expect(G.upgradeHall(s, 'trainingGround')).toEqual([{ type: 'hall', hall: 'trainingGround', level: 1 }]);
    expect(s.silver).toBe(0);
    expect(G.silverRate(s)).toBeCloseTo(base * (1 + B.TRAINING_BONUS_PER_LEVEL), 9);
    s.silver = 1e9;
    G.upgradeHall(s, 'escortAgency');
    expect(G.silverRate(s)).toBeCloseTo(base * (1 + B.TRAINING_BONUS_PER_LEVEL) + B.ESCORT_INCOME_PER_LEVEL, 9);
  });

  it('열리기 전에는 증축하지 못하고, 비용은 레벨마다 는다', () => {
    const s = at(B.STAGE_HALLS);
    s.silver = 1e12;
    expect(G.upgradeHall(s, 'escortAgency')).toEqual([]);
    expect(G.hallCost('trainingGround', 1) / G.hallCost('trainingGround', 0)).toBeCloseTo(B.HALLS.trainingGround.costGrowth, 2);
  });
});

describe('영약', () => {
  it('은자를 내고 먹으면 정해진 시간 동안 내공 생산이 는다', () => {
    const s = at(B.STAGE_HALLS);
    const base = G.baseQiRate(s);
    s.silver = B.ELIXIR_COST;
    expect(G.takeElixir(s)).toEqual([{ type: 'elixir' }]);
    expect(s.silver).toBe(0);
    expect(G.baseQiRate(s)).toBeCloseTo(base * B.ELIXIR_MULT, 6);
    G.advance(s, B.ELIXIR_DURATION + 1);
    expect(G.elixirActive(s)).toBe(false);
    expect(G.baseQiRate(s)).toBeCloseTo(base, 6);
  });

  it('효과가 남아 있는 동안에는 더 먹지 않는다', () => {
    const s = at(B.STAGE_HALLS);
    s.silver = B.ELIXIR_COST * 5;
    G.takeElixir(s);
    expect(G.takeElixir(s)).toEqual([]);
    expect(s.silver).toBe(B.ELIXIR_COST * 4);
  });
});

describe('경맥', () => {
  it('정해진 순서로 뚫고 하나마다 내공 생산이 는다', () => {
    const s = at(B.STAGE_MERIDIAN);
    const base = G.baseQiRate(s);
    expect(G.openMeridian(s)).toEqual([]);
    s.qi = G.meridianCost(s)!;
    expect(G.openMeridian(s)).toEqual([{ type: 'meridian', index: 0 }]);
    expect(s.qi).toBe(0);
    expect(G.baseQiRate(s)).toBeCloseTo(base * B.MERIDIAN_MULT, 6);
    expect(G.meridianCost(s)).toBeCloseTo(B.MERIDIAN_COST_BASE * B.MERIDIAN_COST_GROWTH, 0);
  });

  it('여덟을 모두 뚫으면 더 뚫지 못한다', () => {
    const s = at(B.STAGE_MERIDIAN);
    s.qi = 1e60;
    for (let i = 0; i < 20; i++) G.openMeridian(s);
    expect(s.meridians).toBe(B.MERIDIANS.length);
    expect(G.meridianCost(s)).toBeNull();
  });
});

describe('저장과 표기', () => {
  it('새로 생긴 값이 없는 예전 저장도 읽는다', () => {
    const old = G.createState() as Partial<G.GameState>;
    delete old.halls;
    delete old.elixir;
    delete old.meridians;
    const s = deserialize(JSON.stringify({ version: 2, state: old }))!;
    expect(s.halls).toEqual({ trainingGround: 0, escortAgency: 0, seclusionRoom: 0 });
    expect(s.elixir).toBe(0);
    expect(s.meridians).toBe(0);
  });

  it('전각과 경맥이 저장된다', () => {
    const s = at(B.STAGE_ESCORT);
    s.silver = 1e9;
    s.qi = 1e12;
    G.upgradeHall(s, 'escortAgency');
    G.openMeridian(s);
    G.takeElixir(s);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('해보다 큰 수도 단위를 붙여 적는다', () => {
    expect(formatNumber(1.5e20)).toBe('1.50해');
    expect(formatNumber(2.34e24)).toBe('2.34자');
    expect(formatNumber(7e48)).toBe('7.00극');
  });
});
