import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';

/** 정해진 단계까지 올린 상태 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e120;
  while (s.stage < stage) {
    s.qi = 1e120;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  s.autoDuel = false;
  return s;
}

/** 그 단계의 기준 성장만큼 무공을 올린 상태 */
function trained(stage: number): G.GameState {
  const s = at(stage);
  const ref = B.REFERENCE_LEVELS[stage];
  s.skills = { mentalArt: 100, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
  s.weapon = ref.weapon ?? 0;
  return s;
}

/** 그 단계의 마지막 상대. 기준 성장의 주인공과 맞먹는다 */
function lastFoeOf(stage: number): number {
  return (stage + 1) * B.FOES_PER_STAGE - 2;
}

describe('절초', () => {
  it('화경 숙련에 열리고 자동 발동이 켜진다', () => {
    const s = at(B.STAGE_ULTIMATE - 1);
    expect(G.ultUnlocked(s)).toBe(false);
    expect(G.useUltimate(s)).toEqual([]);
    s.qi = 1e120;
    s.fame = 1e120;
    G.breakthrough(s);
    expect(G.ultUnlocked(s)).toBe(true);
    expect(s.autoUlt).toBe(true);
  });

  it('비무 중에만 쓸 수 있고, 지금의 공격으로 몇 초 때린 만큼의 피해를 준다', () => {
    const s = trained(B.STAGE_ULTIMATE);
    s.autoUlt = false;
    expect(G.useUltimate(s)).toEqual([]);

    s.rank = lastFoeOf(B.STAGE_ULTIMATE);
    G.challenge(s);
    const before = s.duel!.foeHp;
    const h = G.heroStats(s);
    const damage = h.atk * h.spd * B.ULT_SECONDS;
    expect(G.useUltimate(s)).toEqual([{ type: 'ultimate', damage, auto: false }]);
    expect(s.duel!.foeHp).toBeCloseTo(before - damage, 0);
    expect(s.ultCooldown).toBe(B.ULT_COOLDOWN);
  });

  it('다시 쓰려면 기다려야 한다', () => {
    const s = trained(B.STAGE_ULTIMATE);
    s.autoUlt = false;
    s.rank = lastFoeOf(B.STAGE_ULTIMATE);
    G.challenge(s);
    G.useUltimate(s);
    expect(G.ultReady(s)).toBe(false);
    expect(G.useUltimate(s)).toEqual([]);
    s.duel = null;
    G.advance(s, B.ULT_COOLDOWN);
    expect(G.ultReady(s)).toBe(true);
  });

  it('자동 발동은 새 상대와 맞붙는 첫머리에 쓴다', () => {
    const s = trained(B.STAGE_ULTIMATE);
    s.rank = lastFoeOf(B.STAGE_ULTIMATE);
    G.challenge(s);
    const seen = G.tick(s);
    expect(seen.some((e) => e.type === 'ultimate' && e.auto)).toBe(true);
    expect(s.ultCooldown).toBeGreaterThan(B.ULT_COOLDOWN - 1);
  });

  it('자동 발동은 이미 꺾은 상대와 금방 쓰러질 상대에게는 쓰지 않는다', () => {
    const repeat = trained(B.STAGE_ULTIMATE);
    repeat.autoDuel = true;
    // 다음 상대를 못 이기게 해서 이긴 상대를 반복하게 한다
    repeat.rank = lastFoeOf(B.STAGE_ULTIMATE);
    repeat.skills.swordArt = 1;
    repeat.ultCooldown = 0;
    const seen: G.GameEvent[] = [];
    G.advance(repeat, 5, (e) => seen.push(e));
    expect(seen.some((e) => e.type === 'duelStart' && e.repeat)).toBe(true);
    expect(seen.some((e) => e.type === 'ultimate')).toBe(false);

    const easy = trained(B.STAGE_ULTIMATE);
    easy.rank = 0;
    G.challenge(easy);
    expect(G.tick(easy).some((e) => e.type === 'ultimate')).toBe(false);
    expect(G.ultReady(easy)).toBe(true);
  });

  it('절초가 있어야 이기는 상대도 미리 알고 도전한다', () => {
    const s = trained(B.STAGE_ULTIMATE);
    const foe = lastFoeOf(B.STAGE_ULTIMATE);
    // 절초 없이는 제한 시간 안에 못 끝내고, 절초가 있으면 끝내는 만큼만 검법을 낮춘다
    let level = s.skills.swordArt;
    for (; level > 1; level--) {
      s.skills.swordArt = level;
      s.autoUlt = false;
      const without = G.canBeat(s, foe);
      s.autoUlt = true;
      const withUlt = G.canBeat(s, foe);
      if (!without && withUlt) break;
    }
    expect(level).toBeGreaterThan(1);

    s.autoUlt = true;
    s.rank = foe;
    s.autoDuel = true;
    const seen: G.GameEvent[] = [];
    G.advance(s, B.DUEL_TIME_LIMIT + 2, (e) => seen.push(e));
    expect(seen).toContainEqual(expect.objectContaining({ type: 'duelEnd', foe, won: true, repeat: false }));

    // 절초가 준비되지 않았으면 이길 수 없다고 본다
    s.rank = foe;
    s.ultCooldown = B.ULT_COOLDOWN;
    expect(G.canBeat(s, foe)).toBe(false);
  });
});

describe('무림대회', () => {
  it('화경 대성에 열린다', () => {
    const s = trained(B.STAGE_TOURNAMENT - 1);
    expect(G.canEnterTour(s)).toBe(false);
    expect(G.enterTour(s)).toEqual([]);
    expect(G.canEnterTour(trained(B.STAGE_TOURNAMENT))).toBe(true);
  });

  it('나서면 하던 비무를 멈추고 서열 100위부터 겨룬다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    s.rank = 30;
    G.challenge(s);
    expect(G.enterTour(s)).toEqual([{ type: 'tourStart' }]);
    expect(G.tourActive(s)).toBe(true);
    expect(s.duel!.foe).toBe(0);
    expect(s.tourWins).toBe(0);
    // 대회는 서열을 바꾸지 않는다
    G.advance(s, 3);
    expect(s.rank).toBe(30);
  });

  it('체력은 판이 바뀌어도 회복되지 않고, 쓰러지면 끝난다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    const full = G.heroStats(s).hp;
    G.enterTour(s);
    const seen: G.GameEvent[] = [];
    let lowest = full;
    for (let i = 0; i < 3000 && G.tourActive(s); i++) {
      for (const e of G.tick(s)) seen.push(e);
      if (s.duel) {
        expect(s.duel.heroHp).toBeLessThanOrEqual(lowest);
        lowest = s.duel.heroHp;
      }
    }
    expect(G.tourActive(s)).toBe(false);
    const end = seen.find((e) => e.type === 'tourEnd');
    expect(end).toBeDefined();
    // 기준 성장의 주인공은 그 소단계의 상대 가까이까지 간다
    expect(s.tourBest).toBeGreaterThan(lastFoeOf(B.STAGE_TOURNAMENT - 1));
    expect(lowest).toBeLessThan(full * 0.6);
  });

  it('이긴 판만큼 상금을 받고, 기록이 내공 생산을 늘린다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    s.disciples = [50, 30, 20, 10];
    const rate = G.silverRate(s);
    const qi = G.qiRate(s);
    G.enterTour(s);
    let end: G.GameEvent | undefined;
    for (let i = 0; i < 3000 && !end; i++) end = G.tick(s).find((e) => e.type === 'tourEnd');
    if (!end || end.type !== 'tourEnd') throw new Error('대회가 끝나지 않았다');
    expect(end.improved).toBe(true);
    expect(end.best).toBe(end.wins);
    expect(end.prize).toBeCloseTo(end.wins * B.TOUR_PRIZE_SECONDS * rate, 3);
    expect(s.tourBest).toBe(end.wins);
    expect(G.tourMult(s)).toBeCloseTo(B.TOUR_RECORD_MULT ** end.wins, 9);
    expect(G.qiRate(s)).toBeCloseTo(qi * G.tourMult(s), -6);
  });

  it('끝나면 한동안 다시 나설 수 없다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    G.enterTour(s);
    for (let i = 0; i < 3000 && G.tourActive(s); i++) G.tick(s);
    expect(s.tourCooldown).toBeGreaterThan(B.TOUR_COOLDOWN - 1);
    expect(G.canEnterTour(s)).toBe(false);
    G.advance(s, B.TOUR_COOLDOWN);
    expect(G.canEnterTour(s)).toBe(true);
  });

  it('약해져서 나서면 기록은 그대로다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    G.enterTour(s);
    for (let i = 0; i < 3000 && G.tourActive(s); i++) G.tick(s);
    const best = s.tourBest;
    s.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
    s.tourCooldown = 0;
    G.enterTour(s);
    let end: G.GameEvent | undefined;
    for (let i = 0; i < 3000 && !end; i++) end = G.tick(s).find((e) => e.type === 'tourEnd');
    if (!end || end.type !== 'tourEnd') throw new Error('대회가 끝나지 않았다');
    expect(end.wins).toBeLessThan(best);
    expect(end.improved).toBe(false);
    expect(s.tourBest).toBe(best);
  });

  it('서열의 상대가 다 나온 뒤로는 판마다 더 강해진다', () => {
    const last = G.tourFoeStats(B.FOE_COUNT - 1);
    expect(last).toEqual(G.foeStats(B.FOE_COUNT - 1));
    // 유형이 같은 상대끼리 견준다
    const a = G.tourFoeStats(B.FOE_COUNT);
    const b = G.tourFoeStats(B.FOE_COUNT + 3);
    expect(b.hp / a.hp).toBeCloseTo(B.TOUR_GROWTH ** 3, 6);
    expect((b.atk * b.spd) / (a.atk * a.spd)).toBeCloseTo(B.TOUR_GROWTH ** 3, 6);
  });

  it('기록은 환골탈태해도 남는다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    s.tourBest = 40;
    s.lifeQi = 400 * B.BONE_QI_UNIT;
    G.rebirth(s);
    expect(s.tourBest).toBe(40);
    expect(G.tourUnlocked(s)).toBe(true);
  });

  it('대회 중에 자리를 오래 비우면 그때까지 이긴 것으로 끝난다', () => {
    const s = trained(B.STAGE_TOURNAMENT);
    // 대회가 틱으로 돌리는 구간을 넘기도록 상대를 끝없이 버티게 만든다
    s.skills.swordArt = 1;
    s.skills.bodyGuard = 2000;
    s.tourBest = 0;
    G.enterTour(s);
    s.tourWins = 5;
    s.duel!.foe = 5;
    s.duel!.foeHp = Infinity;
    s.duel!.elapsed = -1e9;
    const seen: G.GameEvent[] = [];
    G.seclude(s, B.SECLUSION_SIM_LIMIT + 60, (e) => seen.push(e));
    expect(G.tourActive(s)).toBe(false);
    expect(seen).toContainEqual(expect.objectContaining({ type: 'tourEnd', wins: 5 }));
    expect(s.tourBest).toBe(5);
  });

  it('대회 중에 환골탈태하면 그때까지 이긴 판으로 대회를 마친다', () => {
    // 전에는 대회가 소리 없이 사라져 연승도 상금도 기록도 남지 않았다
    const s = trained(B.STAGE_TOURNAMENT);
    s.tourBest = 3;
    s.lifeQi = 400 * B.BONE_QI_UNIT;
    G.enterTour(s);
    s.tourWins = 14;
    s.duel!.foe = 14;
    const silver = s.silver;
    const events = G.rebirth(s);
    expect(events[0]).toEqual(expect.objectContaining({ type: 'tourEnd', wins: 14, improved: true }));
    expect(events[1]).toEqual(expect.objectContaining({ type: 'rebirth' }));
    expect(s.tourBest).toBe(14);
    expect(s.silver).toBeGreaterThan(silver);
    expect(G.tourActive(s)).toBe(false);
  });

  it('대회 중에 등선해도 그때까지 이긴 판으로 대회를 마친다', () => {
    const s = trained(B.STAGE_FINAL_FIVE);
    s.rank = B.FOE_COUNT;
    s.summitAt = 1;
    s.bone = 1e6;
    expect(G.canAscend(s)).toBe(true);
    G.enterTour(s);
    s.tourWins = 9;
    s.duel!.foe = 9;
    const events = G.ascend(s);
    expect(events[0]).toEqual(expect.objectContaining({ type: 'tourEnd', wins: 9 }));
    expect(events[1]).toEqual(expect.objectContaining({ type: 'ascend' }));
    expect(s.duel).toBeNull();
  });
});

describe('되풀이 비무', () => {
  /** 마지막으로 꺾은 상대를 절초 덕에 겨우 이긴 상태. 실제 진행에서 흔하다 */
  function barely(): { s: G.GameState; foe: number } {
    const s = trained(B.STAGE_ULTIMATE);
    const foe = lastFoeOf(B.STAGE_ULTIMATE);
    for (let level = s.skills.swordArt; level > 1; level--) {
      s.skills.swordArt = level;
      s.autoUlt = false;
      const without = G.canBeat(s, foe);
      s.autoUlt = true;
      if (!without && G.canBeat(s, foe)) break;
    }
    s.autoUlt = true;
    s.rank = foe + 1;
    return { s, foe };
  }

  it('절초 없이 이길 수 있는 꺾은 상대 가운데 가장 강한 상대를 되풀이한다', () => {
    // 전에는 마지막으로 꺾은 상대를 그대로 되풀이해서, 절초 덕에 꺾은 상대에게 매번 졌다
    const { s, foe } = barely();
    const again = G.repeatFoe(s);
    expect(again).toBeGreaterThanOrEqual(0);
    expect(again).toBeLessThan(foe);
    s.autoUlt = false;
    expect(G.canBeat(s, again)).toBe(true);
    for (let stronger = again + 1; stronger <= foe; stronger++) expect(G.canBeat(s, stronger)).toBe(false);
  });

  it('다음 상대를 못 이기면 되풀이에서 이겨 명성을 모은다', () => {
    const { s } = barely();
    s.autoDuel = true;
    s.ultCooldown = B.ULT_COOLDOWN;
    const fame = s.fame;
    const seen: G.GameEvent[] = [];
    G.advance(s, 60, (e) => seen.push(e));
    const repeats = seen.filter((e) => e.type === 'duelEnd' && e.repeat);
    expect(repeats.length).toBeGreaterThan(0);
    expect(repeats.every((e) => e.type === 'duelEnd' && e.won)).toBe(true);
    expect(s.fame).toBeGreaterThan(fame);
  });

  it('자리를 비운 동안에도 되풀이로 명성을 모은다', () => {
    const { s } = barely();
    s.autoDuel = true;
    s.ultCooldown = B.ULT_COOLDOWN;
    // 다음 상대는 절초로도 못 이기게 해서 되풀이만 남긴다
    s.rank = Math.min(s.rank + 3, G.foeLimit(s) - 1);
    const fame = s.fame;
    G.seclude(s, 3600, undefined, 0);
    expect(s.fame).toBeGreaterThan(fame);
  });

  it('되풀이로 이길 상대가 없으면 겨루지 않고 쉰다', () => {
    // 갓 검법을 연 몸으로 40명을 꺾은 것처럼 둔다. 가장 약한 상대에게도 진다
    const s = G.createState();
    s.skills = { mentalArt: 1, swordArt: 1, footwork: 0, bodyGuard: 0 };
    s.peak = B.STAGE_AUTO_DUEL;
    s.rank = 40;
    s.autoDuel = true;
    expect(G.repeatFoe(s)).toBe(-1);
    G.tick(s);
    expect(s.duel).toBeNull();
    expect(s.rest).toBeGreaterThan(0);
  });
});

describe('자동 출전은 하던 비무를 기다린다', () => {
  /** 검신(강호 서열 1위)과 겨루는 중이고, 자동 출전이 나설 조건은 다 갖췄다. 몇 틱 뒤에 이긴다 */
  function fightingSwordGod(ticks = 4.5): G.GameState {
    const s = trained(B.STAGE_LAST);
    // 그사이에 몸이 달라지지 않게 한다. 비무가 정한 때에 끝난다
    s.autoBreak = false;
    s.autoMeridian = false;
    s.rank = B.FOE_COUNT - 1;
    s.autoUlt = false;
    expect(G.challenge(s)).toEqual([{ type: 'duelStart', foe: B.FOE_COUNT - 1, repeat: false, firstMeeting: true }]);
    const hero = G.heroStats(s);
    s.duel!.foeHp = hero.atk * hero.spd * B.TICK * ticks;
    s.duel!.heroHp = 1e200;
    s.autoTour = true;
    s.tourCooldown = 0;
    expect(G.autoTourUnlocked(s)).toBe(true);
    expect(G.canEnterTour(s)).toBe(true);
    return s;
  }

  it('검신과 겨루는 중에는 나서지 않고, 승패가 난 다음 틱에 나선다', () => {
    // 전에는 조건이 맞은 다음 틱에 대회가 시작돼 검신전이 승패 없이 사라졌다
    const s = fightingSwordGod();
    const first = G.tick(s);
    expect(first.some((e) => e.type === 'tourStart')).toBe(false);
    expect(s.duel).toMatchObject({ foe: B.FOE_COUNT - 1 });
    expect(G.tourActive(s)).toBe(false);

    const seen: G.GameEvent[] = [...first];
    for (let i = 0; i < 20 && s.duel; i++) seen.push(...G.tick(s));
    expect(seen.filter((e) => e.type === 'duelEnd')).toEqual([
      expect.objectContaining({ foe: B.FOE_COUNT - 1, won: true, repeat: false }),
    ]);
    expect(seen.filter((e) => e.type === 'summit')).toHaveLength(1);
    expect(seen.some((e) => e.type === 'tourStart')).toBe(false);
    expect(s.rank).toBe(B.FOE_COUNT);
    expect(G.summitReached(s)).toBe(true);

    // 비무가 끝났으니 켜 둔 자동 출전이 바로 나선다
    expect(G.tick(s)).toContainEqual({ type: 'tourStart' });
    expect(G.tourActive(s)).toBe(true);
    // 천하제일은 한 번만 알린다
    const later: G.GameEvent[] = [];
    G.advance(s, 5, (e) => later.push(e));
    expect(later.some((e) => e.type === 'summit')).toBe(false);
  });

  it('손으로 나서면 자동 출전을 켜 두었어도 하던 비무를 멈춘다', () => {
    const s = fightingSwordGod();
    expect(G.enterTour(s)).toEqual([{ type: 'tourStart' }]);
    expect(G.tourActive(s)).toBe(true);
    expect(s.duel!.foe).toBe(0);
    // 멈춘 비무는 승패가 없다
    expect(s.rank).toBe(B.FOE_COUNT - 1);
    expect(G.summitReached(s)).toBe(false);
  });

  it('깊은 폐관에서도 검신과의 승패가 나기 전에는 대회를 셈하지 않는다', () => {
    // 구간 하나는 10초다. 14초 걸리는 검신전은 첫 구간이 끝날 때 아직 남아 있다.
    // 전에는 구간 전체를 대회의 시간으로 보아서 승패가 나기도 전에 기록과 상금이 붙었다
    const s = fightingSwordGod(139.5);
    const idle = structuredClone(s);
    idle.autoTour = false;
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, 10, (e) => seen.push(e), 0);
    G.seclude(idle, 10, undefined, 0);
    expect(seen.some((e) => e.type === 'tourEnd' || e.type === 'tourStart')).toBe(false);
    expect([report.tourBefore, report.tourAfter, s.tourBest, s.tourWins]).toEqual([0, 0, 0, 0]);
    // 상금이 없다. 은자는 자동 출전을 끈 것과 같이 수입만큼만 늘었다
    expect(s.silver).toBe(idle.silver);
    expect(s.tourCooldown).toBe(0);
    // 검신전은 그대로 이어진다
    expect(s.duel).toMatchObject({ foe: B.FOE_COUNT - 1, repeat: false });
    expect(s.rank).toBe(B.FOE_COUNT - 1);
  });

  it('깊은 폐관에서 승패가 난 뒤에 남은 시간만 대회로 셈한다', () => {
    const s = fightingSwordGod(139.5);
    const seen: G.GameEvent[] = [];
    G.seclude(s, 60, (e) => seen.push(e), 0);
    const won = seen.findIndex((e) => e.type === 'duelEnd' && e.foe === B.FOE_COUNT - 1 && e.won);
    const summit = seen.findIndex((e) => e.type === 'summit');
    const tour = seen.findIndex((e) => e.type === 'tourEnd');
    expect(won).toBeGreaterThanOrEqual(0);
    expect(summit).toBeGreaterThan(won);
    // 대회는 검신을 꺾은 뒤에야 셈한다. 60초 안에는 한 번뿐이다
    expect(tour).toBeGreaterThan(summit);
    expect(seen.filter((e) => e.type === 'tourEnd')).toHaveLength(1);
    expect(seen.filter((e) => e.type === 'summit')).toHaveLength(1);
    expect(s.rank).toBe(B.FOE_COUNT);
    expect(s.tourBest).toBeGreaterThan(0);
    // 다음 대회까지의 시간은 비무가 끝난 때(14초)부터 센다. 폐관을 시작한 때부터 세지 않는다
    expect(s.tourCooldown).toBeCloseTo(B.TOUR_COOLDOWN - (60 - 14), 6);
  });

  it('깊은 폐관에 들 때 겨루고 있지 않으면 전처럼 바로 대회를 셈한다', () => {
    const s = fightingSwordGod();
    s.duel = null;
    const seen: G.GameEvent[] = [];
    G.seclude(s, 10, (e) => seen.push(e), 0);
    expect(seen.filter((e) => e.type === 'tourEnd')).toHaveLength(1);
    expect(s.tourCooldown).toBeCloseTo(B.TOUR_COOLDOWN - 10, 6);
  });

  it('겨루고 있지 않으면 조건이 맞는 틱에 바로 나선다', () => {
    const s = trained(B.STAGE_LAST);
    s.autoTour = true;
    s.tourCooldown = 0;
    expect(s.duel).toBeNull();
    expect(G.tick(s)).toContainEqual({ type: 'tourStart' });
  });

  /**
   * 자동 비무가 곧 검신에게 도전한다. 아직 겨루고 있지 않고, 대회는 cooldown초 뒤에 열린다.
   * sword만큼 검법을 더 익혔다. 100이면 검신전이 12초쯤 걸리고 200이면 3초가 안 걸린다
   */
  function aboutToChallenge(sword: number, cooldown: number): G.GameState {
    const s = trained(B.STAGE_LAST);
    s.autoBreak = false;
    s.autoMeridian = false;
    s.skills.swordArt += sword;
    s.skills.bodyGuard += 200;
    s.rank = B.FOE_COUNT - 1;
    s.autoUlt = false;
    s.autoDuel = true;
    s.autoTour = true;
    s.tourCooldown = cooldown;
    expect(s.duel).toBeNull();
    expect(G.canBeat(s, s.rank)).toBe(true);
    expect(G.autoTourUnlocked(s)).toBe(true);
    return s;
  }

  /** 켜 둔 채로 흐른 것처럼 틱으로 돌린다 */
  function live(s: G.GameState, seconds: number): G.GameEvent[] {
    const seen: G.GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / B.TICK); i++) seen.push(...G.tick(s));
    return seen;
  }

  /** 깊은 폐관으로 셈한다 */
  function deep(s: G.GameState, seconds: number): G.GameEvent[] {
    const seen: G.GameEvent[] = [];
    G.seclude(s, seconds, (e) => seen.push(e), 0);
    return seen;
  }

  const tours = (events: G.GameEvent[]) => events.filter((e) => e.type === 'tourStart' || e.type === 'tourEnd');

  it('구간 안에서 시작한 검신전이 이어지는 동안에는, 켜 둔 것과 폐관이 똑같이 대회를 셈하지 않는다', () => {
    // 대회가 1초 뒤에 열리지만 그 전에 자동 비무가 검신에게 도전한다. 10초로는 승패가 나지 않는다.
    // 전에는 폐관이 구간에 들 때 겨루고 있던 비무만 기다려서, 구간 안에서 시작한 검신전이 이어지는데도
    // 대회의 기록과 상금이 먼저 붙었다. 켜 둔 쪽은 대회에 나서지 않은 채였다
    const base = aboutToChallenge(100, 1);
    const off = (s: G.GameState): G.GameState => ({ ...structuredClone(s), autoTour: false });

    const ticked = structuredClone(base);
    const tickedOff = off(base);
    expect(tours(live(ticked, 10))).toEqual([]);
    live(tickedOff, 10);

    const idle = structuredClone(base);
    const idleOff = off(base);
    expect(tours(deep(idle, 10))).toEqual([]);
    deep(idleOff, 10);

    for (const [s, without] of [[ticked, tickedOff], [idle, idleOff]] as const) {
      expect([s.tourBest, s.tourWins, s.tourCooldown]).toEqual([0, 0, 0]);
      // 상금이 없다. 은자는 자동 출전을 끈 것과 같다
      expect(s.silver).toBe(without.silver);
      // 검신전은 그대로 이어진다
      expect(s.duel).toMatchObject({ foe: B.FOE_COUNT - 1, repeat: false });
      expect(s.duel!.tour).not.toBe(true);
      expect(s.rank).toBe(B.FOE_COUNT - 1);
    }

    // 다음 구간에서 승패가 나고, 대회는 그 뒤에 셈한다
    const later = deep(idle, 10);
    const won = later.findIndex((e) => e.type === 'duelEnd' && e.foe === B.FOE_COUNT - 1 && e.won);
    expect(won).toBeGreaterThanOrEqual(0);
    expect(later.findIndex((e) => e.type === 'tourEnd')).toBeGreaterThan(won);
    expect(idle.tourBest).toBeGreaterThan(0);
  });

  it('구간 안에서 시작한 비무가 구간 안에서 끝나면, 승패가 난 뒤의 남은 시간만 대회로 셈한다', () => {
    const base = aboutToChallenge(200, 1);
    // 검신전이 언제 끝나는지는 켜 둔 것으로 잰다. 대회가 끼어들지 않게 자동 출전은 끈다
    const ticked = structuredClone(base);
    ticked.autoTour = false;
    let ended = 0;
    for (let i = 1; i <= 100 && ended === 0; i++) {
      if (G.tick(ticked).some((e) => e.type === 'duelEnd' && e.foe === B.FOE_COUNT - 1 && e.won)) ended = i * B.TICK;
    }
    expect(ended).toBeGreaterThan(1);
    expect(ended).toBeLessThan(5);

    const idle = structuredClone(base);
    const seen = deep(idle, 10);
    const won = seen.findIndex((e) => e.type === 'duelEnd' && e.foe === B.FOE_COUNT - 1 && e.won);
    expect(won).toBeGreaterThanOrEqual(0);
    expect(seen.filter((e) => e.type === 'tourEnd')).toHaveLength(1);
    expect(seen.findIndex((e) => e.type === 'tourEnd')).toBeGreaterThan(won);
    expect(idle.rank).toBe(B.FOE_COUNT);
    // 다음 대회까지의 시간은 승패가 난 때부터 센다. 전에는 대회가 열린 때(1초)부터 세어 591초가 남았다
    expect(idle.tourCooldown).toBeCloseTo(B.TOUR_COOLDOWN - (10 - ended), 6);
  });

  it('재사용 시간에 끝자리 오차가 남아 있으면, 켜 둔 것과 폐관이 똑같이 검신전을 먼저 시작하고 대회를 셈하지 않는다', () => {
    // 1초를 틱 열 번으로 줄이면 0이 되지 않고 1.4e-16초쯤이 남는다. 켜 둔 쪽은 아직이라 보고 검신전을 먼저 시작한다.
    // 전에는 폐관만 1e-9초의 틈을 두어서, 대회가 먼저 열린 것으로 보고 검신전 도중에 기록과 상금을 붙였다
    const base = aboutToChallenge(100, 1);
    base.autoDuel = false;
    base.autoTour = false;
    for (let i = 0; i < 10; i++) G.tick(base);
    expect(base.tourCooldown).toBeGreaterThan(0);
    expect(base.tourCooldown).toBeLessThan(1e-15);
    expect(G.canEnterTour(base)).toBe(false);
    expect(base.duel).toBeNull();
    base.autoDuel = true;
    base.autoTour = true;
    const off = (s: G.GameState): G.GameState => ({ ...structuredClone(s), autoTour: false });

    const ticked = structuredClone(base);
    const tickedOff = off(base);
    expect(tours(live(ticked, 10))).toEqual([]);
    live(tickedOff, 10);

    const idle = structuredClone(base);
    const idleOff = off(base);
    expect(tours(deep(idle, 10))).toEqual([]);
    deep(idleOff, 10);

    for (const [s, without] of [[ticked, tickedOff], [idle, idleOff]] as const) {
      expect([s.tourBest, s.tourWins, s.tourCooldown]).toEqual([0, 0, 0]);
      expect(s.silver).toBe(without.silver);
      expect(s.duel).toMatchObject({ foe: B.FOE_COUNT - 1, repeat: false });
      expect(s.duel!.tour).not.toBe(true);
      expect(s.rank).toBe(B.FOE_COUNT - 1);
    }
  });

  it('비무를 시작하기 전에 열린 대회는 전처럼 바로 셈한다', () => {
    // 켜 둔 쪽에서도 같은 틱에 자동 출전이 자동 비무보다 먼저 돈다
    const base = aboutToChallenge(100, 0);
    expect(G.tick(structuredClone(base))).toContainEqual({ type: 'tourStart' });
    const idle = structuredClone(base);
    const seen = deep(idle, 10);
    expect(seen.filter((e) => e.type === 'tourEnd')).toHaveLength(1);
    expect(idle.tourCooldown).toBeCloseTo(B.TOUR_COOLDOWN - 10, 6);
  });
});
