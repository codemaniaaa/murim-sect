import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 정해진 단계까지 올린 상태 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e120;
  while (s.stage < stage) {
    s.qi = 1e120;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  return s;
}

/** 제자를 모두 합해 count명이 되게 한다 */
function gather(s: G.GameState, count: number): void {
  s.disciples = [count, 0, 0, 0];
}

describe('화경', () => {
  it('화경은 여섯째 경지이고 표의 길이가 단계 수와 맞는다', () => {
    expect(G.stageName(B.STAGE_CAVE)).toBe('화경 초입');
    expect(G.stageName(B.STAGE_LAST)).toBe('화경 대성');
    expect(B.STAGE_COUNT).toBe(18);
    expect(B.REFERENCE_LEVELS.length).toBe(B.STAGE_COUNT);
    expect(B.BREAK_RANK_TARGET.length).toBe(B.STAGE_COUNT - 1);
    expect(G.breakRequirement(B.STAGE_LAST)).toBeNull();
  });

  it('화경의 소단계마다 비동 탐험, 절초, 무림대회가 차례로 열린다', () => {
    const s = at(B.STAGE_CAVE - 1);
    const next = () => {
      s.qi = 1e120;
      s.fame = 1e120;
      return G.breakthrough(s);
    };
    expect(G.caveUnlocked(s)).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'cave' });
    expect(G.caveUnlocked(s)).toBe(true);
    expect(next()).toContainEqual({ type: 'unlock', what: 'ultimate' });
    expect(G.ultUnlocked(s)).toBe(true);
    const last = next();
    expect(last).toContainEqual({ type: 'unlock', what: 'tournament' });
    expect(last).toContainEqual({ type: 'unlock', what: 'contentEnd' });
    expect(G.tourUnlocked(s)).toBe(true);
  });

  it('상대의 능력치가 단계마다 강해진다', () => {
    const power = (foe: number) => {
      const f = G.foeStats(foe);
      return f.hp * f.atk * f.spd;
    };
    // 유형이 같은 상대끼리 견준다
    for (let foe = 3; foe < B.FOE_COUNT; foe++) {
      expect(power(foe)).toBeGreaterThan(power(foe - 3));
    }
  });
});

describe('비동 탐험', () => {
  it('화경에 오르기 전에는 보낼 수 없다', () => {
    const s = at(B.STAGE_CAVE - 1);
    gather(s, 1000);
    expect(G.canExplore(s)).toBe(false);
    expect(G.startExplore(s)).toEqual([]);
  });

  it('제자가 모자라면 보낼 수 없다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[0].disciples - 1);
    expect(G.canExplore(s)).toBe(false);
    gather(s, B.RELICS[0].disciples);
    expect(G.canExplore(s)).toBe(true);
  });

  it('보내면 정해진 시간이 지나 유물을 가지고 돌아온다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[0].disciples);
    const silver = s.silver;
    expect(G.startExplore(s)).toEqual([{ type: 'exploreStart', depth: 0 }]);
    // 은자가 들지 않고 제자도 줄지 않는다
    expect(s.silver).toBe(silver);
    expect(G.totalDisciples(s)).toBe(B.RELICS[0].disciples);
    expect(s.exploring).toBe(true);

    const seen: G.GameEvent[] = [];
    G.advance(s, B.RELICS[0].seconds - 1, (e) => seen.push(e));
    expect(s.relics).toBe(0);
    G.advance(s, 1, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'relic', relic: 0 });
    expect(s.relics).toBe(1);
    expect(s.exploring).toBe(false);
  });

  it('한 번에 한 층만 탐험하고, 다음 층은 제자가 더 있어야 한다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[0].disciples);
    G.startExplore(s);
    expect(G.canExplore(s)).toBe(false);
    G.advance(s, B.RELICS[0].seconds);
    expect(G.nextRelic(s)).toBe(B.RELICS[1]);
    expect(G.canExplore(s)).toBe(false);
    gather(s, B.RELICS[1].disciples);
    expect(G.canExplore(s)).toBe(true);
  });

  it('층이 깊을수록 제자가 더 필요하고 시간도 더 걸린다', () => {
    for (let i = 1; i < B.RELICS.length; i++) {
      expect(B.RELICS[i].disciples).toBeGreaterThan(B.RELICS[i - 1].disciples);
      expect(B.RELICS[i].seconds).toBeGreaterThan(B.RELICS[i - 1].seconds);
    }
  });

  it('모두 탐험하면 더 보낼 곳이 없다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, 10_000);
    s.relics = B.RELICS.length;
    expect(G.nextRelic(s)).toBeNull();
    expect(G.canExplore(s)).toBe(false);
  });

  it('탐험과 유물은 환골탈태해도 남는다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[1].disciples);
    s.relics = 1;
    G.startExplore(s);
    s.lifeQi = 400 * B.BONE_QI_UNIT;
    G.rebirth(s);
    expect(s.relics).toBe(1);
    expect(s.exploring).toBe(true);
    expect(G.caveUnlocked(s)).toBe(true);
    G.advance(s, B.RELICS[1].seconds);
    expect(s.relics).toBe(2);
  });

  it('폐관하는 동안에도 탐험이 이어진다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[0].disciples);
    G.startExplore(s);
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, B.SECLUSION_SIM_LIMIT + B.RELICS[0].seconds, (e) => seen.push(e));
    expect(s.relics).toBe(1);
    expect(report.relics).toBe(1);
    expect(seen).toContainEqual({ type: 'relic', relic: 0 });
  });
});

describe('유물', () => {
  /** 그 종류의 첫 유물까지 가진 상태 */
  function withRelic(kind: B.RelicKind): { s: G.GameState; mult: number } {
    const s = at(B.STAGE_CAVE);
    s.skills = { mentalArt: 100, swordArt: 100, footwork: 100, bodyGuard: 100 };
    s.disciples = [50, 20, 10, 5];
    s.halls.escortAgency = 3;
    const index = B.RELICS.findIndex((r) => r.kind === kind);
    expect(index).toBeGreaterThanOrEqual(0);
    s.relics = index;
    return { s, mult: B.RELICS[index].mult };
  }

  it('내공 생산을 늘린다', () => {
    const { s, mult } = withRelic('qi');
    const before = G.qiRate(s);
    s.relics++;
    expect(G.qiRate(s)).toBeCloseTo(before * mult, 0);
  });

  it('은자 수입을 늘린다', () => {
    const { s, mult } = withRelic('silver');
    const before = G.silverRate(s);
    s.relics++;
    expect(G.silverRate(s)).toBeCloseTo(before * mult, 6);
  });

  it('영약의 효과 시간을 늘린다', () => {
    const { s, mult } = withRelic('elixirTime');
    s.relics++;
    s.silver = B.ELIXIR_COST;
    G.takeElixir(s);
    expect(s.elixir).toBe(B.ELIXIR_DURATION * mult);
  });

  it('무공의 효과를 늘린다', () => {
    const sword = withRelic('swordArt');
    const atk = G.heroStats(sword.s).atk;
    sword.s.relics++;
    expect(G.heroStats(sword.s).atk).toBeCloseTo(atk * sword.mult, 0);

    const guard = withRelic('bodyGuard');
    const hp = G.heroStats(guard.s).hp;
    guard.s.relics++;
    expect(G.heroStats(guard.s).hp).toBeGreaterThan(hp);

    const foot = withRelic('footwork');
    const spd = G.heroStats(foot.s).spd;
    foot.s.relics++;
    expect(G.heroStats(foot.s).spd - 1).toBeCloseTo((spd - 1) * foot.mult, 6);
  });

  it('환골탈태로 얻는 근골을 늘린다', () => {
    const { s, mult } = withRelic('bone');
    s.lifeQi = 10_000 * B.BONE_QI_UNIT;
    expect(G.rebirthGain(s)).toBe(100);
    s.relics++;
    expect(G.rebirthGain(s)).toBe(Math.floor(100 * mult));
  });

  it('유물과 탐험이 저장된다', () => {
    const s = at(B.STAGE_CAVE);
    gather(s, B.RELICS[2].disciples);
    s.relics = 2;
    G.startExplore(s);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('유물을 적기 전의 저장도 읽는다', () => {
    const old = at(B.STAGE_SECLUSION) as Partial<G.GameState>;
    delete old.relics;
    delete old.exploring;
    delete old.exploreLeft;
    const s = deserialize(JSON.stringify({ version: 2, state: old }))!;
    expect(s.relics).toBe(0);
    expect(s.exploring).toBe(false);
    expect(G.relicMult(s, 'qi')).toBe(1);
  });
});
