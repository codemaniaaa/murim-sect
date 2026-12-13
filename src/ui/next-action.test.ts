import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { importSave } from '../core/save';
import { guideContent } from './guide';
import { createForecast, duelHint, duelResult, returnAdvice } from './next-action';

function fixture(name: string): G.GameState {
  const saved = importSave(readFileSync(new URL(`../../tools/fixtures/journey/${name}.json`, import.meta.url), 'utf8'));
  if (!saved) throw new Error(`읽지 못한 진행 ${name}`);
  return saved;
}

function fight(s: G.GameState) {
  G.challenge(s);
  while (s.duel) {
    const end = G.tick(s).find((e) => e.type === 'duelEnd');
    if (end) return end;
  }
  throw new Error('비무를 시작하지 못했다');
}

describe('첫 호흡에서 첫 승리까지', () => {
  it('첫 구매 전에도 비용, 호흡 중의 생산과 강화 뒤 생산을 안다', () => {
    const s = fixture('start');
    const forecast = createForecast();
    expect(guideContent(0, s, forecast(s)).target).toBe('breath');
    G.boostBreath(s);
    expect(guideContent(1, s, forecast(s)).text).toContain('18');
    expect(guideContent(1, s, forecast(s)).text).toContain('2에서 4');
    // 0.2씩 90번 더한 값은 18보다 미세하게 작을 수 있어 다음 틱까지 본다.
    G.advance(s, 9 + B.TICK);
    G.buySkill(s, 'mentalArt');
    expect(G.qiRate(s)).toBe(4);
  });

  it.each([1, 7, 8])('검법 %i에서 실제 승패와 추천이 일치한다', (level) => {
    const s = fixture('first-duel');
    const forecast = createForecast();
    s.skills.swordArt = level;
    const before = structuredClone(s);
    const next = forecast(s);
    expect(s).toEqual(before);
    const guide = guideContent(3, s, next);
    expect(guide.target).toBe(level === 8 ? 'challenge' : 'buy-swordArt');
    if (level !== 8) expect(next.training).toMatchObject({ id: 'swordArt', target: 8, levels: 8 - level });
    const end = fight(s);
    expect(next.outcome).toBe(end.reason);
    expect(end.won).toBe(level === 8);
    const result = duelResult(s, end, forecast(s));
    expect(result).toContain(level === 8 ? '명성 +10 · 돌파 10/42' : '체력 소진 · 검법 8레벨');
  });

  it('첫 패배 직후부터 강화할 때마다 남은 비용과 목표를 다시 계산한다', () => {
    const s = fixture('defeat');
    const forecast = createForecast();
    expect(forecast(s).training?.levels).toBe(7);
    s.qi = 1e6;
    G.buySkill(s, 'swordArt', 6);
    expect(forecast(s).training?.cost).toBe(G.skillCost('swordArt', 7));
    G.buySkill(s, 'swordArt');
    expect(forecast(s).training).toBeNull();
    expect(forecast(s).outcome).toBe('win');
  });
});

describe('복귀 후 다음 한 수', () => {
  it('다시 오르는 중에 연속 돌파할 수 있으면 비용과 목적지만 안내한다', () => {
    const s = fixture('climb');
    const next = createForecast();
    const before = structuredClone(s);
    const advice = returnAdvice(s, next(s));
    expect(advice?.text).toContain('이류 초입까지 3단계');
    expect(advice?.action?.target).toBe('climb');
    expect(s).toEqual(before);
    s.qi = G.breakRequirement(s.stage)!.qi;
    expect(returnAdvice(s, next(s))?.action?.target).toBe('break');
  });

  function afterSeclusion(id: string) {
    const s = fixture(`return-before-${id}`);
    G.seclude(s, 42300);
    return s;
  }

  it.each([
    ['rebirth', '환골탈태 비교', '×231 → ×3,404'],
    ['summit', '등선 비교', '영근 15'],
    ['kalpa', '천겁 비교', '×1 → ×8.3'],
  ])('두 번씩 15분 접속한 진행에서 %s 비교만 제안한다', (id, label, gain) => {
    const s = afterSeclusion(id);
    const before = structuredClone(s);
    const advice = returnAdvice(s, createForecast()(s));
    expect(advice?.action).toEqual({ target: `${id}-row`, label, comparison: id });
    expect(advice?.text).toContain(gain);
    expect(s).toEqual(before);
  });

  it('한 번의 호흡으로 닿는 돌파와 이미 준비된 돌파를 환골탈태보다 먼저 보인다', () => {
    const s = afterSeclusion('rebirth');
    const next = createForecast();
    const target = () => returnAdvice(s, next(s))?.action?.target;
    const req = G.breakRequirement(s.stage)!;
    s.qi = req.qi - G.qiRate(s) * 10;
    expect(target()).toBe('breath');
    s.qi = req.qi;
    expect(target()).toBe('break');
    s.autoBreak = true;
    s.peak = B.STAGE_AUTOMATION;
    expect(target()).toBeUndefined();
  });

  it('대회 중이거나 배수가 충분히 오르지 않으면 환골탈태 비교를 권하지 않는다', () => {
    const s = afterSeclusion('rebirth');
    const next = createForecast();
    s.duel = { foe: 0, heroHp: 1, foeHp: 1, elapsed: 0, repeat: false, tour: true };
    expect(returnAdvice(s, next(s))?.action?.target).toBe('breath');
    s.duel = null;
    s.bone += G.rebirthGain(s) - 1;
    expect(G.canRebirth(s)).toBe(true);
    expect(returnAdvice(s, next(s))?.action?.comparison).toBeUndefined();
  });

  it('영천수 수급 중단, 자동 천겁, 선골 봉인, 선계의 문을 구별한다', () => {
    const s = afterSeclusion('kalpa');
    const next = createForecast();
    const target = () => returnAdvice(s, next(s))?.action?.target;
    expect(target()).toBe('kalpa-row');
    Object.assign(s, { springs: s.pills, baking: false, autoExplore: false, exploring: false });
    expect(target()).toBe('cave-entry');
    s.springs += 10;
    s.peak = B.STAGE_TRUE;
    s.autoKalpa = true;
    expect(target()).toBe('breath');
    s.autoKalpa = false;
    s.peak = B.STAGE_SEAL;
    s.seals = B.SEALS.findIndex(seal => seal.kind === 'sbone');
    s.sealing = true;
    expect(target()).toBe('breath');
    s.sealing = false;
    expect(target()).toBe('kalpa-row');
    s.trueAt = s.time;
    expect(target()).toBe('breath');
  });

  it('15분 플레이 후 11시간 45분을 비운 진행에서 94위 산적과 실제로 겨룬다', () => {
    const s = fixture('before-return');
    G.seclude(s, 42300);
    const fixed = fixture('return');
    expect(s.skills).toEqual(fixed.skills);
    expect(s.qi).toBeCloseTo(fixed.qi);
    expect(s.rank).toBe(6);
    expect(s.fame).toBe(145);
    expect(s.skills.bodyGuard).toBe(0);
    const forecast = createForecast();
    const next = forecast(s);
    expect(next.training).toMatchObject({ id: 'swordArt', target: 18, levels: 3, cost: 36734 });
    const advice = returnAdvice(s, next);
    expect(advice?.text).toContain('명성 61 부족');
    expect(advice?.text).toContain('94위 산적');
    expect(advice?.action?.target).toBe('buy-swordArt');
    G.buySkill(s, 'swordArt', 2);
    expect(G.canBeat(s, s.rank)).toBe(false);
    G.buySkill(s, 'swordArt');
    expect(returnAdvice(s, forecast(s))?.action?.target).toBe('challenge');
    expect(fight(s).won).toBe(true);
  });

  it('잔액이 바뀌면 부족분만 고쳐 적고, 돌파가 준비되면 먼저 보여 준다', () => {
    const s = fixture('return');
    const forecast = createForecast();
    const next = forecast(s);
    s.qi = 36730;
    expect(forecast(s)).toBe(next);
    expect(returnAdvice(s, next)?.text).toContain('내공 4 더 필요');
    s.fame = 206;
    expect(returnAdvice(s, next)?.action?.target).toBe('break');
    s.qi = 31000;
    expect(returnAdvice(s, next)?.text).toContain('내공 200 부족');
    expect(returnAdvice(s, next)?.action?.target).toBe('breath');
    G.boostBreath(s);
    expect(returnAdvice(s, next)?.action).toBeUndefined();
  });

  it('수련 전의 잠긴 도전, 반복전, 자동 비무·강화·돌파를 직접 하라고 하지 않는다', () => {
    const s = fixture('start');
    const forecast = createForecast();
    const target = () => returnAdvice(s, forecast(s))?.action?.target;
    expect(target()).toBe('buy-mentalArt');
    Object.assign(s, fixture('first-duel'));
    s.skills.swordArt = 8;
    s.peak = B.STAGE_AUTOMATION;
    G.setAutoDuel(s, true);
    expect(target()).toBeUndefined();
    G.challenge(s);
    s.duel!.repeat = true;
    expect(target()).toBeUndefined();
    s.duel = null;
    s.skills.swordArt = 1;
    s.autoUpgrade = true;
    expect(target()).toBeUndefined();
    s.autoBreak = true;
    s.qi = s.fame = 1e9;
    expect(target()).toBeUndefined();
  });

  it('가능한 단일 강화가 없으면 승리나 잠긴 무공의 효과를 약속하지 않는다', () => {
    const s = fixture('first-duel');
    s.rank = 60;
    const next = createForecast()(s);
    expect(next.training).toBeNull();
    expect(duelHint(next)).not.toMatch(/승리|호체공|신법/);
    expect(returnAdvice(s, next)?.action).toBeUndefined();
  });

  it('성장 단계별 기준 저장이 읽히고, 비동 파견의 제자 한 명 차이를 구분한다', () => {
    expect(fixture('peak').stage).toBe(B.STAGE_REBIRTH);
    const cave = fixture('cave-short');
    expect(G.canExplore(cave)).toBe(false);
    cave.disciples[0]++;
    expect(G.canExplore(cave)).toBe(true);
    expect(fixture('ascended').ascended).toBe(true);
    expect(G.stageName(fixture('kalpa').stage)).toBe('대승 숙련');
    const ending = fixture('ending');
    expect(G.trueSummitReached(ending)).toBe(true);
    expect(ending.seals).toBe(3);
    expect(returnAdvice(ending, createForecast()(ending))).toBeNull();
  });
});
