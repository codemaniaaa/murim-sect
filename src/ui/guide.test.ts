import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { GUIDE_STEPS, freshStart, placeNote, resumeStep } from './guide';

describe('길잡이', () => {
  it('갓 시작한 진행에서만 저절로 시작한다', () => {
    expect(resumeStep(null, true)).toBe(0);
    expect(resumeStep(null, false)).toBe(-1);
  });

  it('적어 둔 자리에서 이어 본다', () => {
    expect(resumeStep('3', false)).toBe(3);
    expect(resumeStep('done', true)).toBe(-1);
    // 알 수 없는 값이면 다 본 것으로 친다
    expect(resumeStep('99', true)).toBe(-1);
    expect(resumeStep('x', true)).toBe(-1);
  });

  it('새 진행은 갓 시작한 것이고, 조금이라도 나아갔으면 아니다', () => {
    const s = G.createState();
    expect(freshStart(s)).toBe(true);
    s.time = 600;
    expect(freshStart(s)).toBe(false);
    const risen = G.createState();
    risen.peak = 1;
    expect(freshStart(risen)).toBe(false);
  });

  it('처음에는 첫 쪽지만 볼 때가 됐고, 한 것은 없다', () => {
    const s = G.createState();
    expect(GUIDE_STEPS.map((step) => step.done(s))).toEqual(GUIDE_STEPS.map(() => false));
    expect(GUIDE_STEPS[0].ready(s)).toBe(true);
    expect(GUIDE_STEPS[3].ready(s)).toBe(false);
    expect(GUIDE_STEPS[4].ready(s)).toBe(false);
    expect(GUIDE_STEPS[5].ready(s)).toBe(false);
  });

  it('차례대로 하면 쪽지가 하나씩 넘어간다', () => {
    const s = G.createState();
    s.qi = 1e9;
    G.boostBreath(s);
    expect(GUIDE_STEPS[0].done(s)).toBe(true);
    G.buySkill(s, 'mentalArt', 2);
    expect(GUIDE_STEPS[1].done(s)).toBe(true);
    G.buySkill(s, 'mentalArt', B.SWORD_UNLOCK_LEVEL);
    expect(GUIDE_STEPS[2].done(s)).toBe(true);
    expect(GUIDE_STEPS[3].ready(s)).toBe(true);
    G.challenge(s);
    expect(GUIDE_STEPS[3].ready(s)).toBe(false);
    expect(GUIDE_STEPS[3].done(s)).toBe(false);
    G.advance(s, 30);
    expect(GUIDE_STEPS[3].done(s)).toBe(false);
    expect(GUIDE_STEPS[3].ready(s)).toBe(true);
    G.buySkill(s, 'swordArt', 7);
    G.challenge(s);
    G.advance(s, 30);
    expect(GUIDE_STEPS[3].done(s)).toBe(true);
    s.fame = 1e9;
    expect(GUIDE_STEPS[4].ready(s)).toBe(true);
    G.breakthrough(s);
    expect(GUIDE_STEPS[4].done(s)).toBe(true);
    expect(GUIDE_STEPS[5].ready(s)).toBe(true);
  });
});

describe('쪽지의 자리', () => {
  const note = { width: 364, height: 188 };
  /** 넓은 창(2541×1227). 화면 틀이 한가운데에 놓여 왼쪽에 465픽셀의 빈자리가 있다 */
  const wide = { frame: { left: 465, width: 1612 }, viewHeight: 1227 };
  const buy = { left: 541, top: 786, width: 190, height: 45 };
  /** 화면에서 잰 쪽지의 왼쪽 끝 */
  const onScreen = (place: { left: number }, origin: { left: number }) => place.left + origin.left;

  it('화면 틀이 창 한가운데에 있어도 짚을 것 바로 곁에 놓인다', () => {
    // 기준점이 문서의 왼쪽 위일 때. 틀의 왼쪽 빈자리만큼 어긋나던 자리다
    const origin = { left: 0, top: 0 };
    const place = placeNote({ ...wide, origin, target: buy, note, prefer: 'below' });
    const mid = buy.left + buy.width / 2;
    expect(place.side).toBe('below');
    expect(onScreen(place, origin)).toBe(465 + 8);
    expect(place.top).toBe(buy.top + buy.height + 12);
    // 화살표가 짚을 것의 가운데를 가리킨다
    expect(onScreen(place, origin) + place.arrow).toBe(mid);
  });

  it('기준점이 어디든 화면에서는 같은 자리다', () => {
    const target = { left: 1443, top: 637, width: 100, height: 54 };
    const fromPage = placeNote({ ...wide, origin: { left: 0, top: 0 }, target, note, prefer: 'above' });
    const fromFrame = placeNote({ ...wide, origin: { left: 465, top: 0 }, target, note, prefer: 'above' });
    expect(fromFrame.left + 465).toBe(fromPage.left);
    expect(fromFrame.top).toBe(fromPage.top);
    expect(fromFrame.arrow).toBe(fromPage.arrow);
    // 쪽지의 가운데가 짚을 것의 가운데에 온다
    expect(fromPage.left + note.width / 2).toBe(target.left + target.width / 2);
    expect(fromPage.top).toBe(target.top - 12 - note.height);
  });

  it('굴린 화면에서는 기준점이 위로 올라간 만큼 더 내린다', () => {
    const target = { left: 600, top: 300, width: 100, height: 40 };
    const still = placeNote({ ...wide, origin: { left: 0, top: 0 }, target, note, prefer: 'below' });
    const scrolled = placeNote({ ...wide, origin: { left: 0, top: -250 }, target, note, prefer: 'below' });
    expect(scrolled.top - still.top).toBe(250);
    expect(scrolled.left).toBe(still.left);
  });

  it('쪽지가 화면 틀의 좌우를 벗어나지 않는다', () => {
    const origin = { left: 0, top: 0 };
    const right = placeNote({ ...wide, origin, target: { left: 2000, top: 600, width: 60, height: 30 }, note, prefer: 'above' });
    expect(onScreen(right, origin) + note.width).toBe(465 + 1612 - 8);
    // 화살표는 쪽지의 모서리를 넘지 않는다
    expect(right.arrow).toBeLessThanOrEqual(note.width - 14);
  });

  it('정해 둔 쪽에 자리가 없으면 반대쪽에 놓는다', () => {
    const origin = { left: 0, top: 0 };
    const low = placeNote({ ...wide, origin, target: { left: 600, top: 1150, width: 100, height: 40 }, note, prefer: 'below' });
    expect(low.side).toBe('above');
    const high = placeNote({ ...wide, origin, target: { left: 600, top: 40, width: 100, height: 40 }, note, prefer: 'above' });
    expect(high.side).toBe('below');
  });

  it('좁은 화면에서는 띠로 붙는다. 짚을 것이 아래쪽이면 위 끝에, 아니면 아래 끝에', () => {
    const narrow = { frame: { left: 0, width: 400 }, viewHeight: 800, origin: { left: 0, top: -120 }, note: { width: 384, height: 150 } };
    const low = placeNote({ ...narrow, target: { left: 20, top: 600, width: 100, height: 40 }, prefer: 'above' });
    expect(low.side).toBe('none');
    expect(low.left).toBe(8);
    expect(low.top).toBe(8 + 120);
    const high = placeNote({ ...narrow, target: { left: 20, top: 100, width: 100, height: 40 }, prefer: 'below' });
    expect(high.top).toBe(800 - 150 - 8 + 120);
    // 짚을 것이 보이지 않으면 넓은 화면에서도 아래 끝에 띠로 붙인다
    expect(placeNote({ ...wide, origin: { left: 0, top: 0 }, target: null, note, prefer: 'above' }).side).toBe('none');
  });
});
