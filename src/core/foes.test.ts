import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';

/** 강호 서열의 순위로 상대의 번호를 만든다 */
const ranked = (rank: number) => B.RANK_BOTTOM - rank;
/** 선방의 순위로 상대의 번호를 만든다 */
const listed = (rank: number) => B.IMMORTAL_FOE + (B.IMMORTAL_RANK_BOTTOM - rank);

describe('상대의 단계', () => {
  it('강호는 절정과 현경에서 바뀐다', () => {
    expect(G.foeTier(ranked(100))).toBe(0);
    expect(G.foeTier(ranked(66))).toBe(0);
    expect(G.foeTier(ranked(65))).toBe(1);
    expect(G.foeTier(ranked(30))).toBe(1);
    expect(G.foeTier(ranked(29))).toBe(2);
    expect(G.foeTier(ranked(6))).toBe(2);
  });

  it('바뀌는 자리는 경지의 첫 상대다', () => {
    const n = B.SUBSTAGE_NAMES.length;
    for (let foe = 1; foe < B.LADDER_FOE_COUNT; foe++) {
      if (G.foeTier(foe) === G.foeTier(foe - 1)) continue;
      expect(G.foeStage(foe) % n, `상대 ${foe}`).toBe(0);
      expect(G.foeStage(foe - 1) % n, `상대 ${foe - 1}`).toBe(n - 1);
    }
  });

  it('선방은 원영과 대승에서 바뀐다. 주인공의 옷이 바뀌는 때와 같다', () => {
    expect(G.foeTier(listed(108))).toBe(0);
    expect(G.foeTier(listed(73))).toBe(0);
    expect(G.foeTier(listed(72))).toBe(1);
    expect(G.foeTier(listed(37))).toBe(1);
    expect(G.foeTier(listed(36))).toBe(2);
    expect(G.foeTier(listed(1))).toBe(2);
  });
});

describe('상대의 칭호', () => {
  it('강호의 칭호는 체형과 단계를 따른다', () => {
    const titles = (from: number, to: number) => {
      const seen: Record<string, Set<string>> = { tough: new Set(), fast: new Set(), heavy: new Set() };
      for (let rank = from; rank >= to; rank--) seen[G.foeKind(ranked(rank))].add(G.foeTitle(ranked(rank)));
      return [seen.tough, seen.fast, seen.heavy].map((set) => [...set].join(','));
    };
    expect(titles(100, 66)).toEqual(['산적', '낭인', '도객']);
    expect(titles(65, 30)).toEqual(['표사', '살수', '창수']);
    expect(titles(29, 6)).toEqual(['권사', '검객', '협객']);
  });

  it('천하오절과 선방의 이름은 그대로다', () => {
    expect([5, 4, 3, 2, 1].map((rank) => G.foeTitle(ranked(rank)))).toEqual(B.FINAL_FOE_TITLES);
    expect(G.foeName(listed(108))).toMatch(/^선방 108위 (야차|요호|귀선)$/);
    expect(G.foeName(listed(1))).toBe('선방 1위 태고 야차');
  });

  it('칭호를 바꿔도 능력치와 체형의 차례는 그대로다', () => {
    // 체형은 번호를 셋으로 나눈 나머지로 정한다. 칭호와 그림은 이것을 따를 뿐이다
    for (let foe = 0; foe < B.FOE_COUNT; foe++) expect(G.foeKind(foe)).toBe(B.FOE_KIND_ORDER[foe % 3]);
  });
});

describe('서열표', () => {
  it('다음 상대의 뒤로 늘어선다', () => {
    const s = G.createState();
    expect(G.ladderAhead(s, 6)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('강호 서열을 다 꺾었으면 아직 나타나지 않은 천하오절이 늘어선다', () => {
    const s = G.createState();
    s.rank = B.LADDER_FOE_COUNT;
    const finals = G.ladderAhead(s, 6);
    expect(finals).toEqual(Array.from({ length: B.FOE_COUNT - B.LADDER_FOE_COUNT }, (_, i) => B.LADDER_FOE_COUNT + i));
    expect(finals.every((foe) => G.isFinalFoe(foe))).toBe(true);
  });

  it('천하제일이 되면 늘어설 상대가 없다', () => {
    const s = G.createState();
    s.stage = B.STAGE_FINAL_FIVE;
    s.rank = B.FOE_COUNT;
    expect(G.ladderAhead(s, 6)).toEqual([]);
  });

  it('선계에서는 선방의 끝을 넘지 않는다', () => {
    const s = G.createState();
    s.ascended = true;
    const limit = G.foeLimit(s);
    s.rank = limit - 3;
    expect(G.ladderAhead(s, 6)).toEqual([limit - 2, limit - 1]);
  });

  it('꼭대기는 1위를 꺾어야 선다. 1위가 다음 상대일 때는 아직이다', () => {
    const s = G.createState();
    s.stage = B.STAGE_FINAL_FIVE;
    s.rank = B.FOE_COUNT - 1;
    expect(G.peakFoes(s, 5)).toEqual([]);
    s.rank = B.FOE_COUNT;
    const top = G.peakFoes(s, 5);
    expect(top.map(G.foeRank)).toEqual([1, 2, 3, 4, 5]);
    // 하계의 꼭대기 다섯은 천하오절이다
    expect(top.every((foe) => G.isFinalFoe(foe))).toBe(true);
  });

  it('선계의 꼭대기는 선방이고 강호의 상대가 섞이지 않는다', () => {
    const s = G.createState();
    s.ascended = true;
    s.rank = G.foeLimit(s);
    const top = G.peakFoes(s, 5);
    expect(top.map(G.foeRank)).toEqual([1, 2, 3, 4, 5]);
    expect(top.every((foe) => foe >= B.IMMORTAL_FOE)).toBe(true);
    expect(G.peakFoes(s, 1000).length).toBe(B.IMMORTAL_FOE_COUNT);
  });

  it('이어서 이기는 수는 처음으로 지는 상대 앞에서 멈춘다', () => {
    const s = G.createState();
    expect(G.winStreak(s)).toBe(0);
    s.skills.swordArt = 40;
    s.skills.footwork = 40;
    s.skills.bodyGuard = 40;
    const wins = G.winStreak(s);
    expect(wins).toBeGreaterThan(0);
    for (let foe = s.rank; foe < s.rank + wins; foe++) expect(G.canBeat(s, foe), `상대 ${foe}`).toBe(true);
    expect(G.canBeat(s, s.rank + wins)).toBe(false);
  });
});
