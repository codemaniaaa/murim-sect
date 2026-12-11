import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { CREDITS, FONTS, journeyLines, REALM_SEALS, realmSeal, tallyLines, whenText } from './record';

describe('지나온 길과 지금까지의 셈', () => {
  it('때를 모르는 일과 처음의 일을 가려 적는다', () => {
    expect(whenText(-1)).toBe('때를 적기 전');
    expect(whenText(0)).toBe('처음');
    expect(whenText(3600)).toBe('1시간');
  });

  it('갓 시작한 진행에는 입문한 것과 플레이 시간만 있다', () => {
    const s = G.createState();
    expect(journeyLines(s)).toEqual([{ label: G.annals(s)[0].label, when: '처음' }]);
    expect(tallyLines(s).map(([k]) => k)).toEqual(['플레이']);
  });

  it('이룬 일은 강호 기록과 같은 차례로 적힌다', () => {
    const s = G.createState();
    s.annals = { 'realm-0': 0, 'realm-1': 810, rebirth: -1 };
    s.rebirths = 3;
    const lines = journeyLines(s);
    expect(lines.map((l) => l.label)).toEqual(G.annals(s).map((e) => e.label));
    expect(lines.map((l) => l.when)).toEqual(['처음', '13분 30초', '때를 적기 전']);
    expect(tallyLines(s)).toContainEqual(['환골탈태', '3번']);
  });

  it('선계에서 얻은 것은 열린 뒤에만 셈에 든다', () => {
    const s = G.createState();
    expect(tallyLines(s).some(([k]) => k === '금제')).toBe(false);
    s.ascended = true;
    s.stage = s.peak = B.STAGE_SEAL;
    s.artifactRefines = 2;
    s.lightningTempers = 3;
    s.seals = 2;
    expect(tallyLines(s)).toContainEqual(['법보 연마', `2/${B.ARTIFACTS.length}점`]);
    expect(tallyLines(s)).toContainEqual(['인뢰 세례', `3/${B.LIGHTNING_TEMPERS.length}단계`]);
    expect(tallyLines(s)).toContainEqual(['금제', `2/${B.SEALS.length}개`]);
  });

  it('만든 이들에 빈 이름이 없다', () => {
    for (const c of CREDITS) expect(c.name.length).toBeGreaterThan(0);
    expect(CREDITS.map((c) => c.name)).toContain('ElevenLabs');
    expect(FONTS.length).toBe(3);
  });
});

describe('경지의 낙관', () => {
  it('경지마다 한 자씩, 하계 여덟과 선계 아홉이다', () => {
    expect(REALM_SEALS).toHaveLength(B.REALM_NAMES.length + B.IMMORTAL_REALM_NAMES.length);
    expect(new Set(REALM_SEALS).size).toBe(REALM_SEALS.length);
  });

  it('경지의 열쇠에만 낙관을 찍는다', () => {
    expect(realmSeal('realm-0')).toBe('三');
    expect(realmSeal('realm-16')).toBe('仙');
    expect(realmSeal('rebirth')).toBeNull();
    expect(realmSeal('realm-99')).toBeNull();
  });
});
