import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import { CALM_REVEAL_MS, KALPA_MS, MOMENT_KINDS, MOMENT_TIMING } from '../timing';
import {
  BURST_RING_COUNT,
  BURST_RING_GAP_MS,
  burstRingDelays,
  KALPA_BOLT_MS,
  kalpaBoltAt,
  kalpaLitCount,
  momentDuration,
  momentFrame,
  momentKindOf,
  REBIRTH_BAR_COUNT,
  REBIRTH_BAR_GAP_MS,
  rebirthWashBars,
} from './moments';

describe('결정적 순간의 갈래와 시간표 (3-0 ~ 3-6)', () => {
  it('돌파는 새 경지의 초입이면 major, 숙련·대성이면 minor로 갈린다', () => {
    expect(momentKindOf({ type: 'breakthrough', stage: 1 })).toBe('minor');
    expect(momentKindOf({ type: 'breakthrough', stage: 2 })).toBe('minor');
    expect(momentKindOf({ type: 'breakthrough', stage: 3 })).toBe('major');
    expect(momentKindOf({ type: 'breakthrough', stage: B.IMMORTAL_STAGE })).toBe('major');
    expect(momentKindOf({ type: 'breakthrough', stage: B.IMMORTAL_STAGE + 1 })).toBe('minor');
  });

  it('큰 순간 다섯은 timing.ts의 갈래로 매핑되고 그 밖의 사건은 null이다', () => {
    expect(momentKindOf({ type: 'rebirth', gained: 1, bone: 1, count: 1 })).toBe('rebirth');
    expect(momentKindOf({ type: 'summit', time: 100 })).toBe('summit');
    expect(momentKindOf({ type: 'ascend', root: 1 })).toBe('ascend');
    expect(momentKindOf({ type: 'tribulation', gained: 1, sbone: 1, count: 1 })).toBe('kalpa');
    expect(momentKindOf({ type: 'trueSummit', time: 200 })).toBe('gate');
    expect(momentKindOf({ type: 'forge', weapon: 1 })).toBeNull();
  });

  it.each(MOMENT_KINDS)('%s 순간은 timing.ts의 gatherMs와 stampAt을 정확히 따른다', (kind) => {
    const t = MOMENT_TIMING[kind];
    expect(momentFrame(kind, -1, false)).toBeNull();
    expect(momentFrame(kind, momentDuration(kind, false), false)).toBeNull();

    const g = momentFrame(kind, t.gatherMs * 0.5, false)!;
    expect(g.phase).toBe('gather');
    expect(g.stroke).toBe(0);

    if (t.strokeMs > 0) {
      const mid = momentFrame(kind, t.gatherMs + t.strokeMs * 0.5, false)!;
      expect(mid.phase).toBe('stroke');
      expect(mid.stroke).toBeCloseTo(0.5, 4);
      expect(mid.strokeAlpha).toBe(1);
    }

    const atStamp = momentFrame(kind, t.stampAt, false)!;
    expect(atStamp.phase).toBe('dry');
    expect(atStamp.stroke).toBe(1);
    expect(atStamp.strokeAlpha).toBeCloseTo(1, 4);

    const late = momentFrame(kind, t.stampAt + 500, false)!;
    expect(late.phase).toBe('dry');
    expect(late.strokeAlpha).toBeLessThan(1);
    expect(late.strokeAlpha).toBeGreaterThan(0);
  });

  it('환골탈태는 80ms 틈으로 세 줄이 위에서 아래로 내려오고 600ms에 마친다', () => {
    const start = rebirthWashBars(0);
    expect(start).toHaveLength(REBIRTH_BAR_COUNT);
    expect(start.every((b) => b.alpha === 0)).toBe(true);

    const early = rebirthWashBars(REBIRTH_BAR_GAP_MS * 0.5);
    expect(early[0].progress).toBeGreaterThan(0);
    expect(early[1].progress).toBe(0);
    expect(early[2].progress).toBe(0);

    const mid = rebirthWashBars(300);
    expect(mid[0].progress).toBeGreaterThan(mid[1].progress);
    expect(mid[1].progress).toBeGreaterThan(mid[2].progress);
    expect(mid.every((b) => b.alpha > 0)).toBe(true);

    const end = rebirthWashBars(MOMENT_TIMING.rebirth.strokeMs);
    expect(end.every((b) => b.progress === 1 && b.alpha === 0)).toBe(true);

    const fMid = momentFrame('rebirth', MOMENT_TIMING.rebirth.gatherMs + 300, false)!;
    expect(fMid.cover).toBeCloseTo(0.5, 4);
    const fDry = momentFrame('rebirth', MOMENT_TIMING.rebirth.stampAt + 500, false)!;
    expect(fDry.cover).toBeCloseTo(0.5, 4);
  });

  it('천겁은 번개 아홉 줄기가 떨어질 때마다 금니 점이 하나씩 늘어난다', () => {
    expect(kalpaBoltAt(0)).toBe(0);
    expect(kalpaBoltAt(B.KALPA_BOLTS - 1)).toBeCloseTo(KALPA_MS - KALPA_BOLT_MS, 4);
    expect(kalpaLitCount(-1)).toBe(0);
    expect(kalpaLitCount(0)).toBe(1);
    expect(kalpaLitCount(KALPA_MS - KALPA_BOLT_MS)).toBe(B.KALPA_BOLTS);
    expect(kalpaLitCount(KALPA_MS)).toBe(B.KALPA_BOLTS);

    const during = momentFrame('kalpa', kalpaBoltAt(4) + 1, false)!;
    expect(during.phase).toBe('gather');
    expect(during.kalpaLit).toBe(5);
  });

  it('연출 줄이기(calm)에서는 모든 순간이 획이 그어진 채로 CALM_REVEAL_MS에 걸쳐 나타난다', () => {
    for (const kind of MOMENT_KINDS) {
      const half = momentFrame(kind, CALM_REVEAL_MS * 0.5, true)!;
      expect(half.gather).toBe(0);
      expect(half.dim).toBe(0);
      expect(half.stroke).toBe(1);
      expect(half.strokeAlpha).toBeCloseTo(0.5, 4);

      const peak = momentFrame(kind, CALM_REVEAL_MS, true)!;
      expect(peak.stroke).toBe(1);
      expect(peak.strokeAlpha).toBeCloseTo(1, 4);

      if (kind === 'kalpa') expect(peak.kalpaLit).toBe(B.KALPA_BOLTS);
      expect(momentFrame(kind, momentDuration(kind, true), true)).toBeNull();
    }
  });

  it('연출 줄이기에서는 마르는 동안에도 획이 커지지 않는다. 일원상이 250에서 285로 자랐었다', () => {
    for (const kind of MOMENT_KINDS) {
      const total = momentDuration(kind, true);
      // 나타나는 동안과 마르는 동안을 고루 짚는다. 마르는 몫(dry)은 오르지만 번지는 몫(spread)은 0에 머문다
      for (let i = 0; i < 20; i++) {
        const frame = momentFrame(kind, (total * i) / 20, true)!;
        expect(frame.spread).toBe(0);
      }
      const late = momentFrame(kind, total - 1, true)!;
      expect(late.dry).toBeGreaterThan(0.9);
      expect(late.spread).toBe(0);
    }
  });

  it('연출을 줄이지 않았으면 획이 마르는 만큼 번진다', () => {
    for (const kind of MOMENT_KINDS) {
      const t = MOMENT_TIMING[kind];
      expect(momentFrame(kind, t.gatherMs * 0.5, false)!.spread).toBe(0);
      expect(momentFrame(kind, t.stampAt, false)!.spread).toBe(0);
      const late = momentFrame(kind, t.stampAt + 500, false)!;
      expect(late.spread).toBeGreaterThan(0);
      expect(late.spread).toBe(late.dry);
    }
  });

  it('기운이 터질 때의 고리는 셋이 140ms 틈으로 퍼지고, 연출 줄이기에서는 하나도 없다', () => {
    expect(burstRingDelays(false)).toEqual([0, BURST_RING_GAP_MS, BURST_RING_GAP_MS * 2]);
    expect(burstRingDelays(false)).toHaveLength(BURST_RING_COUNT);
    expect(burstRingDelays(true)).toEqual([]);
  });
});
