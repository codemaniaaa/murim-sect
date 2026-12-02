import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { dormantText, relicWorks } from './mortal';

/** 등선한 주인공. 유물과 병기, 비급만 바꿔 가며 견준다 */
function immortal(change: (s: G.GameState) => void = () => {}): G.GameState {
  const s = G.createState();
  s.ascended = true;
  s.stage = s.peak = B.IMMORTAL_STAGE;
  s.disciples[0] = 100;
  change(s);
  return s;
}

describe('등선한 뒤의 하계 효과', () => {
  it('하계에서는 유물이 모두 듣는다', () => {
    for (const relic of B.RELICS) expect(relicWorks(relic.kind, false)).toBe(true);
  });

  it("화면이 '효과 없음'이라고 적는 유물은 코어에서도 선계의 생산과 싸움에 닿지 않는다", () => {
    const bare = immortal();
    const full = immortal((s) => {
      s.relics = B.RELICS.length;
    });
    // 영력 생산과 싸우는 능력은 유물이 있든 없든 같다
    expect(G.qiRate(full)).toBe(G.qiRate(bare));
    expect(G.heroStats(full)).toEqual(G.heroStats(bare));
    // 은자 수입만 달라진다. 그래서 은자의 유물만 듣는다고 적는다
    expect(G.silverRate(full)).toBeGreaterThan(G.silverRate(bare));
    const working = B.RELICS.filter((relic) => relicWorks(relic.kind, true)).map((relic) => relic.kind);
    expect(new Set(working)).toEqual(new Set(['silver']));
  });

  it('병기와 비급도 선계의 싸움과 생산에 닿지 않는다', () => {
    const bare = immortal();
    const armed = immortal((s) => {
      s.weapon = B.WEAPONS.length - 1;
      s.manuals = B.MANUALS.length;
    });
    expect(G.heroStats(armed)).toEqual(G.heroStats(bare));
    expect(G.qiRate(armed)).toBe(G.qiRate(bare));
  });

  it('무엇의 효과인지 적을 때는 폐관실의 글과 같은 꼴이다', () => {
    // '효과'와 '없음' 사이는 줄이 넘어가지 않는 빈칸이다
    expect(dormantText('폐관실')).toBe('선계에서는 폐관실 효과\u00a0없음');
    expect(dormantText()).toBe('선계에서는 효과\u00a0없음');
  });
});
