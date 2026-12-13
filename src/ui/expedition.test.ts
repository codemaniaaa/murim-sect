import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { atlasHtml, caveView, rivalInfo, rivalStatus } from './expedition';

describe('비동 풍경', () => {
  it('다음 유물이 있는 층에 맞춰 그림을 고르고 영천은 계속 남는다', () => {
    const s = G.createState();
    s.peak = B.STAGE_CAVE;
    const route = ['gate', 'gate', 'gate', 'hall', 'hall', 'hall', 'root', 'root', 'spring'];
    route.forEach((part, relics) => {
      s.relics = relics;
      expect(caveView(s).file).toBe(`grotto-land-${relics + 1}.webp`);
      expect(caveView(s).fallback).toBe(`cave-${part}.webp`);
    });
    s.springs = 5;
    expect(caveView(s).file).toBe('grotto-land-9.webp');
  });

  it('필요한 인원과 실제 파견 상태로 소식을 고른다', () => {
    const s = G.createState();
    s.peak = B.STAGE_CAVE;
    expect(caveView(s).status).toBe('충원 필요');
    s.disciples[0] = G.exploreDisciples(s);
    expect(caveView(s).status).toBe('파견 가능');
    G.startExplore(s);
    expect(caveView(s).status).toBe('탐험 중');
  });
});

describe('강호 세력도', () => {
  it('열 깃발과 아홉 구간을 공략 순서로 놓는다', () => {
    const map = atlasHtml();
    expect(map.match(/data-rival=/g)).toHaveLength(B.RIVALS.length);
    expect(map.match(/<line /g)).toHaveLength(B.RIVALS.length - 1);
    expect(map.indexOf('흑풍채')).toBeLessThan(map.indexOf('천마교'));
  });

  it('아직 닿지 않은 문파의 병력을 미리 봐도 출정지는 바뀌지 않는다', () => {
    const s = G.createState();
    s.peak = B.STAGE_WAR;
    s.rivals = 3;
    const before = structuredClone(s);
    expect(rivalInfo(s, 9)).toContain('혈교 복속 후 개방');
    expect(rivalInfo(s, 2)).toContain('복속 완료');
    expect(rivalStatus(s, 3)).toBe('다음 맞수');
    expect(s).toEqual(before);
    G.march(s);
    expect(rivalInfo(s, 3)).toContain('공략 중');
    expect(G.nextRival(s)?.name).toBe('혈랑곡');
  });

  it('마지막 문파 복속 뒤에도 지난 문파의 정보를 읽는다', () => {
    const s = G.createState();
    s.rivals = B.RIVALS.length;
    expect(rivalInfo(s, null)).toContain('모든 문파');
    expect(rivalInfo(s, 9)).toContain('복속 완료');
  });
});
