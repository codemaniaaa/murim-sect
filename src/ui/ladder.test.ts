import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { LADDER_MAX, ladderSteps } from './ladder';

function immortalState(stage: number): G.GameState {
  const s = G.createState();
  s.ascended = true;
  s.stage = stage;
  s.peak = stage;
  s.skills.mentalArt = 50;
  return s;
}

describe('경지 해금 사다리(ladderSteps)', () => {
  it('연기 초입에서 축기 초입까지 세 마디를 순서대로 만들고 지금 마디의 요구량을 담는다', () => {
    const s = immortalState(B.IMMORTAL_STAGE);
    const req0 = G.breakRequirement(B.IMMORTAL_STAGE)!;
    const req1 = G.breakRequirement(B.IMMORTAL_STAGE + 1)!;
    const req2 = G.breakRequirement(B.IMMORTAL_STAGE + 2)!;
    s.qi = req0.qi * 0.2;
    s.fame = req0.fame * 0.4;

    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.startLabel).toBe('연기 초입');
    expect(view.skipped).toBe(0);
    expect(view.steps).toHaveLength(3);
    expect(view.steps.map((step) => step.label)).toEqual(['연기 숙련', '연기 대성', '축기 초입']);
    expect(view.steps.map((step) => step.state)).toEqual(['current', 'upcoming', 'upcoming']);
    expect(view.steps.map((step) => step.reqQi)).toEqual([req0.qi, req1.qi, req2.qi]);
    expect(view.steps[0].progress).toBeCloseTo(0.3, 5);
    expect(view.steps[1].progress).toBe(0);
    expect(view.current).not.toBeNull();
    expect(view.current!.fromLabel).toBe('연기 초입');
    expect(view.current!.toLabel).toBe('연기 숙련');
    expect(view.current!.reqQi).toBe(req0.qi);
    expect(view.current!.reqFame).toBe(req0.fame);
  });

  it('돌파한 앞 마디는 done(진척 1)으로 차고 다음 마디가 current가 된다', () => {
    const s = immortalState(B.IMMORTAL_STAGE + 1);
    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.steps.map((step) => step.state)).toEqual(['done', 'current', 'upcoming']);
    expect(view.steps[0].progress).toBe(1);
    expect(view.current!.fromLabel).toBe('연기 숙련');
    expect(view.current!.toLabel).toBe('연기 대성');
  });

  it('마디가 여섯을 넘으면 목표에 가까운 마지막 여섯 마디만 담고 생략 수를 적는다', () => {
    const s = G.createState();
    s.stage = B.STAGE_WEAPON;
    s.peak = B.STAGE_WEAPON;
    // 비동 해금(7 -> 15)은 8마디이므로 마지막 6마디(9 -> 15)만 담는다
    const view = ladderSteps(s, B.STAGE_WEAPON, B.STAGE_CAVE);
    expect(view.steps).toHaveLength(LADDER_MAX);
    expect(view.skipped).toBe(B.STAGE_CAVE - B.STAGE_WEAPON - LADDER_MAX);
    expect(view.steps[0].from).toBe(B.STAGE_CAVE - LADDER_MAX);
    expect(view.steps[view.steps.length - 1].to).toBe(B.STAGE_CAVE);
    expect(view.steps.every((step) => step.state === 'upcoming')).toBe(true);
    // 생략된 앞 구간에 있더라도 지금 돌파 정보는 보여 준다
    expect(view.current?.from).toBe(B.STAGE_WEAPON);
  });

  it('등선 전 선부처럼 아직 시작 경지에 이르지 못한 구간은 모두 upcoming이고 current는 null이다', () => {
    const s = G.createState();
    s.stage = B.STAGE_LAST;
    s.peak = B.STAGE_LAST;
    const view = ladderSteps(s, B.IMMORTAL_STAGE, B.STAGE_ARTIFACT);
    expect(view.steps).toHaveLength(3);
    expect(view.steps.every((step) => step.state === 'upcoming')).toBe(true);
    expect(view.current).toBeNull();
  });
});
