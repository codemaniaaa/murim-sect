import { describe, expect, it } from 'vitest';
import { keptAway } from './kept';

describe('보지 않는 동안의 사건', () => {
  it('큰 순간은 탭이 가려졌든 자리를 비웠든 화면에 넘긴다', () => {
    // 5분 넘게 가려진 탭은 1분마다 폐관으로 셈한다. 그 길에서도 천겁과 선계의 문이 기록에 남아야 한다
    expect(keptAway({ type: 'tribulation', count: 3, gained: 10, sbone: 10 } as never)).toBe(true);
    expect(keptAway({ type: 'trueSummit', time: 100 } as never)).toBe(true);
    expect(keptAway({ type: 'seal', index: 0, seconds: 60 } as never)).toBe(true);
    expect(keptAway({ type: 'relic', relic: 0 } as never)).toBe(true);
  });

  it('비무 한 판마다의 사건은 넘기지 않는다', () => {
    expect(keptAway({ type: 'duelEnd', foe: 3, won: true, repeat: true, fame: 1, reason: 'win' } as never)).toBe(false);
  });
});
