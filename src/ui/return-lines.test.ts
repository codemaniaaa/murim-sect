import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { seclusionReturnLines } from './ui';

function baseReport(overrides: Partial<G.SeclusionReport> = {}): G.SeclusionReport {
  return {
    seconds: 3600,
    qi: 5000,
    bonusQi: 0,
    silver: 0,
    incense: 0,
    incenseRateBefore: 0,
    incenseRateAfter: 0,
    beastJoined: false,
    avatarBefore: 0,
    branchBefore: 0,
    relicBefore: 0,
    stageBefore: B.IMMORTAL_STAGE,
    stageAfter: B.IMMORTAL_STAGE,
    rankBefore: 0,
    rankAfter: 0,
    foes: 0,
    levels: 0,
    tourBefore: 0,
    tourAfter: 0,
    manuals: 0,
    relics: 0,
    springs: 0,
    pills: 0,
    disciples: 0,
    branches: 0,
    kalpas: 0,
    rivals: 0,
    ...overrides,
  };
}

describe('폐관 복귀 족자 줄 구성', () => {
  it('천겁을 넘겼을 때는 하락 화살표 없이 천겁 횟수와 현재 경지를 한 줄에 묶고 중복 천겁 줄을 넣지 않는다', () => {
    const report = baseReport({
      stageBefore: B.IMMORTAL_STAGE_END, // 진선 단계
      stageAfter: B.IMMORTAL_STAGE + 2, // 연기 대성
      kalpas: 1,
    });
    const lines = seclusionReturnLines(report, true);
    const stageLine = lines.find(([k]) => k === '경지');
    expect(stageLine).toEqual(['경지', `천겁 1회 · ${G.stageName(report.stageAfter)}에서 수련 중`]);
    expect(stageLine?.[1]).not.toContain('→');
    expect(lines.filter(([k]) => k === '천겁')).toHaveLength(0);
  });

  it('천겁을 여러 번 넘겨 같은 경지에 돌아와도 천겁 횟수와 현재 경지를 표시한다', () => {
    const report = baseReport({
      stageBefore: B.IMMORTAL_STAGE + 2,
      stageAfter: B.IMMORTAL_STAGE + 2,
      kalpas: 3,
    });
    const lines = seclusionReturnLines(report, true);
    expect(lines.find(([k]) => k === '경지')).toEqual(['경지', `천겁 3회 · ${G.stageName(report.stageAfter)}에서 수련 중`]);
  });

  it('천겁이 없을 때는 기존처럼 경지가 올랐을 때만 화살표 표기를 유지한다', () => {
    const risen = baseReport({ stageBefore: 0, stageAfter: 3, kalpas: 0 });
    expect(seclusionReturnLines(risen, false).find(([k]) => k === '경지')).toEqual([
      '경지',
      `${G.stageName(0)} → ${G.stageName(3)}`,
    ]);

    const same = baseReport({ stageBefore: 3, stageAfter: 3, kalpas: 0 });
    expect(seclusionReturnLines(same, false).find(([k]) => k === '경지')).toBeUndefined();
  });

  it('하계·선계 용어와 금제·해금 사건을 함께 반영한다', () => {
    const report = baseReport({ foes: 4, levels: 12, kalpas: 1, stageAfter: B.IMMORTAL_STAGE });
    const lines = seclusionReturnLines(report, true, [
      { type: 'seal', index: 0, seconds: 120, count: 1 },
      { type: 'unlock', what: 'artifact' },
    ]);
    expect(lines[0][0]).toBe('영력');
    expect(lines).toContainEqual(['선방', '4명을 꺾었다']);
    expect(lines).toContainEqual(['공법', '+12레벨']);
    expect(lines).toContainEqual(['금제', `${B.SEALS[0].name} 금제를 넘겼다`]);
    expect(lines).toContainEqual(['새로 열린 것', '법보를 벼릴 수 있게 됐다']);
  });
});
