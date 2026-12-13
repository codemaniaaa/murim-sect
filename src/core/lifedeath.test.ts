import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 정해진 단계까지 올린 상태. 자동화는 꺼 두고, 시험마다 필요한 것만 켠다 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < stage) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  // 비무가 열려 있어야 대회와 도전을 시험할 수 있다
  s.skills.swordArt = 1;
  s.autoUpgrade = false;
  s.autoDuel = false;
  s.autoBreak = false;
  s.autoExplore = false;
  s.autoWar = false;
  s.autoMeridian = false;
  s.autoTour = false;
  return s;
}

/** 마지막 경지에서 기준 성장만큼 무공을 올린 상태 */
function master(): G.GameState {
  const s = at(B.STAGE_LAST);
  const ref = B.REFERENCE_LEVELS[B.STAGE_LAST];
  s.skills = { mentalArt: ref.swordArt, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
  s.weapon = ref.weapon ?? 0;
  return s;
}

describe('생사경', () => {
  it('생사경은 여덟째 경지이고 표의 길이가 단계 수와 맞는다', () => {
    expect(G.stageName(B.STAGE_DEATH_GATE)).toBe('생사경 초입');
    expect(G.stageName(B.STAGE_LAST)).toBe('생사경 대성');
    expect(B.STAGE_COUNT).toBe(24);
    expect(B.REFERENCE_LEVELS.length).toBe(B.STAGE_COUNT);
    expect(B.BREAK_RANK_TARGET.length).toBe(B.STAGE_COUNT - 1);
    expect(B.BREAK_QI_STEPS.length).toBe(B.STAGE_COUNT - 2);
    expect(G.breakRequirement(B.STAGE_LAST)).toBeNull();
    expect(G.breakRequirement(B.STAGE_LAST - 1)).not.toBeNull();
  });

  it('소단계마다 생사현관, 자동 출전, 천하오절이 차례로 열린다', () => {
    const s = G.createState();
    const next = () => {
      s.qi = 1e200;
      s.fame = 1e200;
      return G.breakthrough(s);
    };
    while (s.stage < B.STAGE_DEATH_GATE - 1) next();
    expect(G.deathGateUnlocked(s)).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'deathGate' });
    expect(G.deathGateUnlocked(s)).toBe(true);
    // 자동 타통은 생사현관과 함께 열리면서 켜진다
    expect(s.autoMeridian).toBe(true);
    expect(s.autoTour).toBe(false);

    expect(next()).toContainEqual({ type: 'unlock', what: 'autoTour' });
    expect(s.autoTour).toBe(true);
    expect(next()).toContainEqual({ type: 'unlock', what: 'finalFive' });
    expect(next()).toEqual([]);
  });
});

describe('생사현관', () => {
  it('생사경에 오르기 전에는 여덟 맥이 끝이다', () => {
    const s = at(B.STAGE_DEATH_GATE - 1);
    expect(G.meridianLimit(s)).toBe(B.MERIDIANS.length);
    s.meridians = B.MERIDIANS.length;
    expect(G.meridianCost(s)).toBeNull();
  });

  it('생사경에 오르면 아홉째 자리가 생기고, 뚫으면 내공 생산이 크게 는다', () => {
    const s = at(B.STAGE_DEATH_GATE);
    expect(G.meridianLimit(s)).toBe(B.MERIDIANS.length + 1);
    expect(G.meridianName(B.MERIDIANS.length)).toBe(B.DEATH_GATE_NAME);
    s.meridians = B.MERIDIANS.length;
    const eight = G.meridianMult(s);
    expect(eight).toBeCloseTo(B.MERIDIAN_MULT ** B.MERIDIANS.length, 9);
    const cost = G.meridianCost(s)!;
    expect(cost).toBe(B.MERIDIAN_COST_BASE * B.MERIDIAN_COST_GROWTH ** B.MERIDIANS.length);
    s.qi = cost;
    expect(G.openMeridian(s)).toEqual([{ type: 'meridian', index: B.MERIDIANS.length }]);
    expect(G.meridianMult(s)).toBeCloseTo(eight * B.DEATH_GATE_MULT, 6);
    expect(G.meridianCost(s)).toBeNull();
  });

  it('환골탈태하면 다시 뚫어야 하지만 자리는 남는다', () => {
    const s = at(B.STAGE_DEATH_GATE);
    s.meridians = B.MERIDIANS.length + 1;
    s.lifeQi = 1e60;
    G.rebirth(s);
    expect(s.meridians).toBe(0);
    expect(G.meridianLimit(s)).toBe(B.MERIDIANS.length + 1);
  });

  it('자동 타통은 내공이 차는 대로 경맥을 뚫는다', () => {
    const s = at(B.STAGE_DEATH_GATE);
    s.qi = G.meridianCost(s)! * 200;
    G.tick(s);
    expect(s.meridians).toBe(0);
    G.setAutoMeridian(s, true);
    const seen = G.tick(s);
    // 비용이 열 배씩 늘어서 가진 내공으로 셋을 뚫는다
    expect(s.meridians).toBe(3);
    expect(seen.filter((e) => e.type === 'meridian').length).toBe(3);
  });

  it('자동 타통은 생사경에 올라 본 뒤에만 켤 수 있다', () => {
    const s = at(B.STAGE_DEATH_GATE - 1);
    G.setAutoMeridian(s, true);
    expect(s.autoMeridian).toBe(false);
  });
});

describe('자동 출전', () => {
  it('대회가 열리는 대로 나선다', () => {
    const s = at(B.STAGE_AUTO_TOUR);
    G.tick(s);
    expect(G.tourActive(s)).toBe(false);
    G.setAutoTour(s, true);
    const seen = G.tick(s);
    expect(seen).toContainEqual({ type: 'tourStart' });
    expect(G.tourActive(s)).toBe(true);
  });

  it('다음 대회를 기다리는 동안에는 나서지 않는다', () => {
    const s = at(B.STAGE_AUTO_TOUR);
    G.setAutoTour(s, true);
    const seen: G.GameEvent[] = [];
    G.advance(s, B.TOUR_COOLDOWN + 120, (e) => seen.push(e));
    // 첫 대회가 끝나고 십 분 뒤에 둘째 대회가 열린다
    expect(seen.filter((e) => e.type === 'tourStart').length).toBe(2);
  });
});

describe('천하오절', () => {
  it('강호 서열의 상대는 백 명이고 마지막이 서열 1위다', () => {
    expect(B.FOE_COUNT).toBe(100);
    expect(B.FOE_COUNT - B.LADDER_FOE_COUNT).toBe(B.FINAL_FOE_TITLES.length);
    expect(G.foeRank(B.FOE_COUNT - 1)).toBe(1);
    expect(G.foeRank(B.LADDER_FOE_COUNT)).toBe(5);
    expect(G.foeTitle(B.FOE_COUNT - 1)).toBe('검신');
    expect(G.isFinalFoe(B.LADDER_FOE_COUNT - 1)).toBe(false);
    expect(G.isFinalFoe(B.LADDER_FOE_COUNT)).toBe(true);
  });

  it('한 명마다 일정한 비율로 강해진다', () => {
    const power = (foe: number) => {
      const f = G.foeStats(foe);
      return f.hp * f.atk * f.spd;
    };
    // 유형이 같은 상대끼리 견준다
    const a = G.foeStats(B.LADDER_FOE_COUNT);
    const b = G.foeStats(B.LADDER_FOE_COUNT + 3);
    expect(b.hp / a.hp).toBeCloseTo(B.FINAL_FOE_GROWTH ** 3, 6);
    for (let foe = B.LADDER_FOE_COUNT; foe < B.FOE_COUNT; foe++) {
      expect(power(foe)).toBeGreaterThan(power(B.LADDER_FOE_COUNT - 1));
    }
  });

  it('생사경 대성에 올라 있어야 도전할 수 있다', () => {
    const s = at(B.STAGE_LAST - 1);
    s.rank = B.LADDER_FOE_COUNT;
    expect(G.foeLimit(s)).toBe(B.LADDER_FOE_COUNT);
    expect(G.allFoesBeaten(s)).toBe(true);
    expect(G.challenge(s)).toEqual([]);

    const top = at(B.STAGE_LAST);
    top.rank = B.LADDER_FOE_COUNT;
    expect(G.foeLimit(top)).toBe(B.FOE_COUNT);
    expect(G.allFoesBeaten(top)).toBe(false);
    expect(G.challenge(top)).toEqual([{ type: 'duelStart', foe: B.LADDER_FOE_COUNT, repeat: false, firstMeeting: true }]);
  });

  it('기준 성장만으로는 못 넘고, 비급과 유물을 다 갖추면 다섯을 모두 이긴다', () => {
    const bare = master();
    expect(G.forecast(bare, B.FOE_COUNT - 1)).not.toBe('win');

    const full = master();
    full.manuals = B.MANUALS.length;
    full.relics = B.RELICS.length;
    full.autoUlt = true;
    for (let foe = B.LADDER_FOE_COUNT; foe < B.FOE_COUNT; foe++) {
      expect(G.forecast(full, foe)).toBe('win');
    }
  });

  it('무림대회의 은거 고수는 천하제일보다 강한 데서 시작한다', () => {
    const top = G.foeStats(B.FOE_COUNT - 1);
    const hidden = G.tourFoeStats(B.FOE_COUNT);
    const power = (f: G.Fighter) => f.hp * f.atk * f.spd;
    expect(G.tourFoeStats(B.FOE_COUNT - 1)).toEqual(top);
    // 유형이 달라서 능력치 하나하나가 아니라 곱으로 견준다
    expect(power(hidden) / power(top)).toBeGreaterThan(1.3);
  });
});

describe('천하제일', () => {
  it('서열 1위를 꺾으면 등선의 문이 열리고, 그때가 적힌다', () => {
    const s = master();
    s.manuals = B.MANUALS.length;
    s.relics = B.RELICS.length;
    s.autoUlt = true;
    s.autoDuel = true;
    s.rank = B.FOE_COUNT - 1;
    s.time = 123_456;
    expect(G.summitReached(s)).toBe(false);
    const seen: G.GameEvent[] = [];
    G.advance(s, B.DUEL_TIME_LIMIT + 2, (e) => seen.push(e));
    const summit = seen.filter((e) => e.type === 'summit');
    expect(summit.length).toBe(1);
    expect(G.summitReached(s)).toBe(true);
    expect(s.summitAt).toBeGreaterThan(123_456);
    expect(s.rank).toBe(B.FOE_COUNT);
    expect(G.allFoesBeaten(s)).toBe(true);
  });

  it('환골탈태해도 남고, 다시 서열 1위를 꺾어도 한 번만 알린다', () => {
    const s = master();
    s.manuals = B.MANUALS.length;
    s.relics = B.RELICS.length;
    s.autoUlt = true;
    s.autoDuel = true;
    s.summitAt = 500;
    s.lifeQi = 1e60;
    G.rebirth(s);
    expect(G.summitReached(s)).toBe(true);
    expect(s.summitAt).toBe(500);

    const again = master();
    again.manuals = B.MANUALS.length;
    again.relics = B.RELICS.length;
    again.autoUlt = true;
    again.autoDuel = true;
    again.summitAt = 500;
    again.rank = B.FOE_COUNT - 1;
    const seen: G.GameEvent[] = [];
    G.advance(again, B.DUEL_TIME_LIMIT + 2, (e) => seen.push(e));
    expect(again.rank).toBe(B.FOE_COUNT);
    expect(seen.some((e) => e.type === 'summit')).toBe(false);
    expect(again.summitAt).toBe(500);
  });
});

describe('저장', () => {
  it('생사경의 상태가 저장된다', () => {
    const s = at(B.STAGE_LAST);
    s.meridians = 9;
    s.summitAt = 4321;
    G.setAutoMeridian(s, true);
    const loaded = deserialize(serialize(s));
    expect(loaded).not.toBeNull();
    expect(loaded!.meridians).toBe(9);
    expect(loaded!.summitAt).toBe(4321);
    expect([loaded!.autoMeridian, loaded!.autoTour]).toEqual([true, false]);
  });

  it('앞선 판의 저장을 읽으면 새 항목은 처음 값으로 채운다', () => {
    const s = at(B.STAGE_AUTO_WAR);
    const old = JSON.parse(serialize(s)) as { state: Record<string, unknown> };
    for (const key of ['autoMeridian', 'autoTour', 'summitAt']) delete old.state[key];
    const loaded = deserialize(JSON.stringify(old));
    expect(loaded).not.toBeNull();
    expect(loaded!.summitAt).toBe(0);
    expect(loaded!.autoMeridian).toBe(false);
    expect(loaded!.autoTour).toBe(false);
  });
});
