import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { GOAL_LINE_MAX, goalLine, nextUnlock } from './nextgoal';

/** 검법과 비무가 열린 뒤의 상태. 그 뒤로는 거의 다 경지로 열린다 */
function opened(peak: number): G.GameState {
  const s = G.createState();
  s.skills.mentalArt = B.SWORD_UNLOCK_LEVEL;
  s.skills.swordArt = 1;
  s.stage = peak;
  s.peak = peak;
  return s;
}

describe('돌파 줄의 다음 해금', () => {
  it('바로 다음 경지에서 열리면 오르면 열린다고 적는다', () => {
    const s = opened(B.STAGE_AUTO_WAR - 1);
    expect(goalLine(nextUnlock(s), s.stage)).toBe('자동 출정이 열린다');
  });

  it('받침이 없으면 조사를 가로 붙인다', () => {
    const s = opened(B.STAGE_WEAPON - 1);
    expect(goalLine(nextUnlock(s), s.stage)).toBe('병기가 열린다');
  });

  it('몇 단계 뒤에 열리면 남은 단계를 적는다. 경지 이름은 위의 다음 경지와 풀이에 있다', () => {
    const s = opened(B.STAGE_REBIRTH - 2);
    expect(goalLine(nextUnlock(s), s.stage)).toBe('환골탈태 · 2단계 뒤');
  });

  it('환골탈태로 경지가 내려가도 남은 단계는 지금 경지부터 센다', () => {
    // 한 번 열린 것은 닫히지 않아 다음 해금은 올라 본 가장 높은 경지를 보고 정하지만, 남은 단계는 지금 경지에서 센다
    const s = opened(B.STAGE_ULTIMATE - 1);
    s.stage = 3;
    expect(goalLine(nextUnlock(s), s.stage)).toBe(`절초 · ${B.STAGE_ULTIMATE - 3}단계 뒤`);
  });

  it('경지가 아닌 조건은 이름과 조건을 적는다', () => {
    const s = G.createState();
    expect(goalLine(nextUnlock(s), s.stage)).toBe(`검법과 비무 · 심법 ${s.skills.mentalArt}/${B.SWORD_UNLOCK_LEVEL}레벨`);
  });

  it('천하오절이 나타난 뒤에는 서열 1위 승리를 목표로 적는다', () => {
    const s = opened(B.STAGE_FINAL_FIVE);
    expect(goalLine(nextUnlock(s), s.stage)).toBe('천하제일 · 서열 1위 격파');
  });

  it('어느 경지, 어느 단계에서도 한 줄이 넘치지 않을 만큼 짧다', () => {
    // 좁은 창에서 돌파 줄의 막대를 다음 줄로 밀어내지 않는 길이다. 환골탈태나 천겁으로 경지가 내려가 단계가 많이 남은 때도 본다
    const total = B.IMMORTAL_STAGE + B.IMMORTAL_REALM_NAMES.length * B.SUBSTAGE_NAMES.length;
    for (let peak = 0; peak < total; peak++) {
      for (const back of [1, 2, 10, 30]) {
        const s = opened(peak);
        s.ascended = peak >= B.IMMORTAL_STAGE;
        s.stage = Math.max(s.ascended ? B.IMMORTAL_STAGE : 0, peak - back + 1);
        const line = goalLine(nextUnlock(s), s.stage);
        expect(line.length, line).toBeLessThanOrEqual(GOAL_LINE_MAX);
      }
    }
    expect(goalLine(nextUnlock(G.createState()), 0).length).toBeLessThanOrEqual(GOAL_LINE_MAX);
  });

  it('무협편의 모든 경지에서 다음 해금이 한 줄로 적힌다', () => {
    // 경지로 열리는 것은 그 경지를, 아닌 것은 짧은 조건을 갖고 있어야 한 줄이 비지 않는다
    for (let stage = 0; stage < B.STAGE_COUNT; stage++) {
      const next = nextUnlock(opened(stage));
      expect(next.at !== undefined || next.when !== undefined, `${stage}: ${next.name}`).toBe(true);
      expect(goalLine(next, stage).length).toBeGreaterThan(0);
    }
  });
});
