/**
 * 폐관 수련의 계산이 같은 시간을 실제로 돌린 것과 맞는지 본다.
 * 구간으로 나눠 셈한 결과와 틱으로 돌린 결과를 나란히 놓고 견준다.
 */
import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';

function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < stage) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  return s;
}

/** 절정 숙련. 자동 비무와 대리 강화만 돈다 */
function mid(): G.GameState {
  const s = at(B.STAGE_ESCORT);
  s.skills = { mentalArt: 90, swordArt: 80, footwork: 80, bodyGuard: 80 };
  s.weapon = 2;
  s.disciples = [20, 12, 5, 0];
  s.rank = 36;
  s.fame = G.fameUpTo(36);
  s.autoDuel = true;
  s.autoUpgrade = true;
  return s;
}

/** 그 경지까지 올라 본 뒤 막 환골탈태한 몸. 열린 자동화가 모두 켜져 있다 */
function reborn(stage: number, bone: number): G.GameState {
  const s = at(stage);
  s.lifeQi = 1e30;
  G.rebirth(s);
  s.bone = bone;
  s.pastQi = bone * bone * B.BONE_QI_UNIT;
  s.weapon = 3;
  s.disciples = [120, 103, 85, 67];
  s.halls.trainingGround = 19;
  s.halls.escortAgency = 16;
  s.manuals = B.MANUALS.length;
  s.relics = B.RELICS.length;
  s.springs = 5;
  s.rivals = 4;
  s.tourBest = 80;
  s.autoDuel = true;
  s.autoUpgrade = true;
  return s;
}

/** 틱으로 돌린 것(a)과 구간으로 셈한 것(b)이 가까운가 */
function expectClose(a: G.GameState, b: G.GameState): void {
  expect(b.stage).toBe(a.stage);
  expect(Math.abs(b.rank - a.rank)).toBeLessThanOrEqual(1);
  for (const id of B.SKILL_ORDER) expect(Math.abs(b.skills[id] - a.skills[id])).toBeLessThanOrEqual(2);
  expect(b.meridians).toBe(a.meridians);
  expect(Math.abs(b.tourBest - a.tourBest)).toBeLessThanOrEqual(1);
  expect(Math.abs(b.springs - a.springs)).toBeLessThanOrEqual(1);
  expect(b.rivals).toBe(a.rivals);
  expect(b.manuals).toBe(a.manuals);
  // 내공과 명성은 한 할 안에서, 은자는 백에 둘 안에서 맞는다
  expect(b.lifeQi / a.lifeQi).toBeGreaterThan(0.9);
  expect(b.lifeQi / a.lifeQi).toBeLessThan(1.1);
  expect(b.fame / a.fame).toBeGreaterThan(0.9);
  expect(b.fame / a.fame).toBeLessThan(1.1);
  expect(b.silver / a.silver).toBeGreaterThan(0.98);
  expect(b.silver / a.silver).toBeLessThan(1.02);
  expect(b.time).toBeCloseTo(a.time, 3);
}

describe('폐관 수련의 계산은 실제로 돌린 것과 맞는다', () => {
  const HOURS = 2 * 3_600;

  it('자동 비무와 대리 강화만 도는 때', () => {
    const a = mid();
    const b = mid();
    G.advance(a, HOURS);
    // 틱으로 돌리는 앞부분 없이 처음부터 구간으로 셈한다
    G.seclude(b, HOURS, undefined, 0);
    expectClose(a, b);
    expect(b.skills.mentalArt).toBeGreaterThan(90);
  });

  it('자동 돌파로 삼류부터 다시 오르는 때', () => {
    const a = reborn(B.STAGE_AUTOMATION, 3e9);
    const b = reborn(B.STAGE_AUTOMATION, 3e9);
    G.advance(a, HOURS);
    const report = G.seclude(b, HOURS, undefined, 0);
    expectClose(a, b);
    expect(b.stage).toBeGreaterThan(B.STAGE_REBIRTH);
    expect(report.stageBefore).toBe(0);
    expect(report.stageAfter).toBe(b.stage);
    expect(report.foes).toBe(b.rank);
  });

  it('자동 타통과 자동 출전, 탐험과 출정까지 모두 도는 때', () => {
    const a = reborn(B.STAGE_LAST, 1e14);
    const b = reborn(B.STAGE_LAST, 1e14);
    G.advance(a, HOURS);
    const report = G.seclude(b, HOURS, undefined, 0);
    expectClose(a, b);
    expect(b.meridians).toBe(B.MERIDIANS.length + 1);
    expect(report.tourAfter).toBeGreaterThan(report.tourBefore);
    expect(report.springs).toBeGreaterThan(0);
  });
});

describe('폐관 수련', () => {
  it('비무를 시작한 틱에는 명성을 받지 않고, 다음 구간에서 같은 상대와 이어 겨룬다', () => {
    const online = mid();
    const offline = structuredClone(online);
    G.advance(online, B.TICK);
    G.seclude(offline, B.TICK, undefined, 0);
    expect(offline.duel).toEqual(online.duel);
    expect(offline.rank).toBe(36);
    expect(offline.fame).toBe(online.fame);
    for (let i = 0; i < 300 && online.rank === 36; i++) {
      G.advance(online, B.TICK);
      G.seclude(offline, B.TICK, undefined, 0);
    }
    expect(online.rank).toBe(37);
    expect(offline.rank).toBe(online.rank);
    expect(offline.fame).toBe(online.fame);
    expect(offline.rest).toBe(online.rest);
  });

  it('초식을 깨치지 않은 구매도 다음 자동 강화까지 이어진다', () => {
    const online = mid();
    online.autoDuel = false;
    online.qi = 1e30;
    for (const id of B.SKILL_ORDER) online.skills[id] = 101;
    const offline = structuredClone(online);
    G.advance(online, 10);
    G.seclude(offline, 10, undefined, 0);
    expect(offline.skills).toEqual(online.skills);
    expect(Object.values(offline.skills).reduce((a, b) => a + b)).toBeGreaterThan(414);
  });

  it('깊은 폐관의 복귀 휴식은 코어만 실행해도 적용된다', () => {
    const state = G.createState();
    G.seclude(state, B.SECLUSION_DEEP_AFTER + 1);
    expect(state.rest).toBe(B.SECLUSION_RETURN_REST);
  });

  it('깊은 폐관에 들기 전까지는 틱으로 돌린 것과 한 치도 다르지 않다', () => {
    const a = reborn(B.STAGE_AUTOMATION, 3e9);
    const b = structuredClone(a);
    G.advance(a, B.SECLUSION_SIM_LIMIT);
    G.seclude(b, B.SECLUSION_SIM_LIMIT);
    expect(b).toEqual(a);
  });

  it('구간의 수는 정해져 있어서 한 달을 비워도 곧바로 셈한다', () => {
    const s = reborn(B.STAGE_LAST, 1e14);
    const started = Date.now();
    const report = G.seclude(s, 30 * 24 * 3_600);
    expect(Date.now() - started).toBeLessThan(3_000);
    expect(report.seconds).toBe(30 * 24 * 3_600);
    expect(Number.isFinite(s.qi)).toBe(true);
    // 환골탈태는 손으로 하는 일이라 이번 생의 끝에서 멈춘다
    expect(s.rebirths).toBe(1);
  });

  it('자동 진행을 꺼 두면 비무도 대리 강화도 돌지 않는다', () => {
    const s = mid();
    s.autoDuel = false;
    s.autoUpgrade = false;
    const report = G.seclude(s, 8 * 3_600);
    expect(report.foes).toBe(0);
    expect(report.levels).toBe(0);
    expect(s.skills.mentalArt).toBe(90);
  });

  it('더 꺾을 상대가 없으면 꺾은 상대를 되풀이해 명성을 모은다', () => {
    const s = mid();
    s.autoUpgrade = false;
    // 꺾은 상대는 이기고 다음 상대는 못 이기는 데까지 검법을 낮춘다
    while (G.canBeat(s, s.rank)) s.skills.swordArt--;
    expect(G.canBeat(s, s.rank - 1)).toBe(true);
    const fame = s.fame;
    const report = G.seclude(s, 3 * 3_600);
    expect(report.foes).toBe(0);
    expect(s.fame).toBeGreaterThan(fame);
  });

  it('폐관실의 덤은 깊은 폐관에 든 뒤에 쌓인 내공에 붙는다', () => {
    const plain = mid();
    const roomy = mid();
    roomy.halls.seclusionRoom = 2;
    const a = G.seclude(plain, 4 * 3_600);
    const b = G.seclude(roomy, 4 * 3_600);
    expect(a.bonusQi).toBe(0);
    expect(b.bonusQi).toBeGreaterThan(0);
    // 덤을 뺀 내공은 같다. 덤은 든 뒤의 몫에만 붙으므로 전체의 절반(2레벨의 비율)보다 조금 적다
    expect(b.qi - b.bonusQi).toBeCloseTo(a.qi, -3);
    expect(b.bonusQi).toBeLessThan(a.qi * G.seclusionBonus(roomy));
    expect(b.bonusQi).toBeGreaterThan(a.qi * G.seclusionBonus(roomy) * 0.8);
  });

  it('돌아왔을 때 알릴 것을 모두 적는다', () => {
    const s = reborn(B.STAGE_LAST, 1e14);
    const level = (k: G.GameState) => k.skills.mentalArt + k.skills.swordArt + k.skills.footwork + k.skills.bodyGuard;
    const before = level(s);
    const report = G.seclude(s, 6 * 3_600);
    expect(report.levels).toBe(level(s) - before);
    expect(report.rankBefore).toBe(0);
    expect(report.rankAfter).toBe(s.rank);
    expect(report.tourBefore).toBe(80);
    expect(report.tourAfter).toBe(s.tourBest);
    expect(report.silver).toBeGreaterThan(0);
  });
});

describe('무림대회를 미리 돌려 본 결과', () => {
  it('실제로 나선 것과 같다', () => {
    for (const bone of [3e9, 1e12]) {
      const s = reborn(B.STAGE_AUTOMATION, bone);
      s.tourBest = 0;
      G.advance(s, 1_800);
      s.duel = null;
      s.rest = 0;
      s.ultCooldown = 0;
      const expected = G.tourForecast(s);
      G.enterTour(s);
      let end: G.GameEvent | undefined;
      for (let i = 0; i < 20_000 && !end; i++) end = G.tick(s).find((e) => e.type === 'tourEnd');
      if (!end || end.type !== 'tourEnd') throw new Error('대회가 끝나지 않았다');
      expect(end.wins).toBe(expected);
    }
  });
});

describe('자동 비무를 끈 채 비운 때', () => {
  it('겨루지 않아도 절초의 기다림은 흐른다', () => {
    // 전에는 자동 비무가 꺼져 있으면 깊은 폐관이 절초의 기다림을 줄이지 않아서, 몇 시간을 비워도 그대로 남았다
    const s = at(B.STAGE_ULTIMATE);
    s.autoDuel = false;
    s.ultCooldown = 20;
    // 틱으로 돌리는 앞부분을 빼고 구간 셈만 본다. 앞부분이 있으면 그사이에 기다림이 저절로 끝나 버린다
    G.seclude(s, 8 * 3600, undefined, 0);
    expect(s.ultCooldown).toBe(0);
  });
});
