import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { createForecast } from './next-action';
import { boutAdvice, fameGoal, hpPercent, ladderSummary, rankRoad, resultText } from './duel-view';

function ready(sword = 1) {
  const s = G.createState();
  s.skills.mentalArt = B.SWORD_UNLOCK_LEVEL;
  s.skills.swordArt = sword;
  return s;
}

describe('주인공 책갈피의 서열', () => {
  it('비무첩에서도 백 명을 기준으로 세고 연승은 현재 상대부터 계산한다', () => {
    const s = ready();
    expect(ladderSummary(s)).toEqual({ title: '강호 서열', detail: '0 / 100명 격파' });
    s.skills.swordArt = 8;
    expect(ladderSummary(s).detail).toBe('0 / 100명 격파 · 100위까지 승리 예상');
    s.rank = B.LADDER_FOE_COUNT;
    expect(ladderSummary(s).detail).toBe('95 / 100명 격파 · 생사경 대성에 천하오절 등장');
    s.stage = B.STAGE_FINAL_FIVE;
    s.rank = B.FOE_COUNT - 1;
    expect(ladderSummary(s).detail).toContain('마지막 상대');
    s.ascended = true;
    s.stage = B.IMMORTAL_STAGE;
    s.rank = B.IMMORTAL_FOE;
    expect(ladderSummary(s)).toMatchObject({ title: '선방', detail: expect.stringContaining('0 / 108명 격파') });
  });
  it.each([
    [0, null, '100위까지 1명'],
    [1, 100, '75위까지 25명'],
    [25, 76, '75위까지 1명'],
    [26, 75, '50위까지 25명'],
    [99, 2, '1위까지 1명'],
    [100, 1, '천하제일'],
  ] as const)('강호에서 %i명을 꺾었을 때 다음 고지까지 남은 수를 센다', (rank, reached, detail) => {
    const s = ready();
    s.rank = rank;
    s.stage = B.STAGE_FINAL_FIVE;
    expect(rankRoad(s)).toMatchObject({ marks: [100, 75, 50, 25, 1], won: rank, reached, detail });
  });

  it('95승 뒤에는 천하오절의 등장 조건과 실제 격파를 구별한다', () => {
    const s = ready();
    s.rank = B.LADDER_FOE_COUNT;
    const forecast = createForecast();
    expect(rankRoad(s).detail).toContain(G.stageName(B.STAGE_FINAL_FIVE));
    expect(boutAdvice(s, forecast(s)).state).toBe('locked');
    s.stage = B.STAGE_FINAL_FIVE;
    expect(rankRoad(s).detail).toBe('1위까지 5명');
    expect(boutAdvice(s, forecast(s)).state).toBe('loss');
  });

  it('선방은 강호를 제외하고 108위부터 새로 센다', () => {
    const s = ready();
    s.ascended = true;
    s.stage = B.IMMORTAL_STAGE;
    s.rank = B.IMMORTAL_FOE;
    expect(rankRoad(s)).toMatchObject({ won: 0, marks: [108, 81, 54, 27, 1], detail: '108위까지 1명' });
    s.rank = G.foeLimit(s);
    expect(rankRoad(s)).toMatchObject({ won: 108, reached: 1, detail: '선방 1위 격파' });
    expect(ladderSummary(s).detail).toBe('108 / 108명 격파 · 선방 1위 격파');
    expect(boutAdvice(s, createForecast()(s))).toMatchObject({ state: 'won', target: null });
  });
});

describe('비무의 예상과 실제 결과', () => {
  it('지급된 명성을 두 번 더하지 않고 마지막 경지에서는 목표를 거둔다', () => {
    const s = ready();
    s.fame = 10;
    expect(fameGoal(s)).toBe('돌파까지 명성 32');
    s.fame = 42;
    expect(fameGoal(s)).toBe('돌파 명성 충족');
    s.stage = B.STAGE_COUNT - 1;
    expect(fameGoal(s)).toBe('');
    s.stage = B.IMMORTAL_STAGE_END;
    expect(fameGoal(s)).toBe('');
  });

  it.each([1, 8])('검법 %i일 때 판정과 예상 시간이 실제 비무와 같다', (level) => {
    const s = ready(level);
    const forecast = createForecast()(s);
    const advice = boutAdvice(s, forecast);
    expect(advice.heading).toContain(`${forecast.bout!.seconds.toFixed(1)}초`);
    expect(advice.target).toBe(level === 1 ? 'swordArt' : null);
    expect(advice.detail).toContain(level === 1 ? '검법 8레벨' : '명성 32 부족');
    G.challenge(s);
    for (let ticks = 1; ticks <= B.DUEL_TIME_LIMIT / B.TICK + 1; ticks++) {
      const end = G.tick(s).find(e => e.type === 'duelEnd');
      if (!end) continue;
      expect(forecast.bout!.outcome).toBe(end.reason);
      expect(forecast.bout!.seconds).toBeCloseTo(ticks * B.TICK);
      expect(resultText(end)).toMatchObject({ name: '100위 산적', detail: level === 1 ? '체력 소진' : '명성 +10' });
      expect(resultText({ ...end, repeat: true })).toBeNull();
      return;
    }
    throw new Error('제한 시간 안에 판정이 없었다');
  });

  it('추천 강화에 쓸 잔액과 승리 뒤 돌파 조건은 같은 예측에서도 새로 읽는다', () => {
    const s = ready();
    const forecast = createForecast();
    const first = forecast(s);
    expect(boutAdvice(s, first).detail).toContain('부족');
    s.qi = first.training!.cost;
    expect(forecast(s)).toBe(first);
    expect(boutAdvice(s, first).detail).toContain('필요 내공');
    s.skills.swordArt = 8;
    s.fame = 32;
    expect(boutAdvice(s, forecast(s)).detail).toContain('명성 충족');
  });

  it('정규전 중에는 남은 시간과 체력만 보여 준다. 반복과 대회는 제외한다', () => {
    const s = ready();
    const forecast = createForecast()(s);
    G.challenge(s);
    const d = s.duel!;
    d.elapsed = B.DUEL_TIME_LIMIT - 0.1;
    d.heroHp *= 0.5;
    d.foeHp = 0.01;
    expect(boutAdvice(s, forecast)).toMatchObject({
      state: 'live', heading: '비무 중 · 0.1초 남음', detail: '내 체력 50% · 상대 체력 1%', target: null,
    });
    d.repeat = true;
    expect(boutAdvice(s, forecast).state).toBe('loss');
    d.repeat = false;
    d.tour = true;
    expect(boutAdvice(s, forecast).state).toBe('loss');
  });

  it('초과 피해와 보너스 체력을 0~100%로 제한하고 시간 초과는 따로 알린다', () => {
    expect([hpPercent(-1, 10), hpPercent(11, 10), hpPercent(3, 0)]).toEqual([0, 100, 0]);
    expect(resultText({ type: 'duelEnd', foe: 0, won: false, repeat: false, reason: 'timeout', fame: 0 }))
      .toMatchObject({ seal: '패', detail: '시간 초과' });
  });
});
