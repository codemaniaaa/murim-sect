import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { KALPA_MS } from '../timing';
import { doorPoint } from './gate';
import { kalpaBoltAt } from './moments';
import {
  GATE_END_MS, GATHER_MS, REPLAY_STRIKES_MS, TRIAL_END_MS,
  gateFrame, trialFrame,
} from './zenith';

describe('천겁과 선계의 문', () => {
  it('실시간과 다시 보기의 각 벼락은 기존 천겁 시간표를 따른다', () => {
    expect(G.kalpaBolts()).toHaveLength(B.KALPA_BOLTS);
    for (let i = 0; i < B.KALPA_BOLTS; i++) {
      const at = kalpaBoltAt(i);
      const replayAt = GATHER_MS + at * REPLAY_STRIKES_MS / KALPA_MS;
      if (i > 0) expect(trialFrame(at - 0.01, false, false).count).toBe(i);
      expect(trialFrame(at, false, false)).toMatchObject({ index: i, count: i + 1, strike: 1 });
      expect(trialFrame(replayAt - 0.01, true, false).count).toBe(i);
      expect(trialFrame(replayAt, true, false)).toMatchObject({ index: i, count: i + 1 });
    }
  });

  it('모이는 동안과 마지막 여운에는 벼락이 없다', () => {
    expect(trialFrame(0, true, false)).toMatchObject({ gathering: 0, strike: 0, clearing: 0, count: 0 });
    expect(trialFrame(TRIAL_END_MS, true, false)).toMatchObject({ gathering: 1, strike: 0, clearing: 1, count: 9 });
  });

  it('연출 줄이기에서는 처음부터 마지막까지 완성된 한 장면을 유지한다', () => {
    for (const replay of [true, false]) {
      const calm = trialFrame(0, replay, true);
      expect(calm).toMatchObject({ count: 9, strike: 0, clearing: 1 });
      expect(trialFrame(1550, replay, true)).toEqual(calm);
    }
    expect(gateFrame(0, true)).toEqual(gateFrame(GATE_END_MS, false));
  });

  it('두 문짝은 경첩에 붙어 있고 가운데부터 안쪽으로 열린다', () => {
    const hinge = doorPoint(0, 0);
    const shut = doorPoint(0, 1);
    const open = doorPoint(1, 1);
    expect(open.x).toBeGreaterThan(0);
    expect(open.x).toBeLessThan(shut.x / 3);
    expect(open.h).toBeLessThan(shut.h);
    expect(open.y * 2 + open.h).toBeCloseTo(shut.h);
    let last = 0;
    for (let ms = 0; ms <= GATE_END_MS; ms += 50) {
      const { opening } = gateFrame(ms, false);
      expect(opening).toBeGreaterThanOrEqual(last);
      expect(doorPoint(opening, 0)).toEqual(hinge);
      last = opening;
    }
    expect(last).toBe(1);
    expect(gateFrame(GATE_END_MS, false).light).toBe(0);
  });

  it('첫 천겁을 넘기면 선골을 얻고 연기에서 시작한다. 선계의 문은 아직 닫혀 있다', () => {
    const s = G.createState();
    s.ascended = s.guard = true;
    s.peak = s.stage = B.STAGE_TRIBULATION;
    s.skills.bodyGuard = 600;
    s.lifeQi = 3e20;
    const gain = G.tribulationGain(s);
    expect(gain).toBeGreaterThan(0);
    expect(G.tribulate(s)).toMatchObject([{ type: 'tribulation', gained: gain, count: 1 }]);
    expect(s.stage).toBe(B.IMMORTAL_STAGE);
    expect(s.sbone).toBe(gain);
    expect(s.guard).toBe(true);
    expect(G.trueSummitReached(s)).toBe(false);
  });
});
