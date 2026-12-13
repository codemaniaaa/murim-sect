import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

function climbing() {
  return deserialize(readFileSync(new URL('../../tools/fixtures/journey/climb.json', import.meta.url), 'utf8'))!;
}

describe('지난 생의 경지까지 연속 돌파', () => {
  it('조회는 진행을 바꾸지 않고 명성으로 가능한 단계와 실제로 쓸 내공만 센다', () => {
    const s = climbing();
    const before = structuredClone(s);
    const plan = G.returnClimb(s)!;
    expect(plan).toEqual({ run: 2, from: 0, to: 3, goal: 13, cost: 124320 });
    expect(s).toEqual(before);
    const events = G.climbTogether(s, plan);
    expect(events).toEqual([1, 2, 3].map(stage => ({ type: 'breakthrough', stage })));
    expect(s.fame).toBe(before.fame);
    expect(s.qi).toBeCloseTo(before.qi - plan.cost);
    expect(s.runs.at(-1)?.returnSeconds).toBeUndefined();
    expect(G.climbTogether(s, plan)).toEqual([]);
  });

  it('한 단계씩 돌파할 때와 사건과 상태가 같고 이전 최고 경지보다 낮은 복귀 목표에서 멈춘다', () => {
    const s = climbing();
    s.peak = B.STAGE_LAST;
    s.qi = s.fame = 1e40;
    const single = structuredClone(s);
    const plan = G.returnClimb(s)!;
    expect(plan.to).toBe(13);
    const each = Array.from({ length: plan.to }, () => G.breakthrough(single)).flat();
    expect(G.climbTogether(s, plan)).toEqual(each);
    expect(s).toEqual(single);
    expect(s.stage).toBe(plan.goal);
    expect(G.returnClimb(s)).toBeNull();
    expect(G.canBreakthrough(s)).toBe(true);
    const loaded = deserialize(serialize(s))!;
    expect(loaded.runs.at(-1)?.returnSeconds).toBe(s.lifeTime);
    expect(G.returnClimb(loaded)).toBeNull();
  });

  it('합계보다 내공이 하나 모자라면 앞 단계까지만 계산하고 한 단계일 때는 직접 돌파만 허용한다', () => {
    const s = climbing();
    const amount = G.returnClimb(s)!.cost;
    s.qi = amount - 1;
    expect(G.returnClimb(s)?.to).toBe(2);
    s.qi = amount;
    expect(G.returnClimb(s)?.to).toBe(3);
    s.qi = G.breakRequirement(0)!.qi;
    const one = G.returnClimb(s)!;
    expect(one.to).toBe(1);
    expect(G.climbTogether(s, one)).toEqual([]);
    expect(G.breakthrough(s)).toHaveLength(1);
  });

  it('표시 뒤 비무로 목적지가 늘거나 내공이 줄면 재선택까지 아무것도 쓰지 않는다', () => {
    const s = climbing();
    const plan = G.returnClimb(s)!;
    s.fame = 1e9;
    expect(G.returnClimb(s)!.to).toBeGreaterThan(plan.to);
    const richer = structuredClone(s);
    expect(G.climbTogether(s, plan)).toEqual([]);
    expect(s).toEqual(richer);
    s.qi = plan.cost - 1;
    expect(G.climbTogether(s, plan)).toEqual([]);
    expect(s.qi).toBe(plan.cost - 1);
    expect(s.stage).toBe(0);
  });

  it('회차가 바뀌었거나 복귀 기록이 없거나 선계라면 일괄 돌파를 열지 않는다', () => {
    const s = climbing();
    const plan = G.returnClimb(s)!;
    for (const patch of [
      { runs: [] }, { ascended: true }, { rebirths: 3 }, { peak: 12 },
      { runs: [{ ...s.runs.at(-1)!, returnSeconds: 0 }] },
      { runs: [{ ...s.runs.at(-1)!, kind: 'kalpa' as const }] },
    ]) {
      const other = { ...s, ...patch };
      expect(G.returnClimb(other)).toBeNull();
      expect(G.climbTogether(other, plan)).toEqual([]);
    }
    expect(G.returnClimb(G.createState())).toBeNull();
  });

  it('자동 돌파에 맡기면 중복 실행을 막고 설정을 끄면 같은 단계를 직접 선택한다', () => {
    const s = climbing();
    const plan = G.returnClimb(s)!;
    s.peak = B.STAGE_AUTOMATION;
    G.setAutoBreak(s, true);
    expect(G.returnClimb(s)?.to).toBe(s.stage);
    expect(G.climbTogether(s, plan)).toEqual([]);
    G.setAutoBreak(s, false);
    expect(G.returnClimb(s)).toEqual(plan);
  });
});
