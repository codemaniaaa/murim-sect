import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { formatDuration, formatNumber } from './format';

/** 내공을 넉넉히 쥐여 준 상태 */
function rich(): G.GameState {
  const s = G.createState();
  s.qi = 1e30;
  return s;
}

describe('무공', () => {
  it('효과는 레벨에 비례하고 마일스톤마다 2배가 된다', () => {
    expect(G.skillEffect(1)).toBe(1);
    expect(G.skillEffect(9)).toBe(9);
    expect(G.skillEffect(10)).toBe(20);
    expect(G.skillEffect(25)).toBe(100);
    expect(G.skillEffect(50)).toBe(400);
  });

  it('비용은 레벨마다 1.15배로 는다', () => {
    const a = G.skillCost('swordArt', 20);
    const b = G.skillCost('swordArt', 21);
    expect(b / a).toBeCloseTo(B.COST_GROWTH, 2);
  });

  it('가진 내공만큼만 산다', () => {
    const s = G.createState();
    s.qi = G.skillCost('mentalArt', 1) + G.skillCost('mentalArt', 2) + 1;
    G.buySkill(s, 'mentalArt', Infinity);
    expect(s.skills.mentalArt).toBe(3);
    expect(s.qi).toBeCloseTo(1, 6);
  });

  it('잠긴 무공은 살 수 없다', () => {
    const s = rich();
    G.buySkill(s, 'footwork', 5);
    expect(s.skills.footwork).toBe(0);
  });

  it('심법이 정해진 레벨에 이르면 검법과 비무가 열린다', () => {
    const s = rich();
    const events = G.buySkill(s, 'mentalArt', B.SWORD_UNLOCK_LEVEL - 1);
    expect(s.skills.swordArt).toBe(1);
    expect(events).toContainEqual({ type: 'unlock', what: 'duel' });
    expect(events).toContainEqual({ type: 'milestone', skill: 'mentalArt', level: 10, form: B.FORMS.mentalArt[0], first: true });
  });
});

describe('경지', () => {
  it('내공과 명성이 모두 차야 돌파한다', () => {
    const s = rich();
    expect(G.canBreakthrough(s)).toBe(false);
    s.fame = G.breakRequirement(0)!.fame;
    expect(G.canBreakthrough(s)).toBe(true);
  });

  it('돌파하면 내공을 쓰고 기능이 차례로 열린다', () => {
    const s = G.createState();
    s.fame = 1e30;
    s.qi = G.breakRequirement(0)!.qi + 5;
    G.breakthrough(s);
    expect(s.stage).toBe(1);
    expect(s.qi).toBeCloseTo(5, 6);
    expect(s.skills.footwork).toBe(1);
    s.qi = 1e30;
    G.breakthrough(s);
    expect(s.skills.bodyGuard).toBe(1);
    expect(s.autoDuel).toBe(false);
    G.breakthrough(s);
    expect(G.stageName(s.stage)).toBe('이류 초입');
    expect(s.autoDuel).toBe(true);
  });

  it('마지막 단계에서는 더 돌파하지 못한다', () => {
    const s = rich();
    s.fame = 1e30;
    s.qi = 1e200;
    s.fame = 1e200;
    for (let i = 0; i < B.STAGE_COUNT + 2; i++) G.breakthrough(s);
    expect(s.stage).toBe(B.STAGE_COUNT - 1);
    expect(G.breakRequirement(s.stage)).toBeNull();
  });

  it('돌파에 드는 내공과 명성은 단계마다 늘어난다', () => {
    for (let stage = 1; stage < B.STAGE_COUNT - 1; stage++) {
      const prev = G.breakRequirement(stage - 1)!;
      const next = G.breakRequirement(stage)!;
      expect(next.qi).toBeGreaterThan(prev.qi);
      expect(next.fame).toBeGreaterThan(prev.fame);
    }
  });
});

describe('비무', () => {
  it('상대는 서열이 오를수록 강해진다', () => {
    const power = (foe: number) => {
      const f = G.foeStats(foe);
      return f.hp * f.atk * f.spd;
    };
    for (let foe = 1; foe < B.FOE_COUNT; foe++) expect(power(foe)).toBeGreaterThan(power(foe - 1));
  });

  it('기준 성장의 주인공은 그 소단계의 상대를 모두 이긴다', () => {
    // 천하오절은 기준 성장만으로는 못 이긴다. 따로 시험한다
    for (let foe = 0; foe < B.LADDER_FOE_COUNT; foe++) {
      const stage = G.foeStage(foe);
      const s = G.createState();
      s.stage = stage;
      const ref = B.REFERENCE_LEVELS[stage];
      s.skills.swordArt = ref.swordArt;
      s.skills.footwork = ref.footwork;
      s.skills.bodyGuard = ref.bodyGuard;
      s.weapon = ref.weapon ?? 0;
      expect(G.forecast(s, foe)).toBe('win');
    }
  });

  it('예측과 실제 결과가 같다', () => {
    for (const sword of [1, 6, 12, 30]) {
      for (let foe = 0; foe < 6; foe++) {
        const s = G.createState();
        s.skills.swordArt = sword;
        s.rank = foe;
        const expected = G.forecast(s, foe);
        G.challenge(s);
        let result: G.GameEvent | undefined;
        for (let i = 0; i < 1000 && !result; i++) result = G.tick(s).find((e) => e.type === 'duelEnd');
        expect(result).toBeDefined();
        if (result && result.type === 'duelEnd') expect(result.reason).toBe(expected);
      }
    }
  });

  it('처음 이기면 명성을 얻고 서열이 오른다', () => {
    const s = G.createState();
    s.skills.swordArt = 30;
    G.challenge(s);
    G.advance(s, 30);
    expect(s.rank).toBe(1);
    expect(s.fame).toBe(G.fameReward(0));
  });

  it('자동 진행은 이길 수 없으면 꺾은 상대를 반복하고, 강해지면 다음 상대에게 도전한다', () => {
    const s = G.createState();
    s.stage = B.STAGE_AUTO_DUEL;
    s.peak = B.STAGE_AUTO_DUEL;
    s.autoDuel = true;
    s.skills.swordArt = 1;
    s.rank = 10;
    const seen: G.GameEvent[] = [];
    G.advance(s, 60, (e) => seen.push(e));
    const starts = seen.filter((e) => e.type === 'duelStart');
    expect(starts.length).toBeGreaterThan(0);
    // 꺾은 상대 가운데 절초 없이 이길 수 있는 가장 강한 상대를 되풀이하고, 그 판은 이긴다
    const again = G.repeatFoe(s);
    expect(again).toBeGreaterThanOrEqual(0);
    expect(again).toBeLessThanOrEqual(9);
    expect(starts.every((e) => e.type === 'duelStart' && e.repeat && e.foe === again)).toBe(true);
    expect(seen.filter((e) => e.type === 'duelEnd').every((e) => e.type === 'duelEnd' && e.won)).toBe(true);

    const ref = B.REFERENCE_LEVELS[B.STAGE_AUTO_DUEL];
    s.skills.swordArt = ref.swordArt;
    s.skills.footwork = ref.footwork;
    s.skills.bodyGuard = ref.bodyGuard;
    const after: G.GameEvent[] = [];
    G.advance(s, 60, (e) => after.push(e));
    expect(after.some((e) => e.type === 'duelStart' && !e.repeat && e.foe === 10)).toBe(true);
    expect(s.rank).toBeGreaterThan(10);
  });
});

describe('진행', () => {
  it('같은 입력이면 같은 결과가 나온다', () => {
    const play = () => {
      const s = G.createState();
      for (let i = 0; i < 6000; i++) {
        if (i % 50 === 0) {
          G.boostBreath(s);
          G.buySkill(s, 'mentalArt', 1);
          G.buySkill(s, 'swordArt', 1);
          G.challenge(s);
          G.breakthrough(s);
        }
        G.tick(s);
      }
      return JSON.stringify(s);
    };
    expect(play()).toBe(play());
  });

  it('호흡 가속은 정해진 시간 동안 내공 생산을 늘린다', () => {
    const s = G.createState();
    const base = G.qiRate(s);
    G.boostBreath(s);
    expect(G.qiRate(s)).toBe(base * B.BREATH_MULT);
    G.advance(s, B.BREATH_DURATION + 1);
    expect(G.qiRate(s)).toBe(base);
  });
});

describe('표기', () => {
  it('큰 수를 한국어 단위로 적는다', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(12.34)).toBe('12.3');
    expect(formatNumber(9999)).toBe('9,999');
    expect(formatNumber(12345)).toBe('1.23만');
    expect(formatNumber(123456)).toBe('12.3만');
    expect(formatNumber(12345678)).toBe('1,234만');
    expect(formatNumber(320000000)).toBe('3.20억');
    expect(formatNumber(1.5e12)).toBe('1.50조');
  });

  it('시간을 읽기 쉽게 적는다', () => {
    expect(formatDuration(45)).toBe('45초');
    expect(formatDuration(150)).toBe('2분 30초');
    expect(formatDuration(3700)).toBe('1시간 1분');
  });
});
