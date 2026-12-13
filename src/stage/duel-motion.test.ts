import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STORY_FOES, type DuelState } from '../core/game';
import { arenaCrop, arenaFile, arenaFor, rivalSizes } from './arena';
import sprites from './sprites.json';
import { DuelMotion } from './duel-motion';

function match(): DuelState {
  return { foe: 95, elapsed: 0, repeat: false, heroHp: 100, foeHp: 100 };
}

describe('비무 동작과 타격', () => {
  it('첫 수가 각 비무의 준비 자세에서 시작되고 대회 중 같은 객체의 다음 판에도 초기화된다', () => {
    const clock = new DuelMotion();
    const duel = match();
    const step = (dt = 0.05) => clock.advance(duel, dt, 2, 1.8, 310, 1, false)!;
    const first = step();
    expect(first.started).toBe(true);
    expect(first.hero.hit).toBe(false);
    expect(first.hero.swing).toBe(-1);
    expect(first.foe.swing).toBe(-1);
    expect(first.heroShift).toBe(0);
    for (let i = 0; i < 3; i++) expect(step().hero.hit).toBe(false);
    expect(step().hero.hit).toBe(true);
    expect(step(0).hero.hit).toBe(false);
    expect(clock.advance(match(), 0.05, 2, 1.8, 310, 1, false)).toEqual(first);
    duel.tour = true;
    step();
    step();
    duel.foe++;
    expect(step()).toEqual(first);
    expect(clock.advance(null, 0, 0, 0, 0, 1, false)).toBeNull();
    expect(step()).toEqual(first);
  });

  it('공속이 달라져도 동작은 이어지며 멈춘 동안 중복 타격이 없다', () => {
    const clock = new DuelMotion();
    const duel = match();
    const step = (dt: number, speed: number) => clock.advance(duel, dt, speed, 1, 250, 1, false)!;
    step(0, 1);
    for (let i = 0; i < 6; i++) expect(step(0.05, 1).hero.hit).toBe(false);
    const strike = step(0.015, 20);
    expect(strike.hero.hit).toBe(true);
    expect(strike.hero.clock).toBeCloseTo(0.21);
    expect(strike.heroShift).toBeGreaterThan(80);
    for (let i = 0; i < 5; i++) {
      const frozen = step(0, 0.5);
      expect(frozen.hero.hit).toBe(false);
      expect(frozen.heroShift).toBe(strike.heroShift);
    }
    expect(duel).toEqual(match());
  });

  it.each([20, 60, 120])('%i fps에서 양쪽의 타격 수가 같고 좁은 무대에서도 두 인물 사이가 남는다', fps => {
    const duel = match();
    const clock = new DuelMotion();
    let hits = 0;
    let counters = 0;
    let together = false;
    for (let i = 0; i <= 5 * fps; i++) {
      const frame = clock.advance(duel, 1 / fps, 10, 10, 132, 0.6, false)!;
      hits += Number(frame.hero.hit);
      counters += Number(frame.foe.hit);
      if (frame.heroShift > 1 && frame.foeShift > 1) together = true;
      expect(132 - frame.heroShift - frame.foeShift).toBeGreaterThanOrEqual(75.59);
    }
    expect(together).toBe(true);
    expect([hits, counters]).toEqual([10, 9]);
  });

  it.each([20, 30, 60, 120])('%i fps에서 같은 수를 피하고 바로 다음 공격으로 한 번만 되친다', fps => {
    for (const [speed, expected] of [[1.8, [1, 3, 9]], [0.8, [2, 7]], [0.6, [6, 9]], [1, []]] as const) {
      const duel = match();
      const clock = new DuelMotion();
      const counters = [];
      let evades = 0;
      let hits = 0;
      for (let i = 0; i <= 5 * fps; i++) {
        const frame = clock.advance(duel, 1 / fps, 2, speed, 300, 1, false)!;
        if (frame.foe.hit && frame.move === 'evade') evades++;
        if (!frame.hero.hit) continue;
        hits++;
        if (frame.move === 'counter') counters.push(frame.hero.index);
        else expect(frame.move).toBe('strike');
        const still = clock.advance(duel, 0, 2, speed, 300, 1, false)!;
        expect(still.hero.hit).toBe(false);
        expect(still.move).toBe(frame.move);
      }
      expect(hits).toBe(10);
      expect(counters).toEqual(expected);
      expect(evades).toBe(expected.length);
      expect(duel).toEqual(match());
    }
  });

  it.each(['대회 다음 판', '반복전', '연출 줄이기', '절초'])('%s에 회피나 다음 반격을 넘기지 않는다', reason => {
    const duel = { ...match(), tour: true };
    const clock = new DuelMotion();
    const step = (blocked = false) => clock.advance(duel, 0.05, 2, 1.8, 300, 1,
      blocked && reason === '연출 줄이기', !(blocked && reason === '절초'))!;
    step();
    for (let i = 0; i < 7; i++) step();
    expect(step().move).toBe('evade');
    if (reason === '대회 다음 판') duel.foe++;
    if (reason === '반복전') duel.repeat = true;
    expect(step(true).move).toBeNull();
    duel.repeat = false;
    const frames = Array.from({ length: 5 }, () => step());
    expect(frames.find(frame => frame.hero.hit)?.move).toBe('strike');
  });

  it.each([20, 60, 120])('%i fps에서 상대가 첫 타격에 젖혀지고 다음 수를 내며 맞붙을 때는 공격을 마친다', fps => {
    const duel = match();
    const clock = new DuelMotion();
    const attack = (dt: number, enabled = true) => clock.advance(duel, dt, 2, 1, 300, 1, false, enabled)!;
    expect(attack(0).opponentMove).toBeNull();
    const hits = [];
    let strikes = 0;
    for (let i = 0; i < 2 * fps; i++) {
      const frame = attack(1 / fps);
      if (frame.hero.hit) {
        hits.push(frame.opponentMove);
        const frozen = attack(0);
        expect(frozen.opponentMove).toBe(frame.opponentMove);
        expect(frozen.hero.hit).toBe(false);
        expect(attack(0, false).opponentMove).toBeNull();
      }
      if (frame.foe.hit) {
        strikes++;
        expect(frame.opponentMove).toBe('attack');
      }
    }
    expect(hits).toEqual(['hit', 'attack', 'hit', 'attack']);
    expect(strikes).toBe(2);
    duel.repeat = true;
    for (let i = 0; i < fps; i++) expect(attack(1 / fps).opponentMove).toBeNull();
  });

  it('연출 줄이기에서 타격 박자만 유지한다', () => {
    const duel = match();
    const clock = new DuelMotion();
    let hit = false;
    for (let i = 0; i <= 60; i++) {
      const frame = clock.advance(duel, 1 / 60, 1, 1, 300, 1, true)!;
      hit ||= frame.hero.hit;
      expect(frame.move).toBeNull();
      expect(frame.opponentMove).toBeNull();
      expect(frame.heroShift).toBe(0);
      expect(frame.foeShift).toBe(0);
    }
    expect(hit).toBe(true);
  });
});

describe('결전지', () => {
  it('맞수마다 공격과 패배 자세가 다르고 몸을 낮추어 인사한다', () => {
    const files = new Set<string>();
    for (const foe of STORY_FOES) {
      const { id } = arenaFor(foe)!;
      expect(rivalSizes[id].bow).toBeLessThan(rivalSizes[id].attack);
      for (const key of ['attack', 'bow'] as const) {
        const frame = sprites.rivalActions[id][key];
        expect(frame.file).toBe(`rival-action-${id}-${key}.webp`);
        expect(existsSync('public/assets/' + frame.file)).toBe(true);
        expect(frame.anchorX).toBeGreaterThan(0.3);
        expect(frame.anchorX).toBeLessThan(0.7);
        files.add(frame.file);
      }
    }
    expect(files.size).toBe(12);
  });

  it('대사가 있는 여섯 상대의 정규전만 고유한 그림을 쓴다', () => {
    const files: string[] = [];
    for (let i = 0; i <= Math.max(...STORY_FOES); i++) {
      expect(arenaFor(i, true)).toBeUndefined();
      expect(arenaFor(i, false, true)).toBeUndefined();
      const arena = arenaFor(i);
      if (!STORY_FOES.includes(i)) {
        expect(arena).toBeUndefined();
        continue;
      }
      const file = arenaFile(arena!);
      expect(existsSync('public/assets/' + file)).toBe(true);
      files.push(file);
    }
    expect(new Set(files).size).toBe(6);
    expect(arenaFor(207)?.id).toBe('yaksha');
  });

  it('높이를 유지하고 그림 밖을 읽지 않는다', () => {
    for (const foe of STORY_FOES) {
      const { focus } = arenaFor(foe)!;
      for (const w of [308, 390, 620, 940, 1440]) {
        const { sx, sw } = arenaCrop(w, 320, 1800, 600, focus);
        expect(sx).toBeGreaterThanOrEqual(0);
        expect(sx + sw).toBeLessThanOrEqual(1800);
        expect(sw).toBe(Math.min(1800, w / 320 * 600));
      }
    }
  });
});
