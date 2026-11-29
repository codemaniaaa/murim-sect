/**
 * 밸런스 봇. 화면 없이 코어를 돌려 해금 시점과 벽의 길이를 잰다.
 * 실행: npm run sim
 */
import * as B from '../../src/core/balance';
import type { SkillId } from '../../src/core/balance';
import * as G from '../../src/core/game';
import { formatDuration, formatNumber } from '../../src/core/format';

interface BotOptions {
  name: string;
  /** 호흡 가속을 계속 켜 두는가 */
  breath: boolean;
  /** 몇 초마다 한 번 조작하는가 */
  actEvery: number;
  /** 올리는 전투 무공. 한 계열만 올리는 봇을 만들 때 좁힌다 */
  combatSkills: SkillId[];
  /** 심법을 올릴 때 받아들이는 본전 회수 시간(초) */
  payback: number;
}

const COMBAT: SkillId[] = ['swordArt', 'footwork', 'bodyGuard'];

/** 전투 무공 가운데 비용 대비 전투력 증가가 가장 큰 것 */
function bestCombatSkill(s: G.GameState, allowed: SkillId[]): SkillId | null {
  let best: SkillId | null = null;
  let bestValue = 0;
  for (const id of allowed) {
    const level = s.skills[id];
    if (level <= 0) continue;
    const before = G.combatPower(s);
    s.skills[id] = level + 1;
    const after = G.combatPower(s);
    s.skills[id] = level;
    const value = Math.log(after / before) / G.skillCost(id, level);
    if (value > bestValue) {
      bestValue = value;
      best = id;
    }
  }
  return best;
}

/** 은자를 쓴다. 병기와 영약을 먼저 사고, 남으면 본전을 가장 빨리 뽑는 제자나 전각에 쓴다 */
function spendSilver(s: G.GameState): G.GameEvent[] {
  const events: G.GameEvent[] = [];
  if (!G.sectUnlocked(s)) return events;
  for (let guard = 0; guard < 300; guard++) {
    if (G.canForge(s)) {
      events.push(...G.forgeWeapon(s));
      continue;
    }
    if (G.canTakeElixir(s)) {
      events.push(...G.takeElixir(s));
      continue;
    }
    // 후보마다 비용과 늘어나는 수입을 구해 본전 회수가 가장 빠른 것을 고른다
    let bestBuy: (() => G.GameEvent[]) | null = null;
    let bestCost = 0;
    let bestGain = 0;
    let bestPayback = Infinity;
    const consider = (cost: number, gain: number, buy: () => G.GameEvent[]) => {
      if (gain <= 0) return;
      const payback = cost / gain;
      if (payback < bestPayback) {
        bestPayback = payback;
        bestCost = cost;
        bestGain = gain;
        bestBuy = buy;
      }
    };
    for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) {
      if (!G.tierUnlocked(s, t)) continue;
      consider(G.discipleCost(t, s.disciples[t]), B.DISCIPLE_TIERS[t].income * G.trainingMult(s), () => G.recruit(s, t));
    }
    if (G.hallUnlocked(s, 'trainingGround')) {
      const base = G.silverRate(s) - G.escortIncome(s);
      const gain = (base / G.trainingMult(s)) * B.TRAINING_BONUS_PER_LEVEL;
      consider(G.hallCost('trainingGround', s.halls.trainingGround), gain, () => G.upgradeHall(s, 'trainingGround'));
    }
    if (G.hallUnlocked(s, 'escortAgency')) {
      consider(G.hallCost('escortAgency', s.halls.escortAgency), B.ESCORT_INCOME_PER_LEVEL, () => G.upgradeHall(s, 'escortAgency'));
    }
    const buy = bestBuy as (() => G.GameEvent[]) | null;
    if (!buy || bestCost > s.silver) break;
    // 병기가 코앞이면 은자를 아낀다
    const next = G.weaponUnlocked(s) ? G.nextWeapon(s) : null;
    if (next) {
      const rate = G.silverRate(s);
      const missing = next.cost - s.silver;
      if ((missing + bestCost) / (rate + bestGain) >= missing / rate) break;
    }
    events.push(...buy());
  }
  return events;
}

/** 조작 한 번. 할 수 있는 일을 더 없을 때까지 한다 */
function act(s: G.GameState, opt: BotOptions, stats: Stats): G.GameEvent[] {
  const events: G.GameEvent[] = [];
  if (opt.breath) G.boostBreath(s);
  // 봇은 무공을 직접 사므로 대리 강화는 꺼 둔다
  s.autoUpgrade = false;
  if (s.fortuneActive) {
    stats.fortunes++;
    events.push(...G.takeFortune(s));
  }
  events.push(...spendSilver(s));
  for (let guard = 0; guard < 500; guard++) {
    const req = G.breakRequirement(s.stage);
    if (!req) break;
    if (G.canBreakthrough(s)) {
      stats.spentBreak += req.qi;
      events.push(...G.breakthrough(s));
      continue;
    }
    const fameShort = s.fame < req.fame;

    if (G.duelUnlocked(s) && !s.duel && !s.autoDuel && fameShort && G.canBeat(s, s.rank)) {
      events.push(...G.challenge(s));
      continue;
    }

    // 경맥은 본전을 10분 안에 뽑을 수 있으면 뚫는다. 3분 안에 모을 수 있으면 다른 데 쓰지 않고 모은다
    const meridian = G.meridianUnlocked(s) ? G.meridianCost(s) : null;
    if (meridian !== null) {
      const rate = G.qiRate(s);
      if (meridian / (rate * (B.MERIDIAN_MULT - 1)) < 600) {
        if (G.canOpenMeridian(s)) {
          stats.spentMeridian += meridian;
          events.push(...G.openMeridian(s));
          continue;
        }
        if ((meridian - s.qi) / rate < 180) break;
      }
    }

    // 명성이 모자라고 다음 상대를 못 이기면 전투 무공을 올린다
    if (G.duelUnlocked(s) && fameShort && !G.canBeat(s, s.rank)) {
      const id = bestCombatSkill(s, opt.combatSkills);
      if (id && G.skillCost(id, s.skills[id]) <= s.qi) {
        stats.spentCombat += G.skillCost(id, s.skills[id]);
        events.push(...G.buySkill(s, id));
        continue;
      }
    }

    // 심법은 목표 내공에 더 빨리 닿게 해 줄 때, 또는 금방 본전을 뽑을 때 올린다
    const level = s.skills.mentalArt;
    const cost = G.skillCost('mentalArt', level);
    if (cost <= s.qi) {
      const rate = G.qiRate(s);
      s.skills.mentalArt = level + 1;
      const rateAfter = G.qiRate(s);
      s.skills.mentalArt = level;
      const payback = cost / (rateAfter - rate);
      const missing = req.qi - s.qi;
      const faster = missing > 0 && (missing + cost) / rateAfter < missing / rate;
      const cheap = payback < opt.payback;
      if (faster || cheap || !G.duelUnlocked(s)) {
        stats.spentMental += cost;
        events.push(...G.buySkill(s, 'mentalArt'));
        continue;
      }
    }
    break;
  }
  return events;
}

interface Mark {
  time: number;
  label: string;
}

function describe(e: G.GameEvent, s: G.GameState): string | null {
  if (e.type === 'breakthrough') {
    const k = s.skills;
    return `돌파: ${G.stageName(e.stage)}  [심 ${k.mentalArt} 검 ${k.swordArt} 신 ${k.footwork} 호 ${k.bodyGuard}, 초당 ${formatNumber(G.qiRate(s))}, 서열 ${G.foeRank(s.rank)}위]`;
  }
  if (e.type === 'forge') return `병기: ${B.WEAPONS[e.weapon].name}`;
  if (e.type === 'meridian') return `경맥: ${B.MERIDIANS[e.index]}`;
  if (e.type === 'tierUnlock') return `제자 계층: ${B.DISCIPLE_TIERS[e.tier].name}`;
  if (e.type === 'unlock') {
    return {
      duel: '해금: 검법과 비무',
      footwork: '해금: 신법',
      bodyGuard: '해금: 호체공',
      autoDuel: '해금: 비무 자동 진행',
      fortune: '해금: 기연',
      sect: '해금: 제자와 은자, 대리 강화',
      weapon: '해금: 병기',
      halls: '해금: 약방과 연무장',
      meridian: '해금: 경맥 타통',
      escort: '해금: 표국',
      contentEnd: '지금까지 만든 범위의 끝',
    }[e.what];
  }
  return null;
}

interface Stats {
  /** 내공은 찼는데 명성이 모자라 기다린 시간(초) */
  fameWait: number;
  spentMental: number;
  spentCombat: number;
  spentBreak: number;
  spentMeridian: number;
  /** 잡은 기연의 수 */
  fortunes: number;
}

function run(opt: BotOptions, limitSeconds: number): { marks: Mark[]; state: G.GameState; stats: Stats } {
  const s = G.createState();
  const stats: Stats = { fameWait: 0, spentMental: 0, spentCombat: 0, spentBreak: 0, spentMeridian: 0, fortunes: 0 };
  const marks: Mark[] = [];
  const note = (events: G.GameEvent[]) => {
    for (const e of events) {
      const label = describe(e, s);
      if (label) marks.push({ time: s.time, label });
    }
  };
  let sinceAct = opt.actEvery;
  const ticksPerSecond = Math.round(1 / B.TICK);
  for (let t = 0; t < limitSeconds * ticksPerSecond; t++) {
    if (sinceAct >= opt.actEvery) {
      note(act(s, opt, stats));
      sinceAct = 0;
    }
    note(G.tick(s));
    const req = G.breakRequirement(s.stage);
    if (req && s.qi >= req.qi && s.fame < req.fame) stats.fameWait += B.TICK;
    sinceAct += B.TICK;
    if (s.stage >= B.STAGE_LAST) break;
  }
  return { marks, state: s, stats };
}

function report(opt: BotOptions, limitSeconds: number): Mark[] {
  const { marks, state, stats } = run(opt, limitSeconds);
  console.log(`\n== ${opt.name} ==`);
  let prev = 0;
  let longest = 0;
  for (const m of marks) {
    const gap = m.time - prev;
    longest = Math.max(longest, gap);
    console.log(`${formatDuration(m.time).padStart(10)}  (+${formatDuration(gap)})  ${m.label}`);
    prev = m.time;
  }
  const sk = state.skills;
  console.log(
    `끝: ${G.stageName(state.stage)}, 서열 ${G.foeRank(state.rank)}위 도전 중, ` +
      `심법 ${sk.mentalArt} 검법 ${sk.swordArt} 신법 ${sk.footwork} 호체공 ${sk.bodyGuard}, ` +
      `초당 내공 ${formatNumber(G.qiRate(state))}`,
  );
  const total = stats.spentMental + stats.spentCombat + stats.spentBreak + stats.spentMeridian;
  const pct = (v: number) => `${Math.round((v / total) * 100)}%`;
  console.log(`내공 지출: 심법 ${pct(stats.spentMental)}, 전투 무공 ${pct(stats.spentCombat)}, 돌파 ${pct(stats.spentBreak)}, 경맥 ${pct(stats.spentMeridian)}`);
  console.log(`제자 ${state.disciples.join('/')}, 문파 배수 ${G.sectMult(state).toFixed(2)}, 초당 은자 ${formatNumber(G.silverRate(state))}, 병기 ${B.WEAPONS[state.weapon].name}, 연무장 ${state.halls.trainingGround} 표국 ${state.halls.escortAgency}, 경맥 ${state.meridians}, 잡은 기연 ${stats.fortunes}`);
  console.log(`명성만 기다린 시간: ${formatDuration(stats.fameWait)}, 가장 긴 간격: ${formatDuration(longest)}`);
  return marks;
}

const HOUR = 3600;
const active = report({ name: '능동 봇 (호흡 가속 유지, 1초마다 조작)', breath: true, actEvery: 1, combatSkills: COMBAT, payback: 120 }, 6 * HOUR);
const casual = report({ name: '느긋한 봇 (호흡 가속 없음, 30초마다 조작)', breath: false, actEvery: 30, combatSkills: COMBAT, payback: 120 }, 6 * HOUR);
const mental = report({ name: '심법을 넉넉히 올리는 봇 (본전 회수 10분까지)', breath: true, actEvery: 1, combatSkills: COMBAT, payback: 600 }, 6 * HOUR);
const single = report({ name: '검법만 올리는 봇', breath: true, actEvery: 1, combatSkills: ['swordArt'], payback: 120 }, 6 * HOUR);

const timeOf = (marks: Mark[], label: string) => marks.find((m) => m.label.startsWith(label))?.time ?? Infinity;
const END = '돌파: 절정 초입';
console.log('\n== 검사 ==');
const LAST = '돌파: 절정 대성';
console.log(`능동과 느긋한 봇의 속도 비: 절정 초입 ${(timeOf(casual, END) / timeOf(active, END)).toFixed(2)}배, 절정 대성 ${(timeOf(casual, LAST) / timeOf(active, LAST)).toFixed(2)}배`);
console.log(`심법을 넉넉히 올리는 봇의 절정 대성 도달: ${formatDuration(timeOf(mental, LAST))}`);
console.log(`검법만 올리는 봇이 더 느린가: ${timeOf(single, END) > timeOf(active, END) ? '예' : '아니오'}`);
