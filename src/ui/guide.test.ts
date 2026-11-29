import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { GUIDE_STEPS, freshStart, resumeStep } from './guide';

describe('길잡이', () => {
  it('갓 시작한 진행에서만 저절로 시작한다', () => {
    expect(resumeStep(null, true)).toBe(0);
    expect(resumeStep(null, false)).toBe(-1);
  });

  it('적어 둔 자리에서 이어 본다', () => {
    expect(resumeStep('3', false)).toBe(3);
    expect(resumeStep('done', true)).toBe(-1);
    // 알 수 없는 값이면 다 본 것으로 친다
    expect(resumeStep('99', true)).toBe(-1);
    expect(resumeStep('x', true)).toBe(-1);
  });

  it('새 진행은 갓 시작한 것이고, 조금이라도 나아갔으면 아니다', () => {
    const s = G.createState();
    expect(freshStart(s)).toBe(true);
    s.time = 600;
    expect(freshStart(s)).toBe(false);
    const risen = G.createState();
    risen.peak = 1;
    expect(freshStart(risen)).toBe(false);
  });

  it('처음에는 첫 쪽지만 볼 때가 됐고, 한 것은 없다', () => {
    const s = G.createState();
    expect(GUIDE_STEPS.map((step) => step.done(s))).toEqual(GUIDE_STEPS.map(() => false));
    expect(GUIDE_STEPS[0].ready(s)).toBe(true);
    expect(GUIDE_STEPS[3].ready(s)).toBe(false);
    expect(GUIDE_STEPS[4].ready(s)).toBe(false);
    expect(GUIDE_STEPS[5].ready(s)).toBe(false);
  });

  it('차례대로 하면 쪽지가 하나씩 넘어간다', () => {
    const s = G.createState();
    s.qi = 1e9;
    G.buySkill(s, 'mentalArt', 2);
    expect(GUIDE_STEPS[0].done(s)).toBe(true);
    G.boostBreath(s);
    expect(GUIDE_STEPS[1].done(s)).toBe(true);
    G.buySkill(s, 'mentalArt', B.SWORD_UNLOCK_LEVEL);
    expect(GUIDE_STEPS[2].done(s)).toBe(true);
    expect(GUIDE_STEPS[3].ready(s)).toBe(true);
    G.challenge(s);
    expect(GUIDE_STEPS[3].done(s)).toBe(true);
    s.fame = 1e9;
    expect(GUIDE_STEPS[4].ready(s)).toBe(true);
    G.breakthrough(s);
    expect(GUIDE_STEPS[4].done(s)).toBe(true);
    expect(GUIDE_STEPS[5].ready(s)).toBe(true);
  });
});
