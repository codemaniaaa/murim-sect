import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { goalLine, nextUnlock } from './nextgoal';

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
    expect(goalLine(nextUnlock(s), s.stage)).toBe('오르면 자동 출정이 열린다');
  });

  it('받침이 없으면 조사를 가로 붙인다', () => {
    const s = opened(B.STAGE_WEAPON - 1);
    expect(goalLine(nextUnlock(s), s.stage)).toBe('오르면 병기가 열린다');
  });

  it('몇 단계 뒤에 열리면 그 경지와 남은 단계를 적는다', () => {
    const s = opened(B.STAGE_REBIRTH - 2);
    expect(goalLine(nextUnlock(s), s.stage)).toBe(`${G.stageName(B.STAGE_REBIRTH)}에서 환골탈태 · 2단계 뒤`);
  });

  it('환골탈태로 경지가 내려가도 남은 단계는 지금 경지부터 센다', () => {
    // 한 번 열린 것은 닫히지 않아 다음 해금은 올라 본 가장 높은 경지를 보고 정하지만, 남은 단계는 지금 경지에서 센다
    const s = opened(B.STAGE_ULTIMATE - 1);
    s.stage = 3;
    expect(goalLine(nextUnlock(s), s.stage)).toBe(`${G.stageName(B.STAGE_ULTIMATE)}에서 절초 · ${B.STAGE_ULTIMATE - 3}단계 뒤`);
  });

  it('경지가 아닌 조건은 이름과 조건을 적는다', () => {
    const s = G.createState();
    expect(goalLine(nextUnlock(s), s.stage)).toBe(`검법과 비무 · 심법 ${s.skills.mentalArt}/${B.SWORD_UNLOCK_LEVEL}레벨`);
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
