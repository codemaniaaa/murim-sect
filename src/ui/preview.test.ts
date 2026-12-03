import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { breakQiTip, etaText } from './preview';

describe('돌파 예상 시간(ETA)', () => {
  it('부족량과 생산량으로 예상 시간을 계산하고, 이미 찼거나 생산이 없으면 null을 돌려준다', () => {
    expect(etaText(100, 100, 10)).toBeNull();
    expect(etaText(0, 100, 0)).toBeNull();
    expect(etaText(0, 120, 2)).toBe('약 1분');
    expect(etaText(0, 1e15, 1)).toBe('1년 이상');
  });

  it('돌파 내공 툴팁은 부족분과 예상 시간을 보여 준다', () => {
    const s = G.createState();
    s.qi = 10;
    expect(breakQiTip(s, 70)).toContain('약 1분');
    s.qi = 100;
    expect(breakQiTip(s, 70)).toBe('내공 조건 충족');
  });
});
