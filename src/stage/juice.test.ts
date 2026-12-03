import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { breatheScale, CUTIN_MS, cutinFrame, ultFormTitle, zoomPunchAt } from './juice';

describe('무대 타격감과 절초 컷인 계산', () => {
  it('카메라 줌 펀치는 구간 바깥에서는 1이고, 초반에 정점에 오른 뒤 부드럽게 1로 돌아온다', () => {
    expect(zoomPunchAt(0, 340, 1.04)).toBe(1);
    expect(zoomPunchAt(340, 340, 1.04)).toBe(1);
    const peak = zoomPunchAt(54, 340, 1.04);
    const tail = zoomPunchAt(260, 340, 1.04);
    expect(peak).toBeGreaterThan(1.035);
    expect(peak).toBeLessThanOrEqual(1.04);
    expect(tail).toBeGreaterThan(1);
    expect(tail).toBeLessThan(peak);
  });

  it('절초 컷인은 초반에 쓸려 나오고 중반에 머문 뒤 말라 사라진다', () => {
    expect(cutinFrame(-1)).toBeNull();
    expect(cutinFrame(CUTIN_MS)).toBeNull();
    const early = cutinFrame(40)!;
    const mid = cutinFrame(300)!;
    const late = cutinFrame(700)!;
    expect(early.reveal).toBeLessThan(1);
    expect(mid.reveal).toBe(1);
    expect(mid.alpha).toBe(1);
    expect(late.alpha).toBeLessThan(0.5);
  });

  it('절초 컷인 이름은 검법의 최고 초식을 우선하고, 없으면 다른 무공이나 기본 이름을 쓴다', () => {
    const s = G.createState();
    expect(ultFormTitle(s)).toBe('절초');
    s.skills.swordArt = B.FORM_MILESTONES[0];
    expect(ultFormTitle(s)).toBe(B.FORMS.swordArt[0]);
    s.skills.swordArt = B.FORM_MILESTONES[2];
    expect(ultFormTitle(s)).toBe(B.FORMS.swordArt[2]);
    s.ascended = true;
    expect(ultFormTitle(s)).toBe(B.IMMORTAL_FORMS.swordArt[2]);
  });

  it('숨쉬기 배율은 차분한 설정에서 1로 고정되고 평소에는 지정 폭 안에서 흔들린다', () => {
    expect(breatheScale(1234, 1700, 0.013, 0, true)).toBe(1);
    const v = breatheScale(2670, 1700, 0.013, 0, false);
    expect(v).toBeGreaterThanOrEqual(1 - 0.013);
    expect(v).toBeLessThanOrEqual(1 + 0.013);
  });
});
