/**
 * 시뮬레이션 코어. 화면과 브라우저 API를 쓰지 않는다.
 * 난수가 없고 고정 틱으로 돌기 때문에 같은 입력이면 같은 결과가 나온다.
 */
import * as B from './balance';
import type { FoeKind, SkillId } from './balance';

export interface DuelState {
  /** 상대 번호. 0이 서열 100위다 */
  foe: number;
  heroHp: number;
  foeHp: number;
  elapsed: number;
  /** 이미 꺾은 상대와 다시 겨루는 중인가 */
  repeat: boolean;
}

export interface GameState {
  /** 누적 플레이 시간(초) */
  time: number;
  qi: number;
  fame: number;
  /** 소단계 번호. 0은 삼류 초입, 8은 일류 대성 */
  stage: number;
  /** 무공 레벨. 0은 아직 열리지 않은 것 */
  skills: Record<SkillId, number>;
  /** 꺾은 상대의 수. 다음에 도전할 상대의 번호이기도 하다 */
  rank: number;
  duel: DuelState | null;
  /** 다음 비무까지 남은 쉬는 시간 */
  rest: number;
  /** 비무 자동 진행을 켰는가 */
  autoDuel: boolean;
  /** 호흡 가속이 남은 시간 */
  breath: number;
}

export type GameEvent =
  | { type: 'unlock'; what: 'duel' | 'footwork' | 'bodyGuard' | 'autoDuel' | 'prototypeEnd' }
  | { type: 'milestone'; skill: SkillId; level: number }
  | { type: 'breakthrough'; stage: number }
  | { type: 'duelStart'; foe: number; repeat: boolean }
  | { type: 'duelEnd'; foe: number; won: boolean; repeat: boolean; fame: number; reason: DuelOutcome };

/** 비무의 결과. 이겼거나, 먼저 쓰러졌거나, 제한 시간 안에 쓰러뜨리지 못했다 */
export type DuelOutcome = 'win' | 'defeated' | 'timeout';

export function createState(): GameState {
  return {
    time: 0,
    qi: 0,
    fame: 0,
    stage: 0,
    skills: { mentalArt: 1, swordArt: 0, footwork: 0, bodyGuard: 0 },
    rank: 0,
    duel: null,
    rest: 0,
    autoDuel: false,
    breath: 0,
  };
}

// ---------------------------------------------------------------- 무공

/** 지나온 마일스톤의 수 */
export function milestoneCount(level: number): number {
  let k = 0;
  for (const m of B.MILESTONES) if (level >= m) k++;
  return k;
}

/** 다음 마일스톤 레벨. 없으면 null */
export function nextMilestone(level: number): number | null {
  for (const m of B.MILESTONES) if (level < m) return m;
  return null;
}

/** 무공의 효과. 레벨에 비례하고 마일스톤마다 2배가 된다 */
export function skillEffect(level: number): number {
  return level * 2 ** milestoneCount(level);
}

/** 현재 레벨에서 다음 한 레벨을 사는 비용 */
export function skillCost(id: SkillId, level: number): number {
  return Math.ceil(B.SKILLS[id].baseCost * B.COST_GROWTH ** level);
}

/** 지금 가진 내공으로 살 수 있는 레벨 수(최대 limit)와 그 비용 */
export function affordableLevels(s: GameState, id: SkillId, limit = Infinity): { count: number; cost: number } {
  let level = s.skills[id];
  if (level <= 0) return { count: 0, cost: 0 };
  let count = 0;
  let cost = 0;
  while (count < limit) {
    const c = skillCost(id, level);
    if (cost + c > s.qi) break;
    cost += c;
    level++;
    count++;
  }
  return { count, cost };
}

export function buySkill(s: GameState, id: SkillId, limit = 1): GameEvent[] {
  const events: GameEvent[] = [];
  const { count, cost } = affordableLevels(s, id, limit);
  if (count === 0) return events;
  const before = s.skills[id];
  s.qi -= cost;
  s.skills[id] = before + count;
  for (const m of B.MILESTONES) {
    if (before < m && s.skills[id] >= m) events.push({ type: 'milestone', skill: id, level: m });
  }
  if (id === 'mentalArt' && s.skills.swordArt === 0 && s.skills.mentalArt >= B.SWORD_UNLOCK_LEVEL) {
    s.skills.swordArt = 1;
    events.push({ type: 'unlock', what: 'duel' });
  }
  return events;
}

// ---------------------------------------------------------------- 경지

/** 경지가 주는 전체 배수 */
export function realmMult(stage: number): number {
  return B.STAGE_MULT ** stage;
}

export function stageName(stage: number): string {
  const n = B.SUBSTAGE_NAMES.length;
  return `${B.REALM_NAMES[Math.floor(stage / n)]} ${B.SUBSTAGE_NAMES[stage % n]}`;
}

/** 지금 단계에서 다음 단계로 오르는 데 필요한 내공과 명성. 마지막 단계면 null */
export function breakRequirement(stage: number): { qi: number; fame: number } | null {
  if (stage >= B.STAGE_COUNT - 1) return null;
  return {
    qi: B.BREAK_QI_BASE * B.BREAK_QI_GROWTH ** stage,
    fame: fameUpTo(B.BREAK_RANK_TARGET[stage]),
  };
}

export function canBreakthrough(s: GameState): boolean {
  const req = breakRequirement(s.stage);
  return req !== null && s.qi >= req.qi && s.fame >= req.fame;
}

export function breakthrough(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const req = breakRequirement(s.stage);
  if (!req || !canBreakthrough(s)) return events;
  s.qi -= req.qi;
  s.stage++;
  events.push({ type: 'breakthrough', stage: s.stage });
  if (s.stage === B.STAGE_FOOTWORK) {
    s.skills.footwork = 1;
    events.push({ type: 'unlock', what: 'footwork' });
  }
  if (s.stage === B.STAGE_BODYGUARD) {
    s.skills.bodyGuard = 1;
    events.push({ type: 'unlock', what: 'bodyGuard' });
  }
  if (s.stage === B.STAGE_AUTO_DUEL) {
    s.autoDuel = true;
    events.push({ type: 'unlock', what: 'autoDuel' });
  }
  if (s.stage === B.STAGE_PROTOTYPE_END) events.push({ type: 'unlock', what: 'prototypeEnd' });
  return events;
}

// ---------------------------------------------------------------- 수련

export function breathActive(s: GameState): boolean {
  return s.breath > 0;
}

/** 초당 내공 생산 */
export function qiRate(s: GameState): number {
  const base = B.QI_PER_LEVEL * skillEffect(s.skills.mentalArt) * realmMult(s.stage);
  return breathActive(s) ? base * B.BREATH_MULT : base;
}

export function boostBreath(s: GameState): void {
  s.breath = B.BREATH_DURATION;
}

// ---------------------------------------------------------------- 비무

export interface Fighter {
  hp: number;
  atk: number;
  spd: number;
}

function statsFor(swordArt: number, footwork: number, bodyGuard: number, stage: number): Fighter {
  const m = realmMult(stage);
  return {
    atk: B.ATK_PER_EFFECT * skillEffect(swordArt) * m,
    spd: 1 + B.SPD_PER_EFFECT * skillEffect(footwork),
    hp: (B.HP_BASE + B.HP_PER_EFFECT * skillEffect(bodyGuard)) * m,
  };
}

export function heroStats(s: GameState): Fighter {
  return statsFor(s.skills.swordArt, s.skills.footwork, s.skills.bodyGuard, s.stage);
}

export function foeKind(foe: number): FoeKind {
  return B.FOE_KIND_ORDER[foe % B.FOE_KIND_ORDER.length];
}

/** 상대가 속한 소단계. 삼류 초입에는 세 명, 그 뒤로는 소단계마다 네 명이다 */
export function foeStage(foe: number): number {
  return Math.min(B.STAGE_COUNT - 1, Math.floor((foe + 1) / B.FOES_PER_STAGE));
}

/** 기준 성장의 주인공이 그 소단계에서 갖는 능력치 */
export function referenceStats(stage: number): Fighter {
  const ref = B.REFERENCE_LEVELS[stage];
  return statsFor(ref.swordArt, ref.footwork, ref.bodyGuard, stage);
}

export function foeStats(foe: number): Fighter {
  const stage = foeStage(foe);
  const ref = referenceStats(stage);
  const kind = B.FOE_KINDS[foeKind(foe)];
  const w = B.FOE_STEP_WEIGHTS[(foe + 1) % B.FOES_PER_STAGE];
  const hp = ref.atk * ref.spd * B.FOE_TIME_TO_KILL * w * kind.hp;
  const dps = (ref.hp / B.FOE_TIME_TO_DIE) * w * kind.atk * kind.spd;
  return { hp, atk: dps / kind.spd, spd: kind.spd };
}

export function foeRank(foe: number): number {
  return B.RANK_BOTTOM - foe;
}

export function foeTitle(foe: number): string {
  return B.FOE_TITLES[foe % B.FOE_TITLES.length];
}

/** 상대를 처음 꺾었을 때 받는 명성 */
export function fameReward(foe: number): number {
  return Math.round(B.FAME_BASE * B.FAME_GROWTH ** foe);
}

/** 상대 count명을 차례로 처음 꺾었을 때 쌓이는 명성 */
export function fameUpTo(count: number): number {
  let total = 0;
  for (let i = 0; i < count; i++) total += fameReward(i);
  return total;
}

/** 전투력. 공격력 × 속도 × 체력 */
export function combatPower(s: GameState): number {
  const h = heroStats(s);
  return h.atk * h.spd * h.hp;
}

/**
 * 지금 능력으로 그 상대와 겨루면 어떻게 되는가.
 * 전투에 난수가 없어서 정확히 알 수 있다. 실제 비무와 같은 계산을 틱 단위로 미리 돌려 본다.
 */
export function forecast(s: GameState, foe: number): DuelOutcome {
  const h = heroStats(s);
  const f = foeStats(foe);
  let heroHp = h.hp;
  let foeHp = f.hp;
  let elapsed = 0;
  for (;;) {
    elapsed += B.TICK;
    foeHp -= h.atk * h.spd * B.TICK;
    heroHp -= f.atk * f.spd * B.TICK;
    if (foeHp <= 0) return 'win';
    if (heroHp <= 0) return 'defeated';
    if (elapsed >= B.DUEL_TIME_LIMIT) return 'timeout';
  }
}

export function canBeat(s: GameState, foe: number): boolean {
  return forecast(s, foe) === 'win';
}

/** 프로토타입에 들어 있는 상대를 모두 꺾었는가 */
export function allFoesBeaten(s: GameState): boolean {
  return s.rank >= B.FOE_COUNT;
}

export function duelUnlocked(s: GameState): boolean {
  return s.skills.swordArt > 0;
}

export function autoDuelUnlocked(s: GameState): boolean {
  return s.stage >= B.STAGE_AUTO_DUEL;
}

function startDuel(s: GameState, foe: number, repeat: boolean): GameEvent[] {
  s.duel = { foe, heroHp: heroStats(s).hp, foeHp: foeStats(foe).hp, elapsed: 0, repeat };
  return [{ type: 'duelStart', foe, repeat }];
}

/** 다음 상대에게 직접 도전한다 */
export function challenge(s: GameState): GameEvent[] {
  if (!duelUnlocked(s) || s.duel || allFoesBeaten(s)) return [];
  s.rest = 0;
  return startDuel(s, s.rank, false);
}

export function setAutoDuel(s: GameState, on: boolean): void {
  if (autoDuelUnlocked(s)) s.autoDuel = on;
}

function endDuel(s: GameState, reason: DuelOutcome): GameEvent {
  const d = s.duel!;
  const won = reason === 'win';
  let fame = 0;
  if (won) {
    fame = d.repeat ? Math.max(1, Math.round(fameReward(d.foe) * B.FAME_REPEAT_RATIO)) : fameReward(d.foe);
    s.fame += fame;
    if (!d.repeat) s.rank = d.foe + 1;
  }
  s.duel = null;
  s.rest = B.DUEL_REST;
  return { type: 'duelEnd', foe: d.foe, won, repeat: d.repeat, fame, reason };
}

// ---------------------------------------------------------------- 틱

/** 한 틱(TICK초)을 진행한다 */
export function tick(s: GameState): GameEvent[] {
  const dt = B.TICK;
  const events: GameEvent[] = [];
  s.time += dt;
  s.qi += qiRate(s) * dt;
  if (s.breath > 0) s.breath = Math.max(0, s.breath - dt);

  if (s.duel) {
    const d = s.duel;
    const h = heroStats(s);
    const f = foeStats(d.foe);
    d.elapsed += dt;
    d.foeHp -= h.atk * h.spd * dt;
    d.heroHp -= f.atk * f.spd * dt;
    if (d.foeHp <= 0) events.push(endDuel(s, 'win'));
    else if (d.heroHp <= 0) events.push(endDuel(s, 'defeated'));
    else if (d.elapsed >= B.DUEL_TIME_LIMIT) events.push(endDuel(s, 'timeout'));
  } else if (s.rest > 0) {
    s.rest = Math.max(0, s.rest - dt);
  } else if (s.autoDuel && autoDuelUnlocked(s) && duelUnlocked(s)) {
    // 이길 수 있으면 다음 상대에게 도전하고, 아니면 이미 꺾은 상대를 반복한다
    if (!allFoesBeaten(s) && canBeat(s, s.rank)) events.push(...startDuel(s, s.rank, false));
    else if (s.rank > 0) events.push(...startDuel(s, s.rank - 1, true));
  }
  return events;
}

/** 여러 틱을 한꺼번에 진행한다. 자리를 비운 시간을 따라잡을 때 쓴다 */
export function advance(s: GameState, seconds: number, onEvent?: (e: GameEvent) => void): void {
  const ticks = Math.floor(seconds / B.TICK + 1e-9);
  for (let i = 0; i < ticks; i++) {
    const events = tick(s);
    if (onEvent) for (const e of events) onEvent(e);
  }
}
