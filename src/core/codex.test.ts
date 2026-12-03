import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { CODEX_ENTRIES, canClaimCodex, codexCount, codexMult, codexReachableTier } from './codex';

describe('강호 화첩(도감)', () => {
  it('갓 시작한 상태에서는 기본 3점만 열려 있고 수령할 이정표가 없어 배수는 1이다', () => {
    const s = G.createState();
    expect(codexCount(s)).toBe(3);
    expect(codexReachableTier(s)).toBe(0);
    expect(canClaimCodex(s)).toBe(false);
    expect(codexMult(s)).toBe(1);
  });

  it('수집 이정표를 넘기면 화첩 보상을 수령해 영구 배수를 올릴 수 있다', () => {
    const s = G.createState();
    s.peak = B.STAGE_CAVE;
    s.weapon = B.WEAPONS.length - 1;
    s.relics = B.RELICS.length;
    expect(codexCount(s)).toBeGreaterThanOrEqual(20);
    expect(canClaimCodex(s)).toBe(true);
    const gained = G.claimCodex(s);
    expect(gained).toBeGreaterThanOrEqual(2);
    expect(canClaimCodex(s)).toBe(false);
    expect(codexMult(s)).toBeCloseTo(1 + gained * B.CODEX_TIER_BONUS, 9);
  });

  it('모든 조건을 채우면 전체 화첩을 수집할 수 있고 중복 열쇠가 없다', () => {
    const ids = new Set(CODEX_ENTRIES.map((e) => e.id));
    expect(ids.size).toBe(CODEX_ENTRIES.length);

    const s = G.createState();
    s.ascended = true;
    s.peak = B.IMMORTAL_STAGE_END;
    s.rank = B.FOE_COUNT;
    s.weapon = B.WEAPONS.length - 1;
    s.relics = B.RELICS.length;
    s.artifacts = B.ARTIFACTS.length;
    s.guard = true;
    s.beast = 1;
    expect(codexCount(s)).toBe(CODEX_ENTRIES.length);
    expect(codexReachableTier(s)).toBe(B.CODEX_TIERS.length);
  });
});
