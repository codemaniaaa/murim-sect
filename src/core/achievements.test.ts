import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

describe('업적, 강호 칭호, 희귀 기연', () => {
  it('갓 시작한 진행에는 업적이 없고 배수는 1이다', () => {
    const s = G.createState();
    expect(s.achievements).toEqual([]);
    expect(G.achievementMult(s)).toBe(1);
    expect(G.equippedTitle(s)).toBeNull();
  });

  it('조건을 만족한 뒤 틱이 돌면 업적이 열리고, 수령하면 배수가 붙으며 칭호를 장착·해제할 수 있다', () => {
    const s = G.createState();
    s.peak = 1;
    const events = G.tick(s);
    expect(events).toContainEqual({ type: 'achievement', id: 'first-break' });
    expect(s.achievements).toContain('first-break');
    expect(G.unclaimedAchievementCount(s)).toBe(1);
    expect(G.achievementMult(s)).toBe(1);

    expect(G.claimAchievement(s, 'first-break')).toBe(true);
    expect(G.unclaimedAchievementCount(s)).toBe(0);
    expect(G.achievementMult(s)).toBeCloseTo(1 + B.ACHIEVEMENT_BONUS, 9);

    expect(G.equipTitle(s, 'summit')).toBe(false);
    expect(G.equipTitle(s, 'first-break')).toBe(true);
    expect(G.equippedTitle(s)?.title).toBe('초출강호');
    expect(G.equipTitle(s, '')).toBe(true);
    expect(G.equippedTitle(s)).toBeNull();
  });

  it('업적 필드가 없는 구버전 저장을 불러오면 이미 이룬 업적이 자동 소급되어 바로 수령할 수 있다', () => {
    const s = G.createState();
    s.peak = B.STAGE_REBIRTH;
    s.rebirths = 2;
    s.disciples[0] = 120;
    s.rank = 50;
    const raw = JSON.parse(serialize(s));
    delete raw.state.achievements;
    delete raw.state.claimedAchievements;
    delete raw.state.codexClaimed;
    delete raw.state.title;
    delete raw.state.fortunesTaken;
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded).not.toBeNull();
    expect(loaded!.achievements).toContain('first-break');
    expect(loaded!.achievements).toContain('rebirth-first');
    expect(loaded!.achievements).toContain('sect-hundred');
    expect(G.claimAllAchievements(loaded!)).toBe(loaded!.achievements.length);
    expect(G.achievementMult(loaded!)).toBeGreaterThan(1);
  });

  it('희귀 기연(奇)을 잡으면 2배 보상과 60초 수련 가속을 얻고 생산의 셈에 반영된다', () => {
    const s = G.createState();
    s.stage = B.STAGE_FORTUNE;
    s.peak = B.STAGE_FORTUNE;
    s.fortuneActive = true;
    s.fortuneRare = true;
    s.fortuneTimer = 10;
    const base = G.baseQiRate(s);
    const events = G.takeFortune(s);
    expect(events).toEqual([
      { type: 'fortune', phase: 'taken', qi: base * B.FORTUNE_REWARD_SECONDS * B.FORTUNE_RARE_REWARD_MULT, rare: true },
    ]);
    expect(s.fortuneBoost).toBe(B.FORTUNE_BOOST_DURATION);
    expect(s.fortunesTaken).toBe(1);
    expect(G.qiRate(s)).toBeCloseTo(base * B.FORTUNE_BOOST_MULT, 9);
    const breakdown = G.qiBreakdown(s);
    const product = breakdown.factors.reduce((v, f) => v * f.mult, breakdown.base);
    expect(product / G.qiRate(s)).toBeCloseTo(1, 9);
    expect(breakdown.factors.map((f) => f.label)).toContain('기연 가속');
  });
});
