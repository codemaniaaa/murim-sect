import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { climbProgress, DAN_MIN, danSize, rootStage, sealSlot, standingLine, veinState } from './hero';

describe('영근의 그림 단계', () => {
  it('등선한 직후(13~15)는 새싹이다', () => {
    expect(rootStage(13)).toBe(1);
    expect(rootStage(19)).toBe(1);
  });

  it('열 단계마다 한 장씩 자라고 50부터는 다 자란 영목이다', () => {
    expect([20, 29, 30, 40, 49, 50, 200].map(rootStage)).toEqual([2, 2, 3, 4, 4, 5, 5]);
  });
});

describe('다시 오르는 길', () => {
  it('돌아간 자리에서는 비어 있고 다시 올라야 하는 자리에서 다 찬다', () => {
    expect(climbProgress(24, 24, 45)).toBe(0);
    expect(climbProgress(45, 24, 45)).toBe(1);
    expect(climbProgress(50, 24, 45)).toBe(1);
  });

  it('그 사이는 오른 만큼 찬다', () => {
    expect(climbProgress(31.5, 24, 45)).toBeCloseTo(7.5 / 21);
  });

  it('돌아간 자리보다 아래이거나 길이 없으면 넘치지 않는다', () => {
    expect(climbProgress(10, 24, 45)).toBe(0);
    expect(climbProgress(3, 5, 5)).toBe(1);
  });
});

describe('금제의 다섯 칸', () => {
  it('넘긴 것, 지금 건 것, 그 뒤의 것으로 나뉜다', () => {
    expect([0, 1, 2, 3, 4].map((i) => sealSlot(i, 2, true))).toEqual(['done', 'done', 'sealed', 'later', 'later']);
  });

  it('걸지 않았으면 다음 차례의 칸이 다음 목표다', () => {
    expect(sealSlot(2, 2, false)).toBe('next');
  });

  it('다 넘겼으면 다섯 모두 풀렸다', () => {
    expect([0, 1, 2, 3, 4].every((i) => sealSlot(i, 5, false) === 'done')).toBe(true);
  });
});

describe('경락도의 맥', () => {
  it('뚫은 맥은 빛나고 다음 하나만 미리 보이고 그 뒤는 감춘다', () => {
    expect([0, 1, 2, 3].map((i) => veinState(i, 2))).toEqual(['open', 'open', 'next', 'shut']);
  });

  it('하나도 뚫지 않았으면 첫 맥이 다음 차례다', () => {
    expect(veinState(0, 0)).toBe('next');
  });
});

describe('단전의 빛', () => {
  it('처음에도 작게 있고 팔맥을 다 뚫으면 두 배다', () => {
    expect(danSize(0, 8)).toBe(DAN_MIN);
    expect(danSize(8, 8)).toBe(DAN_MIN * 2);
  });

  it('앞의 맥일수록 많이 자라고, 생사현관까지 뚫어도 더 커지지 않는다', () => {
    const steps = Array.from({ length: 8 }, (_, i) => danSize(i + 1, 8) - danSize(i, 8));
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeLessThanOrEqual(steps[i - 1] + 1e-9);
    expect(danSize(9, 8)).toBe(DAN_MIN * 2);
  });
});

describe('초상 띠의 서열 줄', () => {
  /** 비무가 열린 강호의 진행. 꺾은 상대의 수(rank)와 경지만 맞춘다 */
  function mortal(rank: number, stage: number): G.GameState {
    const s = G.createState();
    s.skills.swordArt = 1;
    s.stage = stage;
    s.peak = stage;
    s.rank = rank;
    return s;
  }

  it('천하오절이 나오기 전에 6위까지 꺾었으면 6위라고 적는다', () => {
    // 전에는 더 꺾을 상대가 없다는 것만 보고 '강호 서열 1위'라고 적었다
    const s = mortal(B.LADDER_FOE_COUNT, B.STAGE_FINAL_FIVE - 1);
    expect(G.allFoesBeaten(s)).toBe(true);
    expect(standingLine(s)).toBe('강호 서열 6위까지 꺾었다');
  });

  it('도전하는 중이면 다음 상대의 자리를 적는다', () => {
    expect(standingLine(mortal(87, 19))).toBe(`강호 서열 ${G.foeRank(87)}위에 도전하고 있다`);
  });

  it('천하오절이 나온 뒤에는 5위부터 도전한다', () => {
    expect(standingLine(mortal(B.LADDER_FOE_COUNT, B.STAGE_FINAL_FIVE))).toBe('강호 서열 5위에 도전하고 있다');
  });

  it('비무가 열리기 전이면 나서지 않았다고 적는다', () => {
    expect(standingLine(G.createState())).toBe('아직 비무에 나서지 않았다');
  });
});
