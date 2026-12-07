import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import {
  breatheScale,
  CUTIN_MS,
  cutinFrame,
  hitWeight,
  SHAKE_FINISHER_MS,
  SHAKE_FINISHER_PX,
  SHAKE_MAX_PX,
  shakeAt,
  ultFormTitle,
  zoomPunchAt,
} from './juice';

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

  it('hitWeight는 평타·강타·막타를 기준대로 가른다', () => {
    // 평타: 남은 체력의 작은 몫만 깎음
    expect(hitWeight({ damage: 10, foeHp: 100, foeMaxHp: 100 })).toBe('light');
    // 강타: 남은 체력을 크게 깎음
    expect(hitWeight({ damage: 30, foeHp: 100, foeMaxHp: 200 })).toBe('heavy');
    // 강타: 초식이 터진 타격
    expect(hitWeight({ damage: 5, foeHp: 500, foeMaxHp: 500, formBurst: true })).toBe('heavy');
    // 막타: 이번 일격으로 체력이 다하거나 finishing 표시가 있을 때
    expect(hitWeight({ damage: 40, foeHp: 35, foeMaxHp: 200 })).toBe('finisher');
    expect(hitWeight({ damage: 5, foeHp: 100, foeMaxHp: 100, finishing: true })).toBe('finisher');
  });

  it('shakeAt은 결정적이고, 5픽셀을 넘지 않으며, 세로 축이 큰 타원으로 감쇠한다', () => {
    expect(shakeAt(-1, 4)).toEqual({ x: 0, y: 0 });
    expect(shakeAt(300, 4, 300)).toEqual({ x: 0, y: 0 });
    expect(shakeAt(50, 0)).toEqual({ x: 0, y: 0 });

    // 같은 입력이면 같은 값
    expect(shakeAt(42, 4, 300)).toEqual(shakeAt(42, 4, 300));

    // 큰 세기를 넣어도 5픽셀을 넘지 않는다
    let maxX = 0;
    let maxY = 0;
    for (let t = 0; t < 300; t += 2) {
      const s = shakeAt(t, 12, 300);
      expect(Math.hypot(s.x, s.y)).toBeLessThanOrEqual(SHAKE_MAX_PX + 1e-6);
      maxX = Math.max(maxX, Math.abs(s.x));
      maxY = Math.max(maxY, Math.abs(s.y));
    }
    // 세로 축이 가로 축보다 크다
    expect(maxY).toBeGreaterThan(maxX * 1.4);

    // 시간이 지날수록 잦아든다
    let earlyPeak = 0;
    let latePeak = 0;
    for (let t = 0; t < 80; t += 2) earlyPeak = Math.max(earlyPeak, Math.hypot(shakeAt(t, 4, 300).x, shakeAt(t, 4, 300).y));
    for (let t = 200; t < 300; t += 2) latePeak = Math.max(latePeak, Math.hypot(shakeAt(t, 4, 300).x, shakeAt(t, 4, 300).y));
    expect(latePeak).toBeLessThan(earlyPeak * 0.25);

    // 막타(1.5px, 90ms) 범위
    const fin = shakeAt(18, SHAKE_FINISHER_PX, SHAKE_FINISHER_MS);
    expect(Math.hypot(fin.x, fin.y)).toBeGreaterThan(0);
    expect(Math.hypot(fin.x, fin.y)).toBeLessThanOrEqual(SHAKE_FINISHER_PX + 1e-6);
    expect(shakeAt(SHAKE_FINISHER_MS, SHAKE_FINISHER_PX, SHAKE_FINISHER_MS)).toEqual({ x: 0, y: 0 });
  });
});
