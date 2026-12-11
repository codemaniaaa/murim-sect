import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { GOAL_LINE_MAX, goalLine, isImminent, nextUnlock } from './nextgoal';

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

  it('다음 돌파가 곧 해금일 때(한 단계 남음)만 isImminent가 참이고, 책갈피 해금은 해당 책갈피를 가리킨다', () => {
    const sImminent = opened(B.STAGE_SECT - 1);
    const nextSect = nextUnlock(sImminent);
    expect(isImminent(nextSect, sImminent.stage)).toBe(true);
    expect(nextSect.tab).toBe('sect');

    const sFar = opened(B.STAGE_SECT - 2);
    const nextSectFar = nextUnlock(sFar);
    expect(isImminent(nextSectFar, sFar.stage)).toBe(false);
    expect(nextSectFar.tab).toBe('sect');

    const sCave = opened(B.STAGE_CAVE - 1);
    const nextCave = nextUnlock(sCave);
    expect(isImminent(nextCave, sCave.stage)).toBe(true);
    expect(nextCave.tab).toBe('cave');

    // 환골탈태로 경지가 내려갔으면 한 단계 남지 않았으므로 거짓
    const sReborn = opened(B.STAGE_CAVE - 1);
    sReborn.stage = 3;
    expect(isImminent(nextUnlock(sReborn), sReborn.stage)).toBe(false);

    // 심법 레벨 조건은 돌파가 아니므로 거짓이지만 비무 책갈피를 가리킨다
    const sStart = G.createState();
    const nextDuel = nextUnlock(sStart);
    expect(isImminent(nextDuel, sStart.stage)).toBe(false);
    expect(nextDuel.tab).toBe('duel');

    // 책갈피가 아닌 해금(신법, 경맥)은 tab이 없다
    const sMeridian = opened(B.STAGE_MERIDIAN - 1);
    expect(nextUnlock(sMeridian).tab).toBeUndefined();

    // 연기 초입에서는 바로 다음 단계(연기 숙련)의 오행 영맥이 임박하고, 연기 숙련에서는 법보(선부)가 2단계 뒤라 거짓, 연기 대성에서는 1단계 뒤라 참
    const sImmortal = opened(B.IMMORTAL_STAGE);
    sImmortal.summitAt = 1;
    sImmortal.ascended = true;
    const nextVein = nextUnlock(sImmortal);
    expect(nextVein.name).toBe('오행 영맥');
    expect(nextVein.tab).toBeUndefined();
    expect(isImminent(nextVein, sImmortal.stage)).toBe(true);

    const sVein = opened(B.STAGE_SPIRIT_VEIN);
    sVein.summitAt = 1;
    sVein.ascended = true;
    const nextArt = nextUnlock(sVein);
    expect(nextArt.tab).toBe('immortal');
    expect(isImminent(nextArt, sVein.stage)).toBe(false);
    expect(isImminent(nextArt, B.STAGE_ARTIFACT - 1)).toBe(true);

    // 축기 초입에서는 바로 다음 단계(축기 숙련)의 법보 연마가 임박하고, 축기 숙련에서는 연단로가 2단계 뒤다
    const sArt = opened(B.STAGE_ARTIFACT);
    sArt.summitAt = 1;
    sArt.ascended = true;
    const nextRefine = nextUnlock(sArt);
    expect(nextRefine.name).toBe('법보 연마');
    expect(isImminent(nextRefine, sArt.stage)).toBe(true);

    const sRefine = opened(B.STAGE_ARTIFACT_REFINE);
    sRefine.summitAt = 1;
    sRefine.ascended = true;
    expect(nextUnlock(sRefine).name).toBe('연단로');
    expect(isImminent(nextUnlock(sRefine), sRefine.stage)).toBe(false);

    // 대승 초입에서는 바로 다음 단계(대승 숙련)의 인뢰 세례가 임박하고, 대승 숙련에서는 천겁이 2단계 뒤다
    const sKalpa = opened(B.STAGE_KALPA);
    sKalpa.summitAt = 1;
    sKalpa.ascended = true;
    const nextTemper = nextUnlock(sKalpa);
    expect(nextTemper.name).toBe('인뢰 세례');
    expect(isImminent(nextTemper, sKalpa.stage)).toBe(true);

    const sTemper = opened(B.STAGE_LIGHTNING_TEMPER);
    sTemper.summitAt = 1;
    sTemper.ascended = true;
    expect(nextUnlock(sTemper).name).toBe('천겁');
    expect(isImminent(nextUnlock(sTemper), sTemper.stage)).toBe(false);
  });
});
