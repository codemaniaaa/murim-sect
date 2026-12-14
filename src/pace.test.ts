import { describe, expect, it } from 'vitest';
import * as B from './core/balance';
import * as G from './core/game';
import { deserialize, exportSave, importSave, serialize } from './core/save';
import { Pace, parseSpeed, SECLUSION_MIN } from './pace';

const SAVED = 1_800_000_000_000;

describe('주소의 수련 배속', () => {
  it.each([null, '', '0', '-1', 'NaN', 'Infinity', '10배'])('배속 %s을 쓸 수 없으면 1배속이다', (value) => {
    expect(parseSpeed(value)).toBe(1);
  });

  it.each([['0.01', 0.1], ['0.5', 0.5], ['10', 10], ['200', 200], ['999', 200]] as const)(
    '배속 %s을 0.1~200배 범위에 맞춘다', (value, expected) => {
      expect(parseSpeed(value)).toBe(expected);
    },
  );
});

/** 문파가 서고 자동 비무가 도는 진행. 틱마다 내공과 은자, 비무가 함께 움직인다 */
function played(): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_HALLS) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.qi = 5e6;
  s.fame = 0;
  s.skills = { mentalArt: 60, swordArt: 45, footwork: 40, bodyGuard: 40 };
  s.disciples = [12, 3, 0, 0];
  s.time = 9_000;
  G.fillAnnals(s);
  return s;
}

/** 저장한 지 seconds초 뒤에 연다. 실제 화면과 같은 차례로 들어선다 */
function open(text: string, seconds: number): { state: G.GameState; pace: Pace; clock: { now: number }; settled: number[] } {
  const state = deserialize(text)!;
  const clock = { now: SAVED + seconds * 1000 };
  const pace = new Pace(clock.now, SAVED);
  const settled: number[] = [];
  pace.enter(
    () => clock.now,
    (away) => {
      settled.push(away);
      G.seclude(state, away);
    },
  );
  return { state, pace, clock, settled };
}

describe('들어설 때의 정산', () => {
  const text = serialize(played(), SAVED);

  it.each([59, 60])('저장한 지 %i초 뒤에 열면 그 시간을 틱으로 한 번 정산한다', (seconds) => {
    const { state, settled } = open(text, seconds);
    // 같은 길이를 켜 둔 채로 돌린 것과 한 치도 다르지 않다
    const kept = deserialize(text)!;
    G.advance(kept, seconds);
    expect(settled).toEqual([seconds]);
    expect(state).toEqual(kept);
    expect(state.time).toBeCloseTo(9_000 + seconds, 6);
    expect(state.qi).toBe(kept.qi);
    expect(state.qi).toBeGreaterThan(deserialize(text)!.qi);
  });

  it('59초와 60초 사이에 받는 것이 끊기지 않는다. 전에는 59초에 아무것도 받지 못했다', () => {
    const short = open(text, 59).state;
    const long = open(text, 60).state;
    expect(long.time - short.time).toBeCloseTo(1, 6);
    expect(short.lifeQi).toBeGreaterThan(deserialize(text)!.lifeQi);
    expect(long.lifeQi).toBeGreaterThan(short.lifeQi);
  });

  it('저장하자마자 열면 정산할 것이 없다', () => {
    const { state, settled } = open(text, 0);
    expect(settled).toEqual([]);
    expect(state).toEqual(deserialize(text));
  });

  it.each([0, 59, 60])('%i초 뒤에 열었을 때 정산한 시간을 첫 화면의 틱이 다시 세지 않는다', (seconds) => {
    const { state, pace, clock } = open(text, seconds);
    const time = state.time;
    // 들어선 그 순간의 첫 틱에는 흐른 시간이 없다
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
    expect(pace.away(clock.now)).toBe(0);
    // 그 뒤로는 실제로 흐른 만큼만 돈다
    clock.now += 100;
    expect(pace.step(clock.now)).toEqual({ ticks: 1 });
    clock.now += 250;
    expect(pace.step(clock.now)).toEqual({ ticks: 2 });
    expect(state.time).toBe(time);
  });

  it('타이틀 화면에 머문 시간도 자리를 비운 시간에 든다', () => {
    const state = deserialize(text)!;
    const clock = { now: SAVED + 20_000 };
    const pace = new Pace(clock.now, SAVED);
    // 타이틀 화면에서 25초를 머물다 들어선다
    clock.now += 25_000;
    expect(pace.away(clock.now)).toBe(45);
    const settled: number[] = [];
    pace.enter(() => clock.now, (away) => { settled.push(away); G.seclude(state, away); });
    expect(settled).toEqual([45]);
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
  });

  it('정산하는 데 걸린 시간은 정산이 끝난 뒤부터 다시 센다', () => {
    const clock = { now: SAVED + 3_600_000 };
    const pace = new Pace(clock.now, SAVED);
    pace.enter(() => clock.now, () => { clock.now += 400; });
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
  });

  it('깊은 폐관의 기준은 그대로다. 10분이 안 되게 비운 것은 복귀 화면 없이 틱으로만 돈다', () => {
    const { state } = open(text, 59);
    // 복귀 화면을 펼치는 조건(ui.onSeclusion)은 이 값을 넘는 폐관이다
    expect(59).toBeLessThanOrEqual(B.SECLUSION_DEEP_AFTER);
    // 깊은 폐관에서 돌아올 때 두는 쉼도 붙지 않는다
    const kept = deserialize(text)!;
    G.advance(kept, 59);
    expect(state.rest).toBe(kept.rest);
  });
});

describe('진행을 통째로 바꾼 뒤', () => {
  it('타이틀 화면에서 저장을 가져오면, 원래 저장과 가져온 파일의 부재 시간을 주지 않는다', () => {
    // 이 브라우저의 저장은 두 시간 전의 것이고, 가져올 파일은 이틀 전에 내보낸 것이다
    const clock = { now: SAVED + 2 * 3600 * 1000 };
    const pace = new Pace(clock.now, SAVED);
    expect(pace.away(clock.now)).toBe(7200);
    const imported = importSave(exportSave(played(), SAVED - 48 * 3600 * 1000))!;
    const before = structuredClone(imported);
    pace.reset(clock.now);
    expect(pace.away(clock.now)).toBe(0);
    clock.now += 30_000;
    const settled: number[] = [];
    pace.enter(() => clock.now, (away) => { settled.push(away); G.seclude(imported, away); });
    expect(settled).toEqual([]);
    expect(imported).toEqual(before);
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
  });

  it('돌던 중에 가져오면 그 순간부터 새로 센다', () => {
    const clock = { now: SAVED };
    const pace = new Pace(clock.now, null);
    pace.enter(() => clock.now, () => {});
    clock.now += 3_050;
    pace.reset(clock.now);
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
    clock.now += 100;
    expect(pace.step(clock.now)).toEqual({ ticks: 1 });
  });
});

describe('돌고 있는 동안', () => {
  it('한 틱이 못 된 시간은 다음으로 넘긴다', () => {
    const clock = { now: SAVED };
    const pace = new Pace(clock.now, null);
    clock.now += 50;
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
    clock.now += 50;
    expect(pace.step(clock.now)).toEqual({ ticks: 1 });
  });

  it('10배속이어도 재접속과 절전 뒤의 폐관 시간은 실제로 흐른 만큼만 정산한다', () => {
    const now = SAVED + 601_000;
    const pace = new Pace(now, SAVED, 10);
    const settled: number[] = [];
    pace.enter(() => now, (away) => settled.push(away));
    expect(settled).toEqual([601]);
    expect(pace.step(now + 100)).toEqual({ ticks: 10 });
    expect(pace.step(now + 601_100)).toEqual({ seclude: 601 });
  });

  it('1분 넘게 끊겼으면 틱 대신 폐관으로 넘긴다', () => {
    const clock = { now: SAVED };
    const pace = new Pace(clock.now, null);
    clock.now += SECLUSION_MIN * 1000 - 100;
    expect(pace.step(clock.now)).toEqual({ ticks: 599 });
    clock.now += SECLUSION_MIN * 1000;
    expect(pace.step(clock.now)).toEqual({ seclude: 60 });
  });

  it('시계가 뒤로 가도 틱을 거꾸로 돌리지 않는다', () => {
    const clock = { now: SAVED };
    const pace = new Pace(clock.now, null);
    clock.now -= 5_000;
    expect(pace.step(clock.now)).toEqual({ ticks: 0 });
    clock.now += 100;
    expect(pace.step(clock.now)).toEqual({ ticks: 1 });
  });
});
