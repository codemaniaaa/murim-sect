/**
 * 밸런스 봇. 화면 없이 코어를 돌려 해금 시점과 벽의 길이를 잰다.
 * 실행: npm run sim
 */
import * as B from '../../src/core/balance';
import type { SkillId } from '../../src/core/balance';
import * as G from '../../src/core/game';
import { formatDuration, formatNumber } from '../../src/core/format';
import { compareVisits } from './visits';
import { comparePacing } from './pacing';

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
  /** 환골탈태로 근골 배수가 이만큼 늘 때 환골탈태한다 */
  rebirthRatio: number;
}

const COMBAT: SkillId[] = ['swordArt', 'footwork', 'bodyGuard'];
/** 천겁을 넘길 때의 선골 배수의 증가 */
const KALPA_RATIO = Number(process.env.KALPA_RATIO ?? 2);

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

/** 은자를 쓴다. 병기와 영약, 비급 해독을 먼저 하고, 남으면 본전을 가장 빨리 뽑는 제자나 전각에 쓴다 */
function spendSilver(s: G.GameState, explore: boolean): G.GameEvent[] {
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
    if (G.canStudy(s)) {
      events.push(...G.startStudy(s));
      continue;
    }
    if (explore && G.canExplore(s)) {
      events.push(...G.startExplore(s));
      continue;
    }
    // 탐험대를 보낼 만큼 제자가 모자라면 가장 싼 제자부터 들인다
    const relic = G.caveUnlocked(s) && !s.exploring ? G.nextRelic(s) : null;
    if (relic && G.totalDisciples(s) < relic.disciples) {
      let cheapest = -1;
      let cheapestCost = Infinity;
      for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) {
        if (!G.tierUnlocked(s, t)) continue;
        const cost = G.discipleCost(t, s.disciples[t]);
        if (cost < cheapestCost) {
          cheapestCost = cost;
          cheapest = t;
        }
      }
      if (cheapest >= 0 && cheapestCost <= s.silver) {
        events.push(...G.recruit(s, cheapest));
        continue;
      }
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
    // 병기나 비급이 코앞이면 은자를 아낀다. 둘 다 기다리고 있으면 싼 쪽을 본다
    // 등선한 뒤에는 병기를 벼리지도 비급을 해독하지도 못한다. 사지 못할 것을 기다리며 은자를 묵히지 않는다
    const weapon = G.weaponUnlocked(s) && !s.ascended ? G.nextWeapon(s) : null;
    const manual = G.libraryUnlocked(s) && !s.ascended && !s.studying ? G.nextManual(s) : null;
    const target = Math.min(weapon ? weapon.cost : Infinity, manual ? manual.cost : Infinity);
    if (Number.isFinite(target)) {
      const rate = G.silverRate(s);
      const missing = target - s.silver;
      if ((missing + bestCost) / (rate + bestGain) >= missing / rate) break;
    }
    events.push(...buy());
  }
  return events;
}

/** 조작 한 번. 할 수 있는 일을 더 없을 때까지 한다 */
function act(s: G.GameState, opt: BotOptions, stats: Stats, visit?: { explore: boolean; together?: (steps: number) => void }): G.GameEvent[] {
  const events: G.GameEvent[] = [];
  if (opt.breath) G.boostBreath(s);
  // 첫 생에는 봇이 무공을 직접 사므로 대리 강화를 꺼 둔다. 환골탈태한 뒤에는 켜서 빨리 따라잡는다
  if (!visit) s.autoUpgrade = s.rebirths > 0;
  if (visit && !visit.explore) G.setAutoExplore(s, false);
  if (s.fortuneActive) {
    stats.fortunes++;
    events.push(...G.takeFortune(s));
  }
  G.claimAllAchievements(s);
  G.claimCodex(s);
  // 문이 열리면 바로 넘는다. 영근은 근골의 자릿수라 미뤄서 얻는 것이 거의 없다
  if (G.canAscend(s)) {
    events.push(...G.ascend(s));
    return events;
  }
  // 법보가 영근보다 훨씬 값지다. 벼릴 법보가 남아 있으면 향화를 영근에 쓰지 않고 모은다
  while (G.canForgeArtifact(s)) events.push(...G.forgeArtifact(s));
  if (G.canForgeGuard(s)) events.push(...G.forgeGuard(s));
  // 호신 법보를 벼릴 수 있게 되면 그것부터 모은다
  const saving = (G.artifactUnlocked(s) && G.nextArtifact(s) !== null) || (G.kalpaUnlocked(s) && !s.guard);
  while (!saving && G.canGrowRoot(s)) events.push(...G.growRoot(s));
  // 분신이 생긴 뒤로는 문파를 분신에게 맡긴다
  if (!(s.autoSect && G.avatarUnlocked(s))) events.push(...spendSilver(s, visit?.explore ?? true));
  if (G.canMarch(s)) events.push(...G.march(s));
  // 무림대회는 기록에 가까워졌을 때 나선다. 몸이 약할 때 나서면 상금만 적고 다음 대회가 늦어진다
  if (G.canEnterTour(s) && s.rank >= Math.min(s.tourBest, G.foeLimit(s)) - 3) events.push(...G.enterTour(s));

  // 금제 수련은 진선 숙련에서 열린다. 이 봇은 결말을 기다리지 않고 가능한 즉시 다음 금제를 건다.
  if (G.canStartSeal(s)) {
    events.push(...G.startSeal(s));
    return events;
  }

  // 천겁. 선골 배수가 충분히 늘고, 다음 돌파가 금방 오지 않을 때 넘는다. 다시 오르는 데 몇 시간이 걸려서 환골탈태보다 크게 잡는다
  if (G.canTribulate(s)) {
    const ratio = G.sboneMultAfter(s) / G.sboneMult(s);
    const req = G.breakRequirement(s.stage);
    const soon = req !== null && s.fame >= req.fame && (req.qi - s.qi) / G.qiRate(s) < 1800;
    const climbing = req === null && !G.allFoesBeaten(s) && G.canBeat(s, s.rank);
    if (ratio >= KALPA_RATIO && !soon && !climbing && !G.trueSummitReached(s)) {
      events.push(...G.tribulate(s));
      return events;
    }
  }

  // 환골탈태. 근골 배수가 충분히 늘고, 다음 돌파가 금방 오지 않을 때 한다
  if (G.canRebirth(s) && !G.tourActive(s)) {
    const ratio = G.boneMultAfter(s) / G.boneMult(s);
    const req = G.breakRequirement(s.stage);
    const soon = req !== null && s.fame >= req.fame && (req.qi - s.qi) / G.qiRate(s) < 300;
    // 마지막 경지에서는 다음 상대를 꺾을 수 있는 동안 몸을 새로 짓지 않는다
    const climbing = req === null && !G.allFoesBeaten(s) && G.canBeat(s, s.rank);
    if (ratio >= opt.rebirthRatio && !soon && !climbing) {
      // 가장 강할 때 대회에 한 번 나서고 몸을 새로 짓는다
      if (G.canEnterTour(s)) {
        events.push(...G.enterTour(s));
        return events;
      }
      events.push(...G.rebirth(s));
      return events;
    }
  }

  for (let guard = 0; guard < 500; guard++) {
    const req = G.breakRequirement(s.stage);
    if (!req) {
      // 마지막 경지에서는 천하오절을 꺾을 만큼 전투 무공을 올린다
      if (!G.allFoesBeaten(s) && !G.canBeat(s, s.rank)) {
        const id = bestCombatSkill(s, opt.combatSkills);
        if (id && G.skillCost(id, s.skills[id]) <= s.qi) {
          stats.spentCombat += G.skillCost(id, s.skills[id]);
          events.push(...G.buySkill(s, id));
          continue;
        }
      }
      break;
    }
    if (G.canBreakthrough(s)) {
      const climb = visit?.together && G.returnClimb(s);
      if (climb && climb.to - climb.from >= 2 && visit?.together) {
        const group = G.climbTogether(s, climb);
        if (group.length) {
          stats.spentBreak += climb.cost;
          events.push(...group);
          visit.together(climb.to - climb.from);
          continue;
        }
      }
      stats.spentBreak += req.qi;
      events.push(...G.breakthrough(s));
      continue;
    }
    const fameShort = s.fame < req.fame;

    if (G.duelUnlocked(s) && !s.duel && !s.autoDuel && fameShort && G.canBeat(s, s.rank)) {
      events.push(...G.challenge(s));
      continue;
    }

    // 오행 영맥은 뚫는 대로 영력 생산이 영구히 늘어나므로 살 수 있으면 바로 정화한다
    if (G.canPurifySpiritVein(s)) {
      events.push(...G.purifySpiritVein(s));
      continue;
    }

    // 법보 연마는 영력 생산이 영구히 늘어나므로 벼린 법보가 있고 영력이 모이면 바로 연마한다
    if (G.canRefineArtifact(s)) {
      events.push(...G.refineArtifact(s));
      continue;
    }

    // 인뢰 세례는 영력 생산이 영구히 늘어나므로 버틸 체력과 영력이 차면 바로 받는다
    if (G.canLightningTemper(s)) {
      events.push(...G.temperLightning(s));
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

function describe(e: G.GameEvent, s: G.GameState, firstTime: boolean): string | null {
  if (e.type === 'rebirth') {
    return `환골탈태 ${e.count}회: 근골 +${e.gained} (합 ${e.bone}, 내공 생산 ${G.boneMult(s).toFixed(1)}배)`;
  }
  if (e.type === 'manual') return `비급 해독: ${B.MANUALS[e.manual].name}`;
  if (e.type === 'tourEnd' && e.improved) return `무림대회: ${e.wins}연승 (내공 생산 ${G.tourMult(s).toFixed(2)}배)`;
  if (e.type === 'relic') return `유물: ${B.RELICS[e.relic].name} (제자 ${G.totalDisciples(s)}명)`;
  if (e.type === 'warStart') return `출정: ${B.RIVALS[e.rival].name} (전력 ${formatNumber(G.sectPower(s))}, 지금 전력으로 ${formatDuration(G.warSecondsLeft(s))})`;
  if (e.type === 'conquest') return `복속: ${B.RIVALS[e.rival].name} (제자 ${G.totalDisciples(s)}명, 전력 ${formatNumber(G.sectPower(s))})`;
  if (e.type === 'summit') return `천하제일: 서열 1위를 꺾었다 (환골탈태 ${s.rebirths}회, 제자 ${G.totalDisciples(s)}명)`;
  if (e.type === 'duelEnd' && e.won && !e.repeat && G.isFinalFoe(e.foe) && !G.summitReached(s)) {
    return `천하오절: 서열 ${G.foeRank(e.foe)}위 ${G.foeTitle(e.foe)} (이번 생 ${formatDuration(s.lifeTime)})`;
  }
  if (e.type === 'spring') return e.count === 1 || e.count % 10 === 0 ? `영천수 ${e.count}병` : null;
  if (e.type === 'breakthrough') {
    // 환골탈태한 뒤에 다시 오르는 길은 초절정 초입에 돌아온 때만 적는다
    if (!firstTime) {
      return e.stage === B.STAGE_REBIRTH ? `초절정 초입에 다시 올랐다 (이번 생 ${formatDuration(s.lifeTime)})` : null;
    }
    const k = s.skills;
    return `돌파: ${G.stageName(e.stage)}  [심 ${k.mentalArt} 검 ${k.swordArt} 신 ${k.footwork} 호 ${k.bodyGuard}${s.beast > 0 ? ` 수 ${s.beast}` : ''}, 초당 ${formatNumber(G.qiRate(s))}, 서열 ${G.foeRank(s.rank)}위]`;
  }
  if (e.type === 'forge') return `병기: ${B.WEAPONS[e.weapon].name}`;
  if (e.type === 'ascend') return `등선: 영근 ${e.root} (영력 생산 ${G.rootMult(s).toFixed(1)}배, 향화 초당 ${G.incenseRate(s).toFixed(1)})`;
  if (e.type === 'root') return e.root % 5 === 0 ? `영근 ${e.root} (영력 생산 ${G.rootMult(s).toFixed(1)}배)` : null;
  if (e.type === 'spiritVein') return `오행 영맥: ${B.SPIRIT_VEINS[e.index].name} (영력 생산 ${G.spiritVeinMult(s).toFixed(2)}배)`;
  if (e.type === 'tribulation') return `천겁 ${e.count}회: 선골 +${e.gained} (합 ${e.sbone}, 영력 생산 ${G.sboneMult(s).toFixed(1)}배)`;
  if (e.type === 'sealStart') return `금제를 걸었다: ${B.SEALS[e.index].name} (${B.SEALS[e.index].rule})`;
  if (e.type === 'seal') return `금제를 넘겼다: ${B.SEALS[e.index].name} (${formatDuration(e.seconds)} 걸림, 영력 생산 ${G.sealMult(s)}배)`;
  if (e.type === 'trueSummit') return `선계의 문: 선방 1위를 꺾었다 (천겁 ${s.kalpas}회, 선골 ${s.sbone})`;
  if (e.type === 'branch') return `분파: ${B.BRANCHES[e.branch].name} (향화 초당 ${G.incenseRate(s).toFixed(0)}, 전력 ${formatNumber(G.sectPower(s))})`;
  if (e.type === 'guard') return `호신 법보: ${B.GUARD.name} (천겁 ${G.kalpaForecast(s).withstood}/${B.KALPA_BOLTS}줄기)`;
  if (e.type === 'lightningTemper') return `인뢰 세례: ${B.LIGHTNING_TEMPERS[e.index].name} (영력 생산 ${G.lightningTemperMult(s).toFixed(2)}배)`;
  if (e.type === 'artifact') return `법보: ${B.ARTIFACTS[e.artifact].name} (향화 초당 ${G.incenseRate(s).toFixed(1)})`;
  if (e.type === 'artifactRefine') return `법보 연마: ${B.ARTIFACTS[e.artifact].name} (영력 생산 ${G.artifactRefineMult(s).toFixed(2)}배)`;
  if (e.type === 'pill') return e.count === 1 || e.count % 10 === 0 ? `단약 ${e.count}알 (영력 생산 ${G.pillMult(s).toFixed(2)}배, 남은 영천수 ${G.springStock(s)}병)` : null;
  if (e.type === 'meridian') return s.rebirths === 0 ? `경맥: ${B.MERIDIANS[e.index]}` : null;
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
      rebirth: '해금: 환골탈태',
      library: '해금: 장경각',
      seclusion: '해금: 폐관실',
      cave: '해금: 비동 탐험',
      ultimate: '해금: 절초',
      tournament: '해금: 무림대회',
      war: '해금: 문파 대전',
      automation: '해금: 자동 돌파와 자동 탐험',
      autoWar: '해금: 자동 출정',
      deathGate: '해금: 생사현관과 자동 타통',
      autoTour: '해금: 자동 출전',
      finalFive: '해금: 천하오절',
      spiritVein: '해금: 오행 영맥',
      artifact: '해금: 법보',
      artifactRefine: '해금: 법보 연마',
      furnace: '해금: 연단로',
      beast: '해금: 영수',
      avatar: '해금: 분신',
      branch: '해금: 하계 분파',
      tribulation: '해금: 천겁',
      autoKalpa: '해금: 천겁 자동',
      seal: '해금: 금제 수련',
      kalpa: '해금: 천겁 준비와 호신 법보',
      lightningTemper: '해금: 인뢰 세례',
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
  // 처음 오르는 경지인지 알려고 돌파 사건을 보기 전의 최고 경지를 기억한다
  let peakSeen = 0;
  const note = (events: G.GameEvent[]) => {
    for (const e of events) {
      const firstTime = e.type === 'breakthrough' && e.stage > peakSeen;
      if (firstTime && e.type === 'breakthrough') peakSeen = e.stage;
      const label = describe(e, s, firstTime);
      if (label) marks.push({ time: s.time, label });
    }
  };
  let sinceAct = opt.actEvery;
  let reachedEnd = -1;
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
    // 금제 다섯을 다 넘긴 뒤에도 한 시간을 더 돌려서 마지막에 열린 기능이 어떻게 도는지 본다
    if (reachedEnd < 0 && s.seals >= B.SEALS.length) reachedEnd = s.time;
    if (reachedEnd >= 0 && s.time - reachedEnd >= 3600) break;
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
  const pct = (v: number) => `${total ? Math.round((v / total) * 100) : 0}%`;
  console.log(`내공 지출: 심법 ${pct(stats.spentMental)}, 전투 무공 ${pct(stats.spentCombat)}, 돌파 ${pct(stats.spentBreak)}, 경맥 ${pct(stats.spentMeridian)}`);
  console.log(`환골탈태 ${state.rebirths}회, 근골 ${state.bone} (내공 생산 ${G.boneMult(state).toFixed(1)}배), 해독한 비급 ${state.manuals}권, 유물 ${state.relics}점, 무림대회 최고 ${state.tourBest}연승, 영천수 ${state.springs}병, 복속 ${state.rivals}곳`);
  console.log(`제자 ${state.disciples.join('/')}, 문파 배수 ${G.sectMult(state).toFixed(2)}, 초당 은자 ${formatNumber(G.silverRate(state))}, 병기 ${B.WEAPONS[state.weapon].name}, 연무장 ${state.halls.trainingGround} 표국 ${state.halls.escortAgency}, 경맥 ${state.meridians}, 잡은 기연 ${stats.fortunes}`);
  if (state.ascended) console.log(`천겁 ${state.kalpas}회, 선골 ${state.sbone} (영력 생산 ${G.sboneMult(state).toFixed(1)}배), 선계의 문 ${state.trueAt > 0 ? formatDuration(state.trueAt) : '닿지 못함'}, 금제 ${state.seals}/${B.SEALS.length} (영력 생산 ${G.sealMult(state)}배)`);
  if (state.ascended) console.log(`분파 ${state.branches}곳, 호신 법보 ${state.guard ? '있음' : '없음'}, 천겁 ${G.kalpaForecast(state).withstood}/${B.KALPA_BOLTS}줄기`);
  if (state.ascended) console.log(`영수 ${state.beast}레벨, 영근 ${state.root} (영력 생산 ${G.rootMult(state).toFixed(1)}배), 법보 ${state.artifacts}점, 단약 ${state.pills}알 (영력 생산 ${G.pillMult(state).toFixed(2)}배), 향화 ${formatNumber(state.incense)} (초당 ${G.incenseRate(state).toFixed(1)})`);
  console.log(`명성만 기다린 시간: ${formatDuration(stats.fameWait)}, 가장 긴 간격: ${formatDuration(longest)}`);
  return marks;
}

const HOUR = 3600;
// HOURS=60처럼 주면 그 시간까지만 돌린다. 무협편만 빨리 볼 때 쓴다
const LIMIT = Number(process.env.HOURS ?? 420) * HOUR;
const base = { combatSkills: COMBAT, payback: 120, rebirthRatio: 1.5 };
if (process.argv.includes('--pacing') || process.argv.includes('--visits')) {
  // 접속 시험은 게임이 켜 준 대리 강화를 유지하고 매 30초에만 직접 조작한다.
  const options = { ...base, name: '접속 시험', breath: false, actEvery: 30 };
  const stats: Stats = { fameWait: 0, spentMental: 0, spentCombat: 0, spentBreak: 0, spentMeridian: 0, fortunes: 0 };
  if (process.argv.includes('--pacing')) {
    comparePacing((s, rebirthRatio, together) => act(s, { ...options, rebirthRatio }, stats, { explore: true, together }), options.actEvery);
  } else {
    compareVisits((s, explore) => act(s, options, stats, { explore }), options.actEvery);
  }
} else runContinuous();

function runContinuous() {
  const active = report({ ...base, name: '능동 봇 (호흡 가속 유지, 1초마다 조작)', breath: true, actEvery: 1 }, LIMIT);
  const casual = report({ ...base, name: '느긋한 봇 (호흡 가속 없음, 30초마다 조작)', breath: false, actEvery: 30 }, LIMIT);
  // BOTS=2로 돌리면 앞의 두 봇만 돌린다. 수치를 맞추는 동안 빨리 보려는 것이다
  const few = process.env.BOTS === '2';
  const skip = null;
  const mental = few ? skip : report({ ...base, name: '심법을 넉넉히 올리는 봇 (본전 회수 10분까지)', breath: true, actEvery: 1, payback: 600 }, LIMIT);
  const single = few ? skip : report({ ...base, name: '검법만 올리는 봇', breath: true, actEvery: 1, combatSkills: ['swordArt'] }, LIMIT);
  const eager = few ? skip : report({ ...base, name: '환골탈태를 서두르는 봇 (근골 배수 1.2배마다)', breath: true, actEvery: 1, rebirthRatio: 1.2 }, LIMIT);
  const patient = few ? skip : report({ ...base, name: '환골탈태를 미루는 봇 (근골 배수 3배마다)', breath: true, actEvery: 1, rebirthRatio: 3 }, LIMIT);

  const timeOf = (marks: Mark[], label: string) => marks.find((m) => m.label.startsWith(label))?.time ?? Infinity;
  const when = (time: number) => (Number.isFinite(time) ? formatDuration(time) : '닿지 못함');
  const PEAK = '돌파: 절정 초입';
  const REBIRTH = '돌파: 초절정 초입';
  const LIBRARY = '돌파: 초절정 숙련';
  const SECLUSION = '돌파: 초절정 대성';
  const CAVE = '돌파: 화경 초입';
  const ULTIMATE = '돌파: 화경 숙련';
  const TOURNAMENT = '돌파: 화경 대성';
  const WAR = '돌파: 현경 초입';
  const AUTOMATION = '돌파: 현경 숙련';
  const AUTO_WAR = '돌파: 현경 대성';
  const DEATH_GATE = '돌파: 생사경 초입';
  const AUTO_TOUR = '돌파: 생사경 숙련';
  const FINAL_FIVE = '돌파: 생사경 대성';
  const SUMMIT = '천하제일';
  console.log('\n== 검사 ==');
  const ratio = (label: string) => {
    const first = timeOf(active, label);
    const other = timeOf(casual, label);
    return Number.isFinite(first) && first > 0 && Number.isFinite(other) ? `${(other / first).toFixed(2)}배` : '비교 불가';
  };
  console.log(`능동과 느긋한 봇의 속도 비: 절정 초입 ${ratio(PEAK)}, 초절정 초입 ${ratio(REBIRTH)}, 초절정 대성 ${ratio(SECLUSION)}, 화경 대성 ${ratio(TOURNAMENT)}, 현경 대성 ${ratio(AUTO_WAR)}, 천하제일 ${ratio(SUMMIT)}`);
  for (const [name, marks] of [['능동', active], ['느긋한', casual], ['심법', mental], ['검법만', single], ['서두르는', eager], ['미루는', patient]] as const) {
    if (!marks) continue;
    console.log(`${name.padEnd(5)} 봇: 환골탈태 해금 ${when(timeOf(marks, REBIRTH))}, 장경각 ${when(timeOf(marks, LIBRARY))}, 폐관실 ${when(timeOf(marks, SECLUSION))}, 비동 ${when(timeOf(marks, CAVE))}, 절초 ${when(timeOf(marks, ULTIMATE))}, 무림대회 ${when(timeOf(marks, TOURNAMENT))}, 문파 대전 ${when(timeOf(marks, WAR))}, 자동화 ${when(timeOf(marks, AUTOMATION))}, 자동 출정 ${when(timeOf(marks, AUTO_WAR))}, 생사현관 ${when(timeOf(marks, DEATH_GATE))}, 자동 출전 ${when(timeOf(marks, AUTO_TOUR))}, 천하오절 ${when(timeOf(marks, FINAL_FIVE))}, 천하제일 ${when(timeOf(marks, SUMMIT))}`);
  }
  // 선협편. 등선한 때와, 그 뒤로 선계의 소단계에 닿기까지 걸린 시간
  const ASCEND = '등선';
  const since = (marks: Mark[], label: string) => {
    const reached = timeOf(marks, label);
    return Number.isFinite(reached) ? formatDuration(reached - timeOf(marks, ASCEND)) : '닿지 못함';
  };
  for (const [name, marks] of [['능동', active], ['느긋한', casual], ['심법', mental], ['서두르는', eager], ['미루는', patient]] as const) {
    if (!marks) continue;
    const steps = ['연기 숙련', '연기 대성', '축기 초입', '축기 숙련', '축기 대성', '금단 초입', '금단 숙련', '금단 대성', '원영 초입', '원영 숙련', '원영 대성', '화신 초입', '화신 숙련', '화신 대성', '합체 초입', '합체 숙련', '합체 대성', '대승 초입', '대승 숙련', '대승 대성', '도겁 초입', '도겁 숙련', '도겁 대성', '진선 초입', '진선 숙련', '진선 대성'];
    console.log(`${name.padEnd(5)} 봇: 등선 ${when(timeOf(marks, ASCEND))}, 그 뒤로 ${steps.map((step) => `${step} ${since(marks, `돌파: ${step}`)}`).join(', ')}`);
  }
  if (single) {
    const one = timeOf(single, PEAK);
    const many = timeOf(active, PEAK);
    const result = Number.isFinite(one) && Number.isFinite(many) ? (one > many ? '예' : '아니오') : '비교 불가';
    console.log(`검법만 올리는 봇이 더 느린가: ${result}`);
  }
}
