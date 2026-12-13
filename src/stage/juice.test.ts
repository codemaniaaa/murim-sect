import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { impactFrame } from './combat-art';
import { bandScale, bannerLayout, finishCutin, portraitBox } from './form-cutin';
import {
  breatheScale,
  CUTIN_MS,
  cutinFrame,
  formSpeed,
  ULT_CONTACT_MS,
  HITSTOP_ULT_MS,
  hitWeight,
  finishFrame,
  SHAKE_FINISHER_MS,
  SHAKE_FINISHER_PX,
  SHAKE_MAX_PX,
  shakeAt,
  ultFormTitle,
  zoomPunchAt,
} from './juice';

describe('무대 타격감과 절초 컷인 계산', () => {
  it('강타·절초·막타는 바깥으로 퍼지며 흐려지고 반 초 안에 걷힌다', () => {
    for (const kind of ['heavy', 'ultimate', 'finisher'] as const) {
      expect(impactFrame(-1, kind)).toBeNull();
      const early = impactFrame(20, kind)!;
      const late = impactFrame(195, kind)!;
      expect(late.reach).toBeGreaterThan(early.reach);
      expect(late.alpha).toBeLessThan(early.alpha);
      expect(impactFrame(500, kind)).toBeNull();
    }
    expect(impactFrame(0, 'finisher')!.rays).toBeGreaterThan(impactFrame(0, 'heavy')!.rays);
  });

  it.each(['phoenix', 'dragon'])('절초 그림 %s는 두 눈이 나란히 놓인 3대 1 원화다', async id => {
    const info = await sharp(`public/assets/cutin-${id}.webp`).metadata();
    expect([info.format, info.width, info.height]).toEqual(['webp', 1200, 400]);
  });

  it('펼치고 접을 때 대결 띠 아래에 두 시선과 초식 이름, 낙관이 모두 남는다', () => {
    for (const width of [160, 230, 280, 320, 390, 500, 620, 1300, 2048]) {
      for (const age of [85, 170, 350, 700, 1010]) {
        const { alpha, drift } = cutinFrame(age)!;
        const layout = bannerLayout(width, age, true, alpha);
        const { top, left, height, span, labelX, maxText, seal, picture } = layout;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(top).toBeGreaterThan(62 * bandScale(width, alpha));
        expect(labelX + maxText / 2 + drift * .42 + seal * 1.24).toBeLessThan(span * .98);
        if (!picture) continue;
        const box = portraitBox(layout, drift);
        expect(box.x + box.width * .22).toBeGreaterThan(span * .04);
        expect(box.x + box.width * .76).toBeLessThan(labelX - maxText / 2);
        expect(box.y + box.height * .36).toBeGreaterThan(0);
        expect(box.y + box.height * .54).toBeLessThan(height);
      }
    }
  });

  it('그림을 못 받으면 두 줄의 글자만 대결 띠 아래에 놓는다', () => {
    expect(bannerLayout(620, 0, false)).toMatchObject({ picture: false, height: 54, top: 67 });
  });

  it('꽂히는 순간까지 무대만 감속하고 짧은 정지 뒤 원래 속도로 돌아온다', () => {
    expect(formSpeed(-1)).toBe(1);
    expect(formSpeed(0)).toBe(.24);
    expect(cutinFrame(ULT_CONTACT_MS)!.reveal).toBe(1);
    expect(formSpeed(ULT_CONTACT_MS + HITSTOP_ULT_MS)).toBe(.24);
    expect(formSpeed(300)).toBeGreaterThan(.24);
    expect(formSpeed(300)).toBeLessThan(formSpeed(400));
    expect(formSpeed(475)).toBe(1);
  });

  it('판정이 빠르면 컷인을 일찍 걷고 늦으면 원래 끝나는 시각을 넘기지 않는다', () => {
    expect(finishCutin(0)).toBe(620);
    expect(finishCutin(540)).toBe(780);
    expect(finishCutin(1000)).toBe(CUTIN_MS);
  });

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

  it('연출을 줄이면 움직이지 않는 초식과 피해량만 같은 시간 동안 남긴다', () => {
    const fixed = { reveal: 1, alpha: 1, drift: 0 };
    expect(cutinFrame(0, CUTIN_MS, true)).toEqual(fixed);
    expect(cutinFrame(CUTIN_MS - 1, CUTIN_MS, true)).toEqual(fixed);
    expect(cutinFrame(CUTIN_MS, CUTIN_MS, true)).toBeNull();
  });

  it('절초 컷인은 초반에 쓸려 나오고 중반에 머문 뒤 말라 사라진다', () => {
    expect(cutinFrame(-1)).toBeNull();
    expect(cutinFrame(CUTIN_MS)).toBeNull();
    const early = cutinFrame(40)!;
    const mid = cutinFrame(300)!;
    const late = cutinFrame(CUTIN_MS - 60)!;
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

  it('화면에 뜨는 피해가 남은 체력보다 커도 판정 전에는 강타까지만 낸다', () => {
    expect(hitWeight({ damage: 10, foeHp: 100 })).toBe('light');
    expect(hitWeight({ damage: 30, foeHp: 100 })).toBe('heavy');
    expect(hitWeight({ damage: 5, foeHp: 500, formBurst: true })).toBe('heavy');
    expect(hitWeight({ damage: 40, foeHp: 35 })).toBe('heavy');
  });

  it('일반 상대와 맞수가 모두 판정 뒤에 물러나고, 주인공이 이겼을 때만 무릎을 꿇는다', () => {
    const at = (ms: number) => finishFrame(ms, 'win', false, false, true);
    expect(at(0)?.action).toBe('hit');
    expect(at(450)).toMatchObject({ pose: 'stance', action: 'bow', alpha: 1 });
    expect(at(950)!.alpha).toBeLessThan(1);
    expect(at(1100)).toBeNull();
    expect(finishFrame(90, 'win', false, false)?.action).toBe('hit');
    expect(finishFrame(200, 'win', false, false)).toMatchObject({ action: 'bow', alpha: 1 });
    expect(finishFrame(90, 'defeated', false, false)?.action).toBe('attack');
    expect(finishFrame(200, 'defeated', false, false)?.action).toBeNull();
    expect(finishFrame(90, 'timeout', false, false)?.action).toBeNull();
    expect(finishFrame(250, 'win', false, true, true)).toBeNull();
  });

  it('체력 소진 때는 물러서고 시간 초과 때는 서로 자세만 거둔다', () => {
    const lost = finishFrame(90, 'defeated', false, false, true)!;
    expect(lost.pose).toBe('hit');
    expect(lost.heroShift).toBeLessThan(-8);
    expect(lost.action).toBe('attack');
    expect(finishFrame(420, 'defeated', false, false, true)).toMatchObject({ action: null, pose: 'stance' });
    expect(finishFrame(90, 'timeout', false, false, true)).toMatchObject({ action: null, heroShift: 0, pose: 'stance' });
  });

  it('판정 직후의 자세를 붙든 뒤 상대와 그림자를 함께 걷는다', () => {
    const at = (t: number) => finishFrame(t, 'win', true, false);
    expect(at(96)).toEqual(at(0));
    expect(at(0)).toMatchObject({ pose: 'attack', alpha: 1, recoil: 0 });
    expect(at(240)!.recoil).toBeGreaterThan(0);
    expect(at(500)!.alpha).toBeLessThan(at(240)!.alpha);
    expect(at(500)!.pose).toBe('stance');
    expect(at(606)).toBeNull();
    expect(finishFrame(420, 'win', false, false)).toBeNull();
    expect(finishFrame(0, 'win', false, true)).toBeNull();
    expect(finishFrame(20, 'timeout', false, false)).toMatchObject({ pose: 'stance', recoil: 0, swing: -1 });
    expect(finishFrame(20, 'defeated', false, false)).toMatchObject({ pose: 'hit', recoil: 0, swing: -1 });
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
