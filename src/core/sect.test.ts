import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize, SAVE_VERSION } from './save';

/** 정해진 단계까지 올린 상태 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e30;
  while (s.stage < stage) {
    s.qi = 1e30;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  return s;
}

describe('기연', () => {
  it('이류 숙련에서 열리고 곧 첫 기연이 나타난다', () => {
    const s = at(B.STAGE_FORTUNE - 1);
    expect(G.fortuneUnlocked(s)).toBe(false);
    s.qi = 1e30;
    s.fame = 1e30;
    expect(G.breakthrough(s)).toContainEqual({ type: 'unlock', what: 'fortune' });
    const seen: G.GameEvent[] = [];
    G.advance(s, B.FORTUNE_FIRST_DELAY + 1, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'fortune', phase: 'appear' });
    expect(s.fortuneActive).toBe(true);
  });

  it('잡으면 생산량의 정해진 초만큼 내공을 받는다', () => {
    const s = at(B.STAGE_FORTUNE);
    G.advance(s, B.FORTUNE_FIRST_DELAY + 1);
    const before = s.qi;
    const reward = G.fortuneReward(s);
    const events = G.takeFortune(s);
    expect(events).toEqual([{ type: 'fortune', phase: 'taken', qi: reward }]);
    expect(s.qi - before).toBeCloseTo(G.baseQiRate(s) * B.FORTUNE_REWARD_SECONDS, 6);
    expect(s.fortuneActive).toBe(false);
    expect(G.takeFortune(s)).toEqual([]);
  });

  it('잡지 않으면 사라지고, 정해진 범위의 시간이 지나 다시 나타난다', () => {
    const s = at(B.STAGE_FORTUNE);
    const times: number[] = [];
    G.advance(s, 1200, (e) => {
      if (e.type === 'fortune' && e.phase === 'appear') times.push(s.time);
    });
    expect(times.length).toBeGreaterThan(4);
    for (let i = 1; i < times.length; i++) {
      const gap = times[i] - times[i - 1] - B.FORTUNE_STAY;
      expect(gap).toBeGreaterThanOrEqual(B.FORTUNE_INTERVAL_MIN - 0.2);
      expect(gap).toBeLessThanOrEqual(B.FORTUNE_INTERVAL_MAX + 0.2);
    }
  });

  it('난수를 써도 같은 입력이면 같은 결과가 나온다', () => {
    const play = () => {
      const s = at(B.STAGE_FORTUNE);
      for (let i = 0; i < 9000; i++) {
        if (i % 70 === 0) G.takeFortune(s);
        G.tick(s);
      }
      return JSON.stringify(s);
    };
    expect(play()).toBe(play());
  });
});

describe('문파', () => {
  it('일류 초입에 첫 제자가 찾아오고 은자를 벌어 온다', () => {
    const s = at(B.STAGE_SECT);
    expect(s.disciples[0]).toBe(1);
    expect(G.silverRate(s)).toBe(B.DISCIPLE_TIERS[0].income);
    G.advance(s, 10);
    expect(s.silver).toBeCloseTo(10 * B.DISCIPLE_TIERS[0].income, 6);
  });

  it('제자가 늘면 내공 생산 배수가 오른다', () => {
    const s = at(B.STAGE_SECT);
    const before = G.baseQiRate(s);
    s.silver = 1e9;
    G.recruit(s, 0, 9);
    expect(s.disciples[0]).toBe(10);
    expect(G.sectMult(s)).toBeCloseTo(1 + 10 * B.DISCIPLE_TIERS[0].bonus, 9);
    expect(G.baseQiRate(s)).toBeGreaterThan(before);
  });

  it('아래 계층이 모여야 다음 계층이 열린다', () => {
    const s = at(B.STAGE_SECT);
    s.silver = 1e9;
    expect(G.tierUnlocked(s, 1)).toBe(false);
    expect(G.recruit(s, 1, 1)).toEqual([]);
    const events = G.recruit(s, 0, B.DISCIPLE_TIERS[1].unlockAt - 1);
    expect(events).toContainEqual({ type: 'tierUnlock', tier: 1 });
    expect(G.recruit(s, 1, 1)).toContainEqual({ type: 'recruit', tier: 1, count: 1 });
  });

  it('은자가 모자라면 들이지 못한다', () => {
    const s = at(B.STAGE_SECT);
    s.silver = G.discipleCost(0, 1) - 1;
    expect(G.recruit(s, 0, 1)).toEqual([]);
    expect(s.disciples[0]).toBe(1);
  });

  it('대리 강화는 충분히 싼 무공만 올린다', () => {
    const s = at(B.STAGE_SECT);
    expect(s.autoUpgrade).toBe(true);
    const levels = () => B.SKILL_ORDER.map((id) => s.skills[id]).join(',');
    // 가장 싼 무공도 기준 비율보다 비싸면 그대로 둔다
    s.skills.mentalArt = 120;
    s.skills.swordArt = 120;
    s.skills.footwork = 120;
    s.skills.bodyGuard = 120;
    s.qi = 0;
    const before = levels();
    G.advance(s, 3);
    expect(levels()).toBe(before);
    // 넉넉해지면 가장 싼 것부터 올린다
    s.skills.mentalArt = 1;
    s.qi = 1e6;
    G.advance(s, 3);
    expect(s.skills.mentalArt).toBeGreaterThan(1);
    // 끄면 멈춘다
    G.setAutoUpgrade(s, false);
    const off = levels();
    s.qi = 1e30;
    G.advance(s, 3);
    expect(levels()).toBe(off);
  });

  it('명성이 모자라 다음 상대를 못 이길 때는 전투 무공을 더 넉넉한 비율까지 올린다', () => {
    const s = at(B.STAGE_SECT);
    s.autoDuel = false;
    s.autoBreak = false;
    s.fame = 0;
    s.rank = B.BREAK_RANK_TARGET[B.STAGE_SECT] - 1;
    // 다음 상대를 못 이기도록 전투 무공을 낮게 두고, 심법은 일반 비율(3%) 밖으로 둔다
    s.skills = { mentalArt: 100, swordArt: 10, footwork: 10, bodyGuard: 10 };
    expect(G.canBeat(s, s.rank)).toBe(false);
    const combatCost = G.skillCost('swordArt', 10);
    // 일반 비율(3%)보다는 비싸고 전투 허용 비율(20%)보다는 싼 내공을 준다
    s.qi = combatCost / ((B.AUTO_UPGRADE_QI_RATIO + B.AUTO_UPGRADE_COMBAT_RATIO) / 2);
    G.advance(s, 1.5);
    expect(s.skills.swordArt + s.skills.footwork + s.skills.bodyGuard).toBeGreaterThan(30);
    expect(s.skills.mentalArt).toBe(100);
  });
});

describe('병기', () => {
  it('일류 숙련에서 열리고 은자로 벼린다', () => {
    const s = at(B.STAGE_WEAPON - 1);
    s.silver = 1e9;
    expect(G.forgeWeapon(s)).toEqual([]);
    s.qi = 1e30;
    s.fame = 1e30;
    G.breakthrough(s);
    const atk = G.heroStats(s).atk;
    s.silver = B.WEAPONS[1].cost;
    expect(G.forgeWeapon(s)).toEqual([{ type: 'forge', weapon: 1 }]);
    expect(s.silver).toBe(0);
    expect(G.heroStats(s).atk).toBeCloseTo(atk * B.WEAPONS[1].mult, 6);
  });

  it('가장 높은 등급 뒤에는 더 벼리지 못한다', () => {
    const s = at(B.STAGE_WEAPON);
    s.silver = 1e30;
    for (let i = 0; i < 10; i++) G.forgeWeapon(s);
    expect(s.weapon).toBe(B.WEAPONS.length - 1);
    expect(G.nextWeapon(s)).toBeNull();
  });
});

describe('저장', () => {
  it('저장했다가 읽으면 같은 상태가 된다', () => {
    const s = at(B.STAGE_WEAPON);
    s.silver = 1234;
    G.advance(s, 77);
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('읽을 수 없거나 버전이 다른 저장은 버린다', () => {
    expect(deserialize(null)).toBeNull();
    expect(deserialize('깨진 글자')).toBeNull();
    // 프로토타입 때의 임시 저장과 더 새로운 판의 저장은 읽지 않는다
    expect(deserialize(JSON.stringify({ version: 1, state: G.createState() }))).toBeNull();
    expect(deserialize(JSON.stringify({ version: SAVE_VERSION + 1, state: G.createState() }))).toBeNull();
  });

  it('빠진 값은 기본값으로 채운다', () => {
    const partial = JSON.stringify({ version: SAVE_VERSION, state: { qi: 5, time: 9, skills: { mentalArt: 7 } } });
    const s = deserialize(partial)!;
    expect(s.qi).toBe(5);
    expect(s.skills.mentalArt).toBe(7);
    expect(s.skills.swordArt).toBe(0);
    expect(s.disciples).toEqual(B.DISCIPLE_TIERS.map(() => 0));
  });
});
