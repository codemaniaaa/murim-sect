import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { approach, formOf, forms, reportWork, roster, tigerStep } from './bond';

describe('백호의 동행', () => {
  it('처음 합류한 뒤 100과 200레벨에서만 모습이 바뀐다', () => {
    expect([0, 1, 99, 100, 199, 200, 400, 950].map(formOf)).toEqual([-1, 0, 0, 1, 1, 2, 2, 2]);
    for (const form of forms.slice(1)) expect(B.MILESTONES).toContain(form.at);
  });
  it('남은 거리에 따라 발을 바꿔 딛고 도착하면 앉는다', () => {
    expect(approach(0)).toBe(0);
    expect(approach(600)).toBeGreaterThan(0);
    expect(approach(3000)).toBe(1);
    expect([0.01, 0.21, 0.41, 0.61, 0].map(d => tigerStep(d, false, false).pose)).toEqual([2,3,4,5,0]);
  });
  it('두 박자에 한 번만 뛰고 봉수와 연출 줄이기에서는 멈춘다', () => {
    expect(tigerStep(0, false, false, 1.21).leap).toBeCloseTo(1);
    expect(tigerStep(0, false, false, 2.21).leap).toBe(0);
    expect(tigerStep(0.8, false, true, 1.21)).toEqual({ pose: 0, leap: 0 });
    expect(tigerStep(0.8, true, false, 1.21)).toEqual({ pose: 0, leap: 0 });
  });
});

function sect() {
  const s = G.createState();
  s.ascended = s.autoSect = true;
  s.stage = s.peak = B.STAGE_AVATAR;
  s.autoSectTimer = B.AVATAR_INTERVAL;
  return s;
}

describe('분신의 장부', () => {
  it('다음 일은 잠긴 계층을 건너뛰며 은자가 모이기 전에도 볼 수 있다', () => {
    const s = sect();
    s.disciples = [9, 0, 0, 0];
    const before = structuredClone(s);
    expect(G.nextAvatarWork(s)).toEqual({ kind: 'recruit', tier: 0, cost: G.discipleCost(0, 9) });
    expect(s).toEqual(before);
  });
  it('미리 본 전각부터 올리고 폐관실은 건드리지 않는다', () => {
    const s = sect();
    s.disciples = [120, 110, 100, 90];
    const plan = G.nextAvatarWork(s);
    expect(plan).toEqual({ kind: 'hall', hall: 'trainingGround', cost: G.hallCost('trainingGround', 0) });
    s.silver = plan!.cost;
    const before = roster(s);
    G.tick(s);
    expect(reportWork(before, roster(s)).text).toContain('연무장 1레벨');
    expect(s.halls.seclusionRoom).toBe(0);
  });
  it('같은 초에 산 제자와 전각은 함께 표시하고 수동 영입을 넣지 않는다', () => {
    const s = sect();
    s.silver = 1e18;
    const before = roster(s);
    G.recruit(s, 0);
    expect(reportWork(before, roster(s)).text).toBe('');
    G.tick(s);
    expect(s.avatarRecruits).toBe(B.AVATAR_MAX_BUYS);
    s.halls.escortAgency++;
    const after = roster(s);
    expect(reportWork(before, after)).toEqual({ pose: 2, text: '제자 10명 영입 · 표국 1레벨' });
    expect(reportWork(after, before).text).toBe('');
  });
});
