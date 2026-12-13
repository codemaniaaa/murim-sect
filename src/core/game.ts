/**
 * 시뮬레이션 코어. 화면과 브라우저 API를 쓰지 않는다.
 * 난수가 없고 고정 틱으로 돌기 때문에 같은 입력이면 같은 결과가 나온다.
 */
import * as B from './balance';
import type { ArtifactKind, FoeKind, HallId, RelicKind, SkillId } from './balance';
import {
  ACHIEVEMENTS,
  achievementById,
  achievementMult,
  equippedTitle,
  mortalRecalled,
  syncAchievements,
  unclaimedAchievementCount,
  type AchievementDef,
} from './achievements';
import {
  CODEX_CATEGORIES,
  CODEX_ENTRIES,
  RECALL_HINT,
  canClaimCodex,
  codexCount,
  codexMult,
  codexReachableTier,
  type CodexCategory,
  type CodexEntry,
} from './codex';

export {
  ACHIEVEMENTS,
  achievementById,
  achievementMult,
  equippedTitle,
  mortalRecalled,
  syncAchievements,
  unclaimedAchievementCount,
  type AchievementDef,
};
export {
  CODEX_CATEGORIES,
  CODEX_ENTRIES,
  RECALL_HINT,
  canClaimCodex,
  codexCount,
  codexMult,
  codexReachableTier,
  type CodexCategory,
  type CodexEntry,
};

export interface DuelState {
  /** 상대 번호. 0이 서열 100위다 */
  foe: number;
  heroHp: number;
  foeHp: number;
  elapsed: number;
  /** 이미 꺾은 상대와 다시 겨루는 중인가 */
  repeat: boolean;
  /** 무림대회의 한 판인가 */
  tour?: boolean;
}

export interface GameState {
  /** 누적 플레이 시간(초) */
  time: number;
  qi: number;
  fame: number;
  /** 소단계 번호. 0은 삼류 초입, 8은 일류 대성 */
  stage: number;
  /** 지금까지 올라 본 가장 높은 소단계. 한 번 열린 기능은 환골탈태해도 닫히지 않는다 */
  peak: number;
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
  /** 은자. 문파의 재화다 */
  silver: number;
  /** 계층별 제자의 수 */
  disciples: number[];
  /** 병기의 등급. 0은 목검 */
  weapon: number;
  /** 전각의 레벨. 0은 아직 증축하지 않은 것 */
  halls: Record<HallId, number>;
  /** 영약의 효과가 남은 시간 */
  elixir: number;
  /** 뚫은 경맥의 수 */
  meridians: number;
  /** 대리 강화를 켰는가 */
  autoUpgrade: boolean;
  /** 대리 강화가 마지막으로 살핀 뒤 지난 시간 */
  autoUpgradeTimer: number;
  /** 기연이 지금 화면에 나타나 있는가 */
  fortuneActive: boolean;
  /** 기연이 나타나기까지, 또는 나타난 기연이 사라지기까지 남은 시간 */
  fortuneTimer: number;
  /** 기연이 나타난 자리. 0과 1 사이의 값이고 화면이 위치로 바꿔 쓴다 */
  fortuneSpot: number;
  /** 지금 나타나 있는 기연이 희귀 기연(奇)인가 */
  fortuneRare: boolean;
  /** 희귀 기연(奇)의 수련 가속이 남은 시간(초) */
  fortuneBoost: number;
  /** 지금까지 기연을 잡은 누적 횟수 */
  fortunesTaken: number;
  /** 근골. 환골탈태로 얻고 내공 생산을 늘린다 */
  bone: number;
  /** 환골탈태한 횟수 */
  rebirths: number;
  /** 이번 생에 쌓은 내공. 쓴 것도 포함한다 */
  lifeQi: number;
  /** 지난 생들에 쌓은 내공 */
  pastQi: number;
  /** 이번 생이 시작되고 지난 시간(초) */
  lifeTime: number;
  /** 해독을 마친 비급의 수. 다음에 해독할 비급의 번호이기도 하다 */
  manuals: number;
  /** 비급을 해독하는 중인가 */
  studying: boolean;
  /** 해독이 끝나기까지 남은 시간(초) */
  studyLeft: number;
  /** 비동에서 가져온 유물의 수. 다음에 탐험할 층의 번호이기도 하다 */
  relics: number;
  /** 탐험대가 비동에 들어가 있는가 */
  exploring: boolean;
  /** 탐험이 끝나기까지 남은 시간(초) */
  exploreLeft: number;
  /** 절초를 다시 쓰기까지 남은 시간(초). 0이면 쓸 수 있다 */
  ultCooldown: number;
  /** 절초 자동 발동을 켰는가 */
  autoUlt: boolean;
  /** 이번 무림대회에서 이긴 판의 수 */
  tourWins: number;
  /** 무림대회의 최고 기록 */
  tourBest: number;
  /** 무림대회에 다시 나설 수 있기까지 남은 시간(초) */
  tourCooldown: number;
  /** 비동 심층에서 길어 온 영천수의 수 */
  springs: number;
  /** 복속시킨 맞수 문파의 수. 다음에 공략할 문파의 번호이기도 하다 */
  rivals: number;
  /** 문파 대전에 출정해 있는가 */
  warring: boolean;
  /** 지금 공략하는 문파의 병력을 깎은 양 */
  warProgress: number;
  /** 자동 돌파를 켰는가 */
  autoBreak: boolean;
  /** 자동 탐험을 켰는가 */
  autoExplore: boolean;
  /** 자동 출정을 켰는가 */
  autoWar: boolean;
  /** 경맥 자동 타통을 켰는가 */
  autoMeridian: boolean;
  /** 무림대회 자동 출전을 켰는가 */
  autoTour: boolean;
  /** 천하제일이 된 때의 누적 플레이 시간(초). 0이면 아직이다 */
  summitAt: number;
  /** 무공마다 깨친 초식의 수. 환골탈태해도 남아서, 다시 오르는 길에는 초식을 새로 깨쳤다고 알리지 않는다 */
  forms: Record<SkillId, number>;
  /** 등선했는가. 등선한 뒤로 내공(qi)은 영력이고, 경지와 서열은 선계의 것이다 */
  ascended: boolean;
  /** 등선한 때의 누적 플레이 시간(초) */
  ascendedAt: number;
  /** 영근. 등선할 때 근골이 굳어 되고, 그 뒤로는 향화로 기른다 */
  root: number;
  /** 향화로 영근을 기른 횟수. 다음 값이 여기서 나온다 */
  rootGrown: number;
  /** 향화. 하계 문파가 올려 보낸다 */
  incense: number;
  /** 정화한 오행 영맥의 수. 다음에 정화할 영맥의 번호이기도 하다 */
  spiritVeins: number;
  /** 벼린 법보의 수. 다음에 벼릴 법보의 번호이기도 하다 */
  artifacts: number;
  /** 연마한 법보의 수. 벼린 법보를 차례로 영력으로 연마한다 */
  artifactRefines: number;
  /** 구운 단약의 수. 한 알에 영천수 한 병을 썼다 */
  pills: number;
  /** 연단로에 단약을 굽고 있는가 */
  baking: boolean;
  /** 굽기가 끝나기까지 남은 시간(초) */
  bakeLeft: number;
  /** 다 구우면 이어서 굽게 켜 두었는가 */
  autoBake: boolean;
  /** 영수의 레벨. 0은 아직 곁에 없는 것 */
  beast: number;
  /** 분신에게 하계 문파를 맡겼는가 */
  autoSect: boolean;
  /** 분신이 마지막으로 문파를 살핀 뒤 지난 시간 */
  autoSectTimer: number;
  /** 기록을 시작한 뒤 분신이 직접 영입한 제자 수. 수동 영입과 첫 입문은 제외한다 */
  avatarRecruits: number;
  /** 세운 하계 분파의 수. 다음에 세울 분파의 번호이기도 하다 */
  branches: number;
  /** 분파를 세우는 중인가 */
  building: boolean;
  /** 지금 세우는 분파의 공사를 깎은 양 */
  buildProgress: number;
  /** 호신 법보를 벼렸는가 */
  guard: boolean;
  /** 마친 인뢰 세례의 단계 수. 다음에 받을 세례의 번호이기도 하다 */
  lightningTempers: number;
  /** 선골. 천겁을 넘겨 얻고 영력 생산을 늘린다 */
  sbone: number;
  /** 천겁을 넘긴 횟수 */
  kalpas: number;
  /** 천겁을 저절로 넘게 켜 두었는가 */
  autoKalpa: boolean;
  /** 선방 1위를 꺾어 선계의 문이 열린 때의 누적 플레이 시간(초). 0이면 아직이다 */
  trueAt: number;
  /** 넘긴 금제의 수. 다음에 걸 금제의 번호이기도 하다 */
  seals: number;
  /** 금제를 건 채로 오르는 중인가 */
  sealing: boolean;
  /**
   * 강호 기록. 일을 처음 이룬 때의 누적 플레이 시간(초)을 이름표마다 적는다.
   * 기록이 생기기 전에 이룬 일은 때를 몰라서 -1로 적는다
   */
  annals: Record<string, number>;
  /** 경지 고수와 여섯 맞수. 환골탈태와 천겁을 지나도 대면과 격파 기록은 남는다. */
  duelMemories: Partial<Record<number, 'met' | 'won'>>;
  /** 인물첩에 적는 정규 비무 최단 승리 시간(초). 시간을 모르는 옛 승리는 비워 둔다. */
  duelBests: Partial<Record<number, number>>;
  /** 최근 환골탈태·천겁 회차 기록. 강호 기록의 회차 비교표에 쓴다(최대 30건) */
  runs: RunRecord[];
  /** 달성한 업적의 열쇠 목록 */
  achievements: string[];
  /** 보상을 수령해 영구 배수가 적용된 업적의 열쇠 목록 */
  claimedAchievements: string[];
  /** 수령한 강호 화첩 수집 이정표 단계 수(0..CODEX_TIERS.length) */
  codexClaimed: number;
  /** 지금 주인공 초상 띠에 장착한 강호 칭호의 업적 열쇠. 빈 글이면 미장착 */
  title: string;
  /** 난수의 씨앗. 기연의 간격을 정하는 데만 쓴다. 상태 안에 있어서 같은 입력이면 같은 결과가 나온다 */
  seed: number;
}

/** 환골탈태·천겁 한 회차의 요약 기록 */
export interface RunRecord {
  kind: 'rebirth' | 'kalpa';
  /** 몇 번째 회차인가 */
  num: number;
  /** 이번 생에 걸린 시간(초) */
  seconds: number;
  /** 그 회차에서 얻은 근골 또는 선골 */
  gained: number;
  /** 넘길 때 도달한 경지 단계 */
  stage: number;
  /** 환골탈태 직전의 제자 수. 기록이 없던 생은 비워 둔다 */
  keptDisciples?: number;
  /** 다음 생에서 이 경지에 처음 돌아온 시간(초). 그 전에 다시 환골탈태하면 비어 있다 */
  returnSeconds?: number;
}

export type GameEvent =
  | {
      type: 'unlock';
      what:
        | 'duel'
        | 'footwork'
        | 'bodyGuard'
        | 'autoDuel'
        | 'fortune'
        | 'sect'
        | 'weapon'
        | 'halls'
        | 'meridian'
        | 'escort'
        | 'rebirth'
        | 'library'
        | 'seclusion'
        | 'cave'
        | 'ultimate'
        | 'tournament'
        | 'war'
        | 'automation'
        | 'autoWar'
        | 'deathGate'
        | 'autoTour'
        | 'finalFive'
        | 'spiritVein'
        | 'artifact'
        | 'artifactRefine'
        | 'furnace'
        | 'beast'
        | 'avatar'
        | 'branch'
        | 'kalpa'
        | 'lightningTemper'
        | 'tribulation'
        | 'autoKalpa'
        | 'seal';
    }
  | { type: 'rebirth'; gained: number; bone: number; count: number }
  | { type: 'ascend'; root: number }
  | { type: 'root'; root: number }
  | { type: 'spiritVein'; index: number }
  | { type: 'artifact'; artifact: number }
  | { type: 'artifactRefine'; artifact: number }
  | { type: 'bakeStart' }
  | { type: 'pill'; count: number }
  | { type: 'beast'; level: number; milestone: boolean }
  | { type: 'avatarRecruit' }
  | { type: 'branchStart'; branch: number }
  | { type: 'branch'; branch: number }
  | { type: 'guard' }
  | { type: 'lightningTemper'; index: number }
  | { type: 'tribulation'; gained: number; sbone: number; count: number }
  | { type: 'trueSummit'; time: number }
  | { type: 'studyStart'; manual: number }
  | { type: 'manual'; manual: number }
  | { type: 'exploreStart'; depth: number }
  | { type: 'relic'; relic: number }
  | { type: 'spring'; count: number }
  | { type: 'warStart'; rival: number }
  | { type: 'conquest'; rival: number }
  | { type: 'summit'; time: number }
  | { type: 'ultimate'; damage: number; auto: boolean }
  | { type: 'tourStart' }
  | { type: 'tourEnd'; wins: number; best: number; improved: boolean; prize: number }
  | { type: 'hall'; hall: HallId; level: number }
  | { type: 'elixir' }
  | { type: 'meridian'; index: number }
  | { type: 'fortune'; phase: 'appear' | 'gone'; rare?: true }
  | { type: 'fortune'; phase: 'taken'; qi: number; rare?: true }
  | { type: 'achievement'; id: string }
  | { type: 'recruit'; tier: number; count: number }
  | { type: 'tierUnlock'; tier: number }
  | { type: 'forge'; weapon: number }
  | { type: 'milestone'; skill: SkillId; level: number; form: string; first: boolean }
  | { type: 'breakthrough'; stage: number }
  | { type: 'sealStart'; index: number }
  | { type: 'seal'; index: number; seconds: number; count: number }
  | { type: 'sealLift'; index: number }
  | { type: 'duelStart'; foe: number; repeat: boolean; firstMeeting?: true }
  | { type: 'duelEnd'; foe: number; won: boolean; repeat: boolean; fame: number; reason: DuelOutcome; firstVictory?: true };

/** 비무의 결과. 이겼거나, 먼저 쓰러졌거나, 제한 시간 안에 쓰러뜨리지 못했다 */
export type DuelOutcome = 'win' | 'defeated' | 'timeout';

export function createState(): GameState {
  return {
    time: 0,
    qi: 0,
    fame: 0,
    stage: 0,
    peak: 0,
    skills: { mentalArt: 1, swordArt: 0, footwork: 0, bodyGuard: 0 },
    rank: 0,
    duel: null,
    rest: 0,
    autoDuel: false,
    breath: 0,
    silver: 0,
    disciples: B.DISCIPLE_TIERS.map(() => 0),
    weapon: 0,
    halls: { trainingGround: 0, escortAgency: 0, seclusionRoom: 0 },
    elixir: 0,
    meridians: 0,
    autoUpgrade: false,
    autoUpgradeTimer: 0,
    fortuneActive: false,
    fortuneTimer: 0,
    fortuneSpot: 0.5,
    fortuneRare: false,
    fortuneBoost: 0,
    fortunesTaken: 0,
    bone: 0,
    rebirths: 0,
    lifeQi: 0,
    pastQi: 0,
    lifeTime: 0,
    manuals: 0,
    studying: false,
    studyLeft: 0,
    relics: 0,
    exploring: false,
    exploreLeft: 0,
    ultCooldown: 0,
    autoUlt: false,
    tourWins: 0,
    tourBest: 0,
    tourCooldown: 0,
    springs: 0,
    rivals: 0,
    warring: false,
    warProgress: 0,
    autoBreak: false,
    autoExplore: false,
    autoWar: false,
    autoMeridian: false,
    autoTour: false,
    summitAt: 0,
    forms: { mentalArt: 0, swordArt: 0, footwork: 0, bodyGuard: 0 },
    ascended: false,
    ascendedAt: 0,
    root: 0,
    rootGrown: 0,
    incense: 0,
    spiritVeins: 0,
    artifacts: 0,
    artifactRefines: 0,
    pills: 0,
    baking: false,
    bakeLeft: 0,
    autoBake: false,
    beast: 0,
    autoSect: false,
    autoSectTimer: 0,
    avatarRecruits: 0,
    branches: 0,
    building: false,
    buildProgress: 0,
    guard: false,
    lightningTempers: 0,
    sbone: 0,
    kalpas: 0,
    autoKalpa: false,
    trueAt: 0,
    seals: 0,
    sealing: false,
    annals: { 'realm-0': 0 },
    duelMemories: {},
    duelBests: {},
    runs: [],
    achievements: [],
    claimedAchievements: [],
    codexClaimed: 0,
    title: '',
    seed: 0x9e3779b9,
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

/**
 * 몇째 마일스톤에서 깨치는 초식의 이름. 앞의 여섯은 저마다의 초식이고,
 * 그 뒤로는 마지막 초식의 성이 오른다('반박귀진 2성')
 */
export function formName(id: SkillId, index: number, immortal = false): string {
  const forms = (immortal ? B.IMMORTAL_FORMS : B.FORMS)[id];
  const last = forms.length - 1;
  return index <= last ? forms[index] : `${forms[last]} ${index - last + 1}성`;
}

/** 그 레벨 다음의 마일스톤에서 깨칠 초식의 이름. 더 없으면 null */
export function nextForm(id: SkillId, level: number, immortal = false): string | null {
  const count = milestoneCount(level);
  return count < B.MILESTONES.length ? formName(id, count, immortal) : null;
}

/** 무공의 효과. 레벨에 비례하고 마일스톤마다 2배가 된다 */
export function skillEffect(level: number): number {
  return level * B.MILESTONE_MULT ** milestoneCount(level);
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
  B.MILESTONES.forEach((m, index) => {
    if (!(before < m && s.skills[id] >= m)) return;
    // 그 초식을 처음 깨쳤는가. 환골탈태한 뒤 다시 오르는 길에서는 처음이 아니다
    const first = index >= s.forms[id];
    if (first) s.forms[id] = index + 1;
    events.push({ type: 'milestone', skill: id, level: m, form: formName(id, index, s.ascended), first });
  });
  if (id === 'mentalArt' && s.skills.swordArt === 0 && s.skills.mentalArt >= B.SWORD_UNLOCK_LEVEL) {
    s.skills.swordArt = 1;
    events.push({ type: 'unlock', what: 'duel' });
  }
  return events;
}

// ---------------------------------------------------------------- 경지

/** 선계의 소단계인가 */
export function immortalStage(stage: number): boolean {
  return stage >= B.IMMORTAL_STAGE;
}

/** 경지가 주는 전체 배수. 선계에서는 연기 초입부터 다시 센다 */
export function realmMult(stage: number): number {
  return B.STAGE_MULT ** (immortalStage(stage) ? stage - B.IMMORTAL_STAGE : stage);
}

export function stageName(stage: number): string {
  const n = B.SUBSTAGE_NAMES.length;
  if (immortalStage(stage)) {
    const i = stage - B.IMMORTAL_STAGE;
    return `${B.IMMORTAL_REALM_NAMES[Math.floor(i / n)]} ${B.SUBSTAGE_NAMES[i % n]}`;
  }
  return `${B.REALM_NAMES[Math.floor(stage / n)]} ${B.SUBSTAGE_NAMES[stage % n]}`;
}

/** 선방의 상대를 count명 차례로 처음 꺾었을 때 쌓이는 명성 */
export function immortalFameUpTo(count: number): number {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += fameReward(B.IMMORTAL_FOE + i);
  return sum;
}

/** 지금 단계에서 다음 단계로 오르는 데 필요한 내공(선계에서는 영력)과 명성. 마지막 단계면 null */
export function breakRequirement(stage: number): { qi: number; fame: number } | null {
  if (immortalStage(stage)) {
    if (stage >= B.IMMORTAL_STAGE_END) return null;
    const i = stage - B.IMMORTAL_STAGE;
    let qi = B.IMMORTAL_BREAK_QI_BASE;
    for (let k = 0; k < i; k++) qi *= B.IMMORTAL_BREAK_QI_STEPS[k];
    // 소단계의 네 명을 다 꺾어야 넘는다
    return { qi, fame: immortalFameUpTo((i + 1) * B.FOES_PER_STAGE) };
  }
  if (stage >= B.STAGE_COUNT - 1) return null;
  let qi = B.BREAK_QI_BASE;
  for (let i = 0; i < stage; i++) qi *= B.BREAK_QI_STEPS[i];
  return {
    qi,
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
  // 최고 경지 이하의 돌파도 세어야 한다. 직접 돌파와 폐관 중 자동 돌파가 모두 여기를 지난다.
  const previous = s.runs.at(-1);
  if (!s.ascended && previous?.kind === 'rebirth' && previous.num === s.rebirths &&
      previous.stage === s.stage && previous.returnSeconds === undefined) {
    previous.returnSeconds = s.lifeTime;
  }
  events.push({ type: 'breakthrough', stage: s.stage });
  events.push(...sealStep(s));
  // 기능은 그 단계에 처음 올랐을 때만 열린다. 환골탈태한 뒤 다시 오를 때는 이미 열려 있다
  if (s.stage <= s.peak) return events;
  s.peak = s.stage;
  if (s.stage % B.SUBSTAGE_NAMES.length === 0) note(s, `realm-${s.stage / B.SUBSTAGE_NAMES.length}`);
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
  if (s.stage === B.STAGE_FORTUNE) {
    s.fortuneActive = false;
    s.fortuneTimer = B.FORTUNE_FIRST_DELAY;
    events.push({ type: 'unlock', what: 'fortune' });
  }
  if (s.stage === B.STAGE_SECT) {
    // 첫 제자는 제 발로 찾아온다
    s.disciples[0] = Math.max(1, s.disciples[0]);
    s.autoUpgrade = true;
    events.push({ type: 'unlock', what: 'sect' });
  }
  if (s.stage === B.STAGE_WEAPON) events.push({ type: 'unlock', what: 'weapon' });
  if (s.stage === B.STAGE_HALLS) events.push({ type: 'unlock', what: 'halls' });
  if (s.stage === B.STAGE_MERIDIAN) events.push({ type: 'unlock', what: 'meridian' });
  if (s.stage === B.STAGE_ESCORT) events.push({ type: 'unlock', what: 'escort' });
  if (s.stage === B.STAGE_REBIRTH) events.push({ type: 'unlock', what: 'rebirth' });
  if (s.stage === B.STAGE_LIBRARY) events.push({ type: 'unlock', what: 'library' });
  if (s.stage === B.STAGE_SECLUSION) events.push({ type: 'unlock', what: 'seclusion' });
  if (s.stage === B.STAGE_CAVE) events.push({ type: 'unlock', what: 'cave' });
  if (s.stage === B.STAGE_ULTIMATE) {
    s.autoUlt = true;
    events.push({ type: 'unlock', what: 'ultimate' });
  }
  if (s.stage === B.STAGE_TOURNAMENT) events.push({ type: 'unlock', what: 'tournament' });
  if (s.stage === B.STAGE_WAR) events.push({ type: 'unlock', what: 'war' });
  if (s.stage === B.STAGE_AUTOMATION) {
    s.autoBreak = true;
    s.autoExplore = true;
    events.push({ type: 'unlock', what: 'automation' });
  }
  if (s.stage === B.STAGE_AUTO_WAR) {
    s.autoWar = true;
    events.push({ type: 'unlock', what: 'autoWar' });
  }
  if (s.stage === B.STAGE_DEATH_GATE) {
    s.autoMeridian = true;
    events.push({ type: 'unlock', what: 'deathGate' });
  }
  if (s.stage === B.STAGE_AUTO_TOUR) {
    s.autoTour = true;
    events.push({ type: 'unlock', what: 'autoTour' });
  }
  if (s.stage === B.STAGE_FINAL_FIVE) events.push({ type: 'unlock', what: 'finalFive' });
  if (s.stage === B.STAGE_SPIRIT_VEIN) events.push({ type: 'unlock', what: 'spiritVein' });
  if (s.stage === B.STAGE_ARTIFACT) events.push({ type: 'unlock', what: 'artifact' });
  if (s.stage === B.STAGE_ARTIFACT_REFINE) events.push({ type: 'unlock', what: 'artifactRefine' });
  if (s.stage === B.STAGE_FURNACE) {
    // 연단로는 불을 넣어 둔 채로 열린다. 영천수가 있으면 바로 굽기 시작한다
    s.autoBake = true;
    events.push({ type: 'unlock', what: 'furnace' });
  }
  if (s.stage === B.STAGE_BEAST) {
    s.beast = Math.max(1, s.beast);
    events.push({ type: 'unlock', what: 'beast' });
  }
  if (s.stage === B.STAGE_AVATAR) {
    s.autoSect = true;
    events.push({ type: 'unlock', what: 'avatar' });
  }
  if (s.stage === B.STAGE_BRANCH) events.push({ type: 'unlock', what: 'branch' });
  if (s.stage === B.STAGE_KALPA) events.push({ type: 'unlock', what: 'kalpa' });
  if (s.stage === B.STAGE_LIGHTNING_TEMPER) events.push({ type: 'unlock', what: 'lightningTemper' });
  if (s.stage === B.STAGE_TRIBULATION) events.push({ type: 'unlock', what: 'tribulation' });
  // 천겁을 저절로 넘는 것은 꺼진 채로 열린다. 진선의 벽을 넘으려는 때에 연기로 돌아가면 곤란하다
  if (s.stage === B.STAGE_TRUE) events.push({ type: 'unlock', what: 'autoKalpa' });
  if (s.stage === B.STAGE_SEAL) events.push({ type: 'unlock', what: 'seal' });
  return events;
}

// ---------------------------------------------------------------- 수련

export function breathActive(s: GameState): boolean {
  return s.breath > 0;
}

/** 영약과 호흡 가속을 뺀 초당 내공 생산. 오래 이어지는 배수만 곱한 값이다 */
export function steadyQiRate(s: GameState): number {
  // 선계의 영력에는 하계에서 쌓은 배수가 닿지 않는다. 공법과 경지, 영근, 법보, 단약만 곱한다
  if (s.ascended) {
    return (
      B.QI_PER_LEVEL *
      skillEffect(s.skills.mentalArt) *
      realmMult(s.stage) *
      rootMult(s) *
      spiritVeinMult(s) *
      artifactMult(s, 'qi') *
      artifactRefineMult(s) *
      pillMult(s) *
      lightningTemperMult(s) *
      (sealed(s, 'sbone') ? 1 : sboneMult(s)) *
      sealMult(s) *
      achievementMult(s) *
      codexMult(s)
    );
  }
  return (
    B.QI_PER_LEVEL *
    skillEffect(s.skills.mentalArt) *
    manualMult(s, 'mentalArt') *
    realmMult(s.stage) *
    sectMult(s) *
    meridianMult(s) *
    boneMult(s) *
    relicMult(s, 'qi') *
    tourMult(s) *
    springMult(s) *
    tributeQiMult(s) *
    achievementMult(s) *
    codexMult(s)
  );
}

/** 내공 생산에 곱하는 배수 하나 */
export interface QiFactor {
  label: string;
  mult: number;
}

/**
 * 내공(선계에서는 영력) 생산의 셈. 심법이 주는 바탕에 배수들을 곱한다. 곱하면 qiRate와 같다.
 * 화면의 주인공 책갈피가 이것을 펼쳐 보인다. 무엇이 생산을 끌어올렸는지 알 수 있게 하려는 것이다
 */
export function qiBreakdown(s: GameState): { base: number; factors: QiFactor[] } {
  const factors: QiFactor[] = [];
  const add = (label: string, mult: number) => factors.push({ label, mult });
  if (s.ascended) {
    add('경지', realmMult(s.stage));
    add('영근', rootMult(s));
    add('영맥', spiritVeinMult(s));
    add('법보', artifactMult(s, 'qi'));
    add('법보 연마', artifactRefineMult(s));
    add('단약', pillMult(s));
    add('인뢰 세례', lightningTemperMult(s));
    add('선골', sealed(s, 'sbone') ? 1 : sboneMult(s));
    add('금제', sealMult(s));
  } else {
    add('비급', manualMult(s, 'mentalArt'));
    add('경지', realmMult(s.stage));
    add('문파', sectMult(s));
    add('경맥', meridianMult(s));
    add('근골', boneMult(s));
    add('유물', relicMult(s, 'qi'));
    add('무림대회', tourMult(s));
    add('영천수', springMult(s));
    add('조공', tributeQiMult(s));
  }
  add('업적', achievementMult(s));
  add('화첩', codexMult(s));
  add('영약', elixirMult(s));
  if (breathActive(s)) add('호흡 가속', B.BREATH_MULT);
  if (fortuneBoostActive(s)) add('기연 가속', B.FORTUNE_BOOST_MULT);
  return { base: B.QI_PER_LEVEL * skillEffect(s.skills.mentalArt), factors };
}

/** 호흡 가속을 뺀 초당 내공 생산 */
export function baseQiRate(s: GameState): number {
  return steadyQiRate(s) * elixirMult(s);
}

/** 내공을 얻는다. 이번 생에 쌓은 양에도 더한다 */
function gainQi(s: GameState, amount: number): void {
  s.qi += amount;
  s.lifeQi += amount;
}

/** 희귀 기연(奇)의 수련 가속이 켜져 있는가 */
export function fortuneBoostActive(s: GameState): boolean {
  return s.fortuneBoost > 0;
}

/** 초당 내공 생산 */
export function qiRate(s: GameState): number {
  let rate = baseQiRate(s);
  if (breathActive(s)) rate *= B.BREATH_MULT;
  if (fortuneBoostActive(s)) rate *= B.FORTUNE_BOOST_MULT;
  return rate;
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

/** arts는 해독한 비급이 검법, 신법, 호체공의 효과에 주는 배수다 */
function statsFor(
  swordArt: number,
  footwork: number,
  bodyGuard: number,
  stage: number,
  weapon: number,
  arts: { swordArt: number; footwork: number; bodyGuard: number } = { swordArt: 1, footwork: 1, bodyGuard: 1 },
): Fighter {
  const m = realmMult(stage);
  return {
    atk: B.ATK_PER_EFFECT * skillEffect(swordArt) * arts.swordArt * m * B.WEAPONS[weapon].mult,
    spd: 1 + B.SPD_PER_EFFECT * skillEffect(footwork) * arts.footwork,
    hp: (B.HP_BASE + B.HP_PER_EFFECT * skillEffect(bodyGuard) * arts.bodyGuard) * m,
  };
}

export function heroStats(s: GameState): Fighter {
  // 하계의 병기와 비급, 유물은 선계에서 쓰지 못한다. 법보가 병기의 자리를 채운다
  if (s.ascended) {
    const stats = statsFor(s.skills.swordArt, s.skills.footwork, s.skills.bodyGuard, s.stage, 0);
    stats.atk = (stats.atk + beastAtk(s)) * artifactMult(s, 'atk');
    stats.hp *= guardMult(s);
    return stats;
  }
  return statsFor(s.skills.swordArt, s.skills.footwork, s.skills.bodyGuard, s.stage, s.weapon, {
    swordArt: manualMult(s, 'swordArt') * relicMult(s, 'swordArt'),
    footwork: manualMult(s, 'footwork') * relicMult(s, 'footwork'),
    bodyGuard: manualMult(s, 'bodyGuard') * relicMult(s, 'bodyGuard'),
  });
}

export function foeKind(foe: number): FoeKind {
  return B.FOE_KIND_ORDER[foe % B.FOE_KIND_ORDER.length];
}

/** 상대가 속한 소단계. 삼류 초입에는 세 명, 그 뒤로는 소단계마다 네 명이다 */
export function foeStage(foe: number): number {
  if (immortalFoe(foe)) return B.IMMORTAL_STAGE + Math.floor((foe - B.IMMORTAL_FOE) / B.FOES_PER_STAGE);
  return Math.min(B.STAGE_COUNT - 1, Math.floor((foe + 1) / B.FOES_PER_STAGE));
}

/** 기준 성장의 주인공이 그 소단계에서 갖는 능력치 */
export function referenceStats(stage: number): Fighter {
  if (immortalStage(stage)) {
    const levels = B.IMMORTAL_REFERENCE_LEVELS[Math.min(stage - B.IMMORTAL_STAGE, B.IMMORTAL_REFERENCE_LEVELS.length - 1)];
    const stats = statsFor(levels.swordArt, levels.footwork, levels.bodyGuard, stage, 0);
    // 영수는 검법과 같은 레벨로 기른 것으로 본다. 공격이 그만큼 더해진다
    if (levels.beast) stats.atk *= 2;
    stats.atk *= B.ARTIFACT_MULT ** (levels.artifacts ?? 0);
    if (levels.guard) stats.hp *= B.GUARD.mult;
    return stats;
  }
  const ref = B.REFERENCE_LEVELS[stage];
  return statsFor(ref.swordArt, ref.footwork, ref.bodyGuard, stage, ref.weapon ?? 0);
}

/** 기준 성장의 주인공에 맞춰 상대의 능력치를 만든다. w는 그 기준에 대한 세기다 */
function foeFrom(ref: Fighter, w: number, kind: B.FoeKindDef): Fighter {
  const hp = ref.atk * ref.spd * B.FOE_TIME_TO_KILL * w * kind.hp;
  const dps = (ref.hp / B.FOE_TIME_TO_DIE) * w * kind.atk * kind.spd;
  return { hp, atk: dps / kind.spd, spd: kind.spd };
}

export function foeStats(foe: number): Fighter {
  const kind = B.FOE_KINDS[foeKind(foe)];
  if (immortalFoe(foe)) {
    const w = B.FOE_STEP_WEIGHTS[(foe - B.IMMORTAL_FOE) % B.FOES_PER_STAGE];
    return foeFrom(referenceStats(foeStage(foe)), w, kind);
  }
  // 천하오절은 마지막 소단계의 기준 성장보다 한 명마다 일정한 비율로 강하다
  if (foe >= B.LADDER_FOE_COUNT) {
    return foeFrom(referenceStats(B.STAGE_COUNT - 1), B.FINAL_FOE_GROWTH ** (foe - B.LADDER_FOE_COUNT + 1), kind);
  }
  const ref = referenceStats(foeStage(foe));
  const w = B.FOE_STEP_WEIGHTS[(foe + 1) % B.FOES_PER_STAGE];
  return foeFrom(ref, w, kind);
}

/** 선방의 상대인가 */
export function immortalFoe(foe: number): boolean {
  return foe >= B.IMMORTAL_FOE;
}

/** 천하오절 가운데 하나인가 */
export function isFinalFoe(foe: number): boolean {
  return foe >= B.LADDER_FOE_COUNT && foe < B.FOE_COUNT;
}

export const STORY_FOES = [
  ...B.FINAL_FOE_TITLES.map((_, i) => B.LADDER_FOE_COUNT + i),
  B.IMMORTAL_FOE + B.IMMORTAL_RANK_BOTTOM - 1,
];

// 강호 첫 경지에는 한 명이 적다. 선방의 마지막 경지는 태고 야차가 지킨다.
const foesPerRealm = B.FOES_PER_STAGE * B.SUBSTAGE_NAMES.length;
export const MASTER_FOES = [
  ...B.REALM_NAMES.map((_, i) => (i + 1) * foesPerRealm - 2),
  ...B.IMMORTAL_REALM_NAMES.slice(0, -1).map((_, i) => B.IMMORTAL_FOE + (i + 1) * foesPerRealm - 1),
];
export const ALBUM_FOES = [...MASTER_FOES, ...STORY_FOES].sort((a, b) => a - b);

/** 지금 도전할 수 있는 상대의 수. 천하오절은 생사경 대성에 올라야 나타난다 */
export function foeLimit(s: GameState): number {
  if (s.ascended) return B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT;
  return s.stage >= B.STAGE_FINAL_FIVE ? B.FOE_COUNT : B.LADDER_FOE_COUNT;
}

/**
 * 무림대회의 판마다 나오는 상대. 강호 서열의 상대가 차례로 나오고,
 * 그들이 다 나온 뒤로는 마지막 상대보다 판마다 일정한 비율로 강해진다.
 */
export function tourFoeStats(round: number): Fighter {
  if (round < B.FOE_COUNT) return foeStats(round);
  // 은거 고수는 천하제일보다 강한 데서 시작한다
  const top = B.FINAL_FOE_GROWTH ** B.FINAL_FOE_TITLES.length;
  const ref = referenceStats(B.STAGE_COUNT - 1);
  return foeFrom(ref, top * B.TOUR_GROWTH ** (round - B.FOE_COUNT + 1), B.FOE_KINDS[foeKind(round)]);
}

/** 무림대회의 그 판에 나오는 상대의 이름. 서열의 상대가 다 나온 뒤로는 강호에 이름을 숨긴 고수가 나온다 */
export function tourFoeName(round: number): string {
  if (round < B.FOE_COUNT) return `서열 ${foeRank(round)}위 ${foeTitle(round)}`;
  return `은거 고수 ${round - B.FOE_COUNT + 1}`;
}

/** 지금 겨루는 상대의 능력치 */
export function duelFoeStats(d: DuelState): Fighter {
  return d.tour ? tourFoeStats(d.foe) : foeStats(d.foe);
}

export function foeRank(foe: number): number {
  if (immortalFoe(foe)) return B.IMMORTAL_RANK_BOTTOM - (foe - B.IMMORTAL_FOE);
  return B.RANK_BOTTOM - foe;
}

/** 상대를 부르는 말. '서열 41위 창수', '선방 108위 요호', '선방 96위 백 년 요호' */
export function foeName(foe: number): string {
  return `${immortalFoe(foe) ? '선방' : '서열'} ${foeRank(foe)}위 ${foeTitle(foe)}`;
}

/** 좁은 자리에 적는 짧은 이름. 어느 서열인지는 앞뒤로 알 수 있는 데서 쓴다. '41위 창수' */
export function foeShortName(foe: number): string {
  return `${foeRank(foe)}위 ${foeTitle(foe)}`;
}

export function foeTitle(foe: number): string {
  if (immortalFoe(foe)) {
    const realm = Math.floor((foeStage(foe) - B.IMMORTAL_STAGE) / B.SUBSTAGE_NAMES.length);
    const age = B.IMMORTAL_FOE_AGES[Math.min(realm, B.IMMORTAL_FOE_AGES.length - 1)];
    return `${age} ${B.IMMORTAL_FOE_TITLES[foeKind(foe)]}`.trim();
  }
  if (isFinalFoe(foe)) return B.FINAL_FOE_TITLES[foe - B.LADDER_FOE_COUNT];
  return B.FOE_TITLES[foeKind(foe)][foeTier(foe)];
}

/**
 * 상대의 그림과 칭호의 단계(0, 1, 2). 상대가 속한 경지로 정한다.
 * 강호는 삼류부터 일류, 절정부터 화경, 현경과 생사경으로 나뉘고, 선계는 세 경지씩이다.
 * 능력치와는 상관이 없다.
 */
export function foeTier(foe: number): number {
  const n = B.SUBSTAGE_NAMES.length;
  const far = immortalFoe(foe);
  const realm = Math.floor((far ? foeStage(foe) - B.IMMORTAL_STAGE : foeStage(foe)) / n);
  const [second, third] = far ? B.IMMORTAL_FOE_TIER_REALMS : B.FOE_TIER_REALMS;
  return realm >= third ? 2 : realm >= second ? 1 : 0;
}

/** 상대를 처음 꺾었을 때 받는 명성 */
export function fameReward(foe: number): number {
  // 선방의 명성은 백팔 위부터 다시 센다
  return Math.round(B.FAME_BASE * B.FAME_GROWTH ** (immortalFoe(foe) ? foe - B.IMMORTAL_FOE : foe));
}

/** 상대를 0명부터 차례로 꺾었을 때 쌓이는 명성. 틱마다 묻는 값이라 한 번 셈해 둔다 */
const FAME_SUMS: number[] = [0];

/** 상대 count명을 차례로 처음 꺾었을 때 쌓이는 명성 */
export function fameUpTo(count: number): number {
  while (FAME_SUMS.length <= count) FAME_SUMS.push(FAME_SUMS[FAME_SUMS.length - 1] + fameReward(FAME_SUMS.length - 1));
  return FAME_SUMS[Math.max(0, count)];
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
  return rehearse(s, foe, false).outcome;
}

/** 서열표와 같은 판정으로 다음 한 판의 시간까지 본다. 시작 뒤의 수동 조작은 가정하지 않는다. */
export function forecastBout(s: GameState, foe: number) {
  return rehearse(s, foe, false);
}

/**
 * 그 상대와의 비무 한 판을 미리 돌려 본다. 결과와 걸리는 시간, 절초를 썼는지를 돌려준다.
 * 이미 꺾은 상대와 다시 겨루는 판(repeat)에서는 절초를 쓰지 않는다.
 */
function rehearse(s: GameState, foe: number, repeat: boolean): { outcome: DuelOutcome; seconds: number; ult: boolean } {
  const h = heroStats(s);
  const f = foeStats(foe);
  let heroHp = h.hp;
  let foeHp = f.hp;
  let elapsed = 0;
  // 자동 발동이 켜져 있고 절초가 준비돼 있으면 첫머리에 한 번 쓴다
  const ult = !repeat && autoUltWouldFire(s, h, f);
  if (ult) foeHp -= ultDamage(h);
  for (;;) {
    elapsed += B.TICK;
    foeHp -= h.atk * h.spd * B.TICK;
    heroHp -= f.atk * f.spd * B.TICK;
    if (foeHp <= 0) return { outcome: 'win', seconds: elapsed, ult };
    if (heroHp <= 0) return { outcome: 'defeated', seconds: elapsed, ult };
    if (elapsed >= B.DUEL_TIME_LIMIT) return { outcome: 'timeout', seconds: elapsed, ult };
  }
}

export function canBeat(s: GameState, foe: number): boolean {
  return forecast(s, foe) === 'win';
}

/**
 * 다음 상대부터 이어서 지금 힘으로 이길 수 있는 상대의 수. 비무 책갈피의 서열표 머리에 적는다.
 * 처음으로 지는 상대에서 멈춘다. 그 뒤에 이길 상대가 있어도 그 앞에서 막히기 때문이다
 */
export function winStreak(s: GameState): number {
  const limit = foeLimit(s);
  let wins = 0;
  for (let foe = s.rank; foe < limit && canBeat(s, foe); foe++) wins++;
  return wins;
}

/**
 * 서열표에 늘어설 상대들. 다음 상대의 뒤로 count명까지다.
 * 강호에서는 아직 나타나지 않은 천하오절도 늘어선다(나타나는 경지를 적는다). 지금 상대를 다 꺾었으면 그들부터 늘어선다.
 * 선계에서는 선방의 끝에서 멈춘다
 */
export function ladderAhead(s: GameState, count: number): number[] {
  const end = s.ascended ? foeLimit(s) : B.FOE_COUNT;
  const from = allFoesBeaten(s) ? s.rank : s.rank + 1;
  const foes: number[] = [];
  for (let foe = from; foe < end && foes.length < count; foe++) foes.push(foe);
  return foes;
}

/**
 * 서열의 꼭대기를 다 꺾었으면 1위부터 아래로 count명을 돌려준다. 아직이면 빈 목록이다.
 * 하계에서는 천하오절까지 꺾어 천하제일이 된 때, 선계에서는 선방 1위를 꺾은 때다.
 * 비무 책갈피에서 서열표가 사라진 자리에 세운다
 */
export function peakFoes(s: GameState, count: number): number[] {
  const top = s.ascended ? foeLimit(s) : B.FOE_COUNT;
  if (s.rank < top) return [];
  const bottom = s.ascended ? B.IMMORTAL_FOE : 0;
  const foes: number[] = [];
  for (let foe = top - 1; foe >= bottom && foes.length < count; foe--) foes.push(foe);
  return foes;
}

/** 마지막으로 꺾은 상대. 되풀이해 겨룰 상대다. 아직 아무도 꺾지 못했으면 -1. 선계에서는 선방의 상대만 센다 */
export function lastBeaten(s: GameState): number {
  return s.rank > (s.ascended ? B.IMMORTAL_FOE : 0) ? s.rank - 1 : -1;
}

/**
 * 자동 비무가 되풀이해 겨룰 상대. 꺾은 상대 가운데 절초 없이 이길 수 있는 가장 강한 상대다. 없으면 -1.
 * 되풀이에는 절초를 쓰지 않는다(새 상대를 위해 아낀다). 전에는 마지막으로 꺾은 상대를 그대로 되풀이해서,
 * 절초 덕에 겨우 꺾은 상대에게 매번 지고 명성을 하나도 모으지 못했다(실제 진행 저장 다섯 가운데 넷이 그랬다)
 */
export function repeatFoe(s: GameState): number {
  const bottom = s.ascended ? B.IMMORTAL_FOE : 0;
  for (let foe = lastBeaten(s); foe >= bottom; foe--) {
    if (rehearse(s, foe, true).outcome === 'win') return foe;
  }
  return -1;
}

/** 지금 도전할 수 있는 상대를 모두 꺾었는가 */
export function allFoesBeaten(s: GameState): boolean {
  return s.rank >= foeLimit(s);
}

export function duelUnlocked(s: GameState): boolean {
  return s.skills.swordArt > 0;
}

export function autoDuelUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_AUTO_DUEL;
}

function startDuel(s: GameState, foe: number, repeat: boolean): GameEvent[] {
  s.duel = { foe, heroHp: heroStats(s).hp, foeHp: foeStats(foe).hp, elapsed: 0, repeat };
  if (!repeat && ALBUM_FOES.includes(foe) && !s.duelMemories[foe]) {
    s.duelMemories[foe] = 'met';
    if (STORY_FOES.includes(foe)) return [{ type: 'duelStart', foe, repeat, firstMeeting: true }];
  }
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

// ---------------------------------------------------------------- 절초

export function ultUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_ULTIMATE;
}

export function ultReady(s: GameState): boolean {
  return ultUnlocked(s) && s.ultCooldown <= 0;
}

/** 절초 한 번의 피해 */
function ultDamage(h: Fighter): number {
  return h.atk * h.spd * B.ULT_SECONDS;
}

/** 자동 발동이 이 상대에게 절초를 쓰는가. 금방 쓰러질 상대에게는 아낀다 */
function autoUltWouldFire(s: GameState, h: Fighter, f: Fighter): boolean {
  return s.autoUlt && ultReady(s) && f.hp > h.atk * h.spd * B.ULT_SPARE_SECONDS;
}

/** 절초를 쓴다. 비무 중이고 준비돼 있어야 한다 */
export function useUltimate(s: GameState): GameEvent[] {
  if (!s.duel || !ultReady(s)) return [];
  return [fireUltimate(s, false)];
}

function fireUltimate(s: GameState, auto: boolean): GameEvent {
  const damage = ultDamage(heroStats(s));
  s.duel!.foeHp -= damage;
  s.ultCooldown = B.ULT_COOLDOWN;
  return { type: 'ultimate', damage, auto };
}

export function setAutoUlt(s: GameState, on: boolean): void {
  if (ultUnlocked(s)) s.autoUlt = on;
}

// ---------------------------------------------------------------- 무림대회

export function tourUnlocked(s: GameState): boolean {
  // 장문인이 하계를 떠나면 무림대회에 나설 수 없다
  return !s.ascended && s.peak >= B.STAGE_TOURNAMENT;
}

/** 무림대회가 열리고 있는가 */
export function tourActive(s: GameState): boolean {
  return s.duel !== null && s.duel.tour === true;
}

/**
 * 무림대회의 재사용 시간이 다 됐는가. 남은 시간이 조금이라도 있으면 아직이다.
 * 실시간의 자동 출전과 깊은 폐관이 이 하나로 가린다(canEnterTour, idleTours).
 * 전에는 폐관만 1e-9초의 틈을 두었다. 1초를 틱 열 번으로 줄이면 끝자리 오차(1.4e-16초쯤)가 남는데,
 * 실시간은 아직이라 보고 검신전을 먼저 시작했고 폐관은 다 됐다고 보고 검신전 도중에 대회의 기록과 상금을 붙였다
 */
function tourReady(cooldown: number): boolean {
  return cooldown <= 0;
}

/** 재사용 시간에서 seconds가 흐른 뒤에 남는 시간. 실시간의 틱과 깊은 폐관이 같은 셈을 쓴다 */
function tourWait(cooldown: number, seconds: number): number {
  return Math.max(0, cooldown - seconds);
}

export function canEnterTour(s: GameState): boolean {
  return tourUnlocked(s) && duelUnlocked(s) && !tourActive(s) && tourReady(s.tourCooldown);
}

/** 최고 기록이 내공 생산에 주는 배수 */
export function tourMult(s: GameState): number {
  return B.TOUR_RECORD_MULT ** s.tourBest;
}

/**
 * 무림대회에 나선다. 서열 100위부터 차례로 쉬지 않고 겨루고, 서열의 상대가 다 나온 뒤로도 더 강한 상대가 이어진다.
 * 체력은 판이 바뀌어도 회복되지 않는다. 쓰러지거나 한 판을 제한 시간 안에 끝내지 못하면 대회가 끝난다.
 */
export function enterTour(s: GameState): GameEvent[] {
  if (!canEnterTour(s)) return [];
  s.tourWins = 0;
  s.rest = 0;
  s.duel = { foe: 0, heroHp: heroStats(s).hp, foeHp: tourFoeStats(0).hp, elapsed: 0, repeat: false, tour: true };
  return [{ type: 'tourStart' }];
}

/**
 * 지금 나서면 몇 연승을 하는가. 대회를 미리 돌려 본다. 실제 대회와 같은 계산이다.
 * 절초는 준비돼 있다고 보고, 자동 발동이 켜져 있으면 실제와 같은 때에 쓴다.
 */
export function tourForecast(s: GameState): number {
  const h = heroStats(s);
  const dps = h.atk * h.spd;
  let heroHp = h.hp;
  let ultWait = s.autoUlt && ultUnlocked(s) ? 0 : Infinity;
  for (let round = 0; round < 100_000; round++) {
    const f = tourFoeStats(round);
    let foeHp = f.hp;
    let elapsed = 0;
    if (ultWait <= 0 && f.hp > dps * B.ULT_SPARE_SECONDS) {
      foeHp -= ultDamage(h);
      ultWait = B.ULT_COOLDOWN;
    }
    for (;;) {
      elapsed += B.TICK;
      ultWait -= B.TICK;
      foeHp -= dps * B.TICK;
      heroHp -= f.atk * f.spd * B.TICK;
      if (foeHp <= 0) break;
      if (heroHp <= 0 || elapsed >= B.DUEL_TIME_LIMIT) return round;
    }
  }
  return 100_000;
}

/** 한 판을 이겼다. 다음 상대가 바로 나온다 */
function nextTourRound(s: GameState): GameEvent[] {
  const d = s.duel!;
  s.tourWins++;
  d.foe = s.tourWins;
  d.foeHp = tourFoeStats(d.foe).hp;
  d.elapsed = 0;
  return [];
}

/** 대회가 끝났다. 이긴 판만큼 상금을 받고 기록을 남긴다 */
function endTour(s: GameState): GameEvent {
  const wins = s.tourWins;
  const prize = wins * B.TOUR_PRIZE_SECONDS * silverRate(s);
  const improved = wins > s.tourBest;
  if (improved) s.tourBest = wins;
  s.silver += prize;
  s.duel = null;
  s.rest = Math.max(s.rest, B.DUEL_REST);
  s.tourCooldown = B.TOUR_COOLDOWN;
  return { type: 'tourEnd', wins, best: s.tourBest, improved, prize };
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
  s.rest = Math.max(s.rest, B.DUEL_REST);
  const result: GameEvent = { type: 'duelEnd', foe: d.foe, won, repeat: d.repeat, fame, reason };
  if (won && !d.repeat && ALBUM_FOES.includes(d.foe)) {
    if (STORY_FOES.includes(d.foe) && s.duelMemories[d.foe] !== 'won') result.firstVictory = true;
    s.duelMemories[d.foe] = 'won';
    s.duelBests[d.foe] = Math.min(s.duelBests[d.foe] ?? Infinity, d.elapsed);
  }
  return result;
}

// ---------------------------------------------------------------- 천하제일

/** 서열 1위를 꺾어 천하제일이 된 적이 있는가. 등선의 문이 열린다 */
export function summitReached(s: GameState): boolean {
  return s.summitAt > 0;
}

/** 방금 서열 1위를 처음 꺾었으면 그때를 적는다 */
function summitStep(s: GameState): GameEvent[] {
  if (summitReached(s) || s.rank < B.FOE_COUNT) return [];
  s.summitAt = s.time;
  note(s, 'summit');
  return [{ type: 'summit', time: s.time }];
}

// ---------------------------------------------------------------- 문파

export function sectUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_SECT;
}

/** 그 계층의 제자를 들일 수 있는가. 아래 계층이 충분히 모여야 열린다 */
export function tierUnlocked(s: GameState, tier: number): boolean {
  if (!sectUnlocked(s)) return false;
  return tier === 0 || s.disciples[tier - 1] >= B.DISCIPLE_TIERS[tier].unlockAt;
}

/** 지금 인원에서 한 명을 더 들이는 비용 */
export function discipleCost(tier: number, count: number): number {
  return Math.ceil(B.DISCIPLE_TIERS[tier].baseCost * B.DISCIPLE_COST_GROWTH ** count);
}

/** 지금 가진 은자로 들일 수 있는 인원(최대 limit)과 그 비용 */
export function affordableDisciples(s: GameState, tier: number, limit = Infinity): { count: number; cost: number } {
  if (!tierUnlocked(s, tier)) return { count: 0, cost: 0 };
  let have = s.disciples[tier];
  let count = 0;
  let cost = 0;
  while (count < limit) {
    const c = discipleCost(tier, have);
    if (cost + c > s.silver) break;
    cost += c;
    have++;
    count++;
  }
  return { count, cost };
}

export function recruit(s: GameState, tier: number, limit = 1): GameEvent[] {
  const { count, cost } = affordableDisciples(s, tier, limit);
  if (count === 0) return [];
  const events: GameEvent[] = [{ type: 'recruit', tier, count }];
  const before = s.disciples[tier];
  s.silver -= cost;
  s.disciples[tier] = before + count;
  const next = tier + 1;
  const need = next < B.DISCIPLE_TIERS.length ? B.DISCIPLE_TIERS[next].unlockAt : Infinity;
  if (before < need && s.disciples[tier] >= need) {
    events.push({ type: 'tierUnlock', tier: next });
  }
  return events;
}

/** 초당 은자 수입. 제자가 버는 몫에는 연무장의 배수가 붙고, 표국이 버는 몫이 더해진다 */
export function silverRate(s: GameState): number {
  let rate = 0;
  for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) rate += s.disciples[t] * B.DISCIPLE_TIERS[t].income;
  return (rate * trainingMult(s) + escortIncome(s)) * relicMult(s, 'silver') * tributeSilverMult(s);
}

/** 문파가 내공 생산에 주는 배수 */
export function sectMult(s: GameState): number {
  let mult = 1;
  for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) mult += s.disciples[t] * B.DISCIPLE_TIERS[t].bonus;
  return mult;
}

export function totalDisciples(s: GameState): number {
  return s.disciples.reduce((a, b) => a + b, 0);
}

export function setAutoUpgrade(s: GameState, on: boolean): void {
  if (sectUnlocked(s)) s.autoUpgrade = on;
}

/** 대리 강화. 가장 싼 무공이 충분히 싸면 올린다. 명성에 막혀 다음 상대를 못 이길 때는 전투 무공을 더 넉넉히 올린다 */
function autoUpgradeStep(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const req = breakRequirement(s.stage);
  const blocked =
    req !== null && s.fame < req.fame && duelUnlocked(s) && !allFoesBeaten(s) && !canBeat(s, s.rank);
  for (let bought = 0; bought < B.AUTO_UPGRADE_MAX_LEVELS; bought++) {
    let best: SkillId | null = null;
    let bestCost = Infinity;
    for (const id of B.SKILL_ORDER) {
      const level = s.skills[id];
      if (level <= 0) continue;
      const cost = skillCost(id, level);
      const limit = s.qi * (blocked && id !== 'mentalArt' ? B.AUTO_UPGRADE_COMBAT_RATIO : B.AUTO_UPGRADE_QI_RATIO);
      if (cost <= limit && cost < bestCost) {
        bestCost = cost;
        best = id;
      }
    }
    // 영수도 공법과 함께 싼 것부터 기른다
    const beastLimit = s.qi * (blocked ? B.AUTO_UPGRADE_COMBAT_RATIO : B.AUTO_UPGRADE_QI_RATIO);
    const beast = s.beast > 0 && beastCost(s.beast) <= beastLimit && beastCost(s.beast) < bestCost;
    if (beast) bestCost = beastCost(s.beast);
    if (best === null && !beast) break;
    if (beast) events.push(...buyBeast(s, 1));
    else if (best !== null) events.push(...buySkill(s, best, 1));
  }
  return events;
}

// ---------------------------------------------------------------- 전각

export function hallUnlocked(s: GameState, id: HallId): boolean {
  return s.peak >= B.HALLS[id].stage;
}

/** 지금 레벨에서 한 번 더 증축하는 비용 */
export function hallCost(id: HallId, level: number): number {
  const def = B.HALLS[id];
  return Math.ceil(def.baseCost * def.costGrowth ** level);
}

export function canUpgradeHall(s: GameState, id: HallId): boolean {
  // 폐관실은 선계의 몸에 덤을 주지 못한다(seclusionBonus). 듣지 않는 것에 은자를 쓰지 않게 등선한 뒤에는 올리지 못한다
  if (s.ascended && id === 'seclusionRoom') return false;
  return hallUnlocked(s, id) && s.silver >= hallCost(id, s.halls[id]);
}

export function upgradeHall(s: GameState, id: HallId): GameEvent[] {
  if (!canUpgradeHall(s, id)) return [];
  s.silver -= hallCost(id, s.halls[id]);
  s.halls[id]++;
  return [{ type: 'hall', hall: id, level: s.halls[id] }];
}

/** 연무장이 제자의 은자 수입에 주는 배수 */
export function trainingMult(s: GameState): number {
  return 1 + B.TRAINING_BONUS_PER_LEVEL * s.halls.trainingGround;
}

/** 표국이 벌어 오는 초당 은자 */
export function escortIncome(s: GameState): number {
  return B.ESCORT_INCOME_PER_LEVEL * s.halls.escortAgency;
}

// ---------------------------------------------------------------- 약방

export function elixirUnlocked(s: GameState): boolean {
  // 하계의 영약은 선계의 몸에 듣지 않는다
  return !s.ascended && s.peak >= B.STAGE_HALLS;
}

export function elixirActive(s: GameState): boolean {
  return s.elixir > 0;
}

/** 영약의 효과가 이어지는 시간. 유물이 늘려 준다 */
export function elixirDuration(s: GameState): number {
  return B.ELIXIR_DURATION * relicMult(s, 'elixirTime');
}

export function elixirMult(s: GameState): number {
  return elixirActive(s) ? B.ELIXIR_MULT : 1;
}

/** 영약을 먹을 수 있는가. 효과가 남아 있는 동안에는 더 먹지 않는다 */
export function canTakeElixir(s: GameState): boolean {
  return elixirUnlocked(s) && !elixirActive(s) && s.silver >= B.ELIXIR_COST;
}

export function takeElixir(s: GameState): GameEvent[] {
  if (!canTakeElixir(s)) return [];
  s.silver -= B.ELIXIR_COST;
  s.elixir = elixirDuration(s);
  return [{ type: 'elixir' }];
}

// ---------------------------------------------------------------- 경맥

export function meridianUnlocked(s: GameState): boolean {
  return !s.ascended && s.peak >= B.STAGE_MERIDIAN;
}

/** 생사현관이 보이는가. 생사경에 한 번 올라야 한다 */
export function deathGateUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_DEATH_GATE;
}

/** 뚫을 수 있는 자리의 수. 기경팔맥에 생사현관이 더해진다 */
export function meridianLimit(s: GameState): number {
  return B.MERIDIANS.length + (deathGateUnlocked(s) ? 1 : 0);
}

/** 그 자리의 이름. 아홉째가 생사현관이다 */
export function meridianName(index: number): string {
  return index < B.MERIDIANS.length ? B.MERIDIANS[index] : B.DEATH_GATE_NAME;
}

/** 다음 경맥을 뚫는 데 드는 내공. 모두 뚫었으면 null */
export function meridianCost(s: GameState): number | null {
  if (s.meridians >= meridianLimit(s)) return null;
  return B.MERIDIAN_COST_BASE * B.MERIDIAN_COST_GROWTH ** s.meridians;
}

export function canOpenMeridian(s: GameState): boolean {
  const cost = meridianCost(s);
  return meridianUnlocked(s) && cost !== null && s.qi >= cost;
}

export function openMeridian(s: GameState): GameEvent[] {
  const cost = meridianCost(s);
  if (cost === null || !canOpenMeridian(s)) return [];
  s.qi -= cost;
  s.meridians++;
  return [{ type: 'meridian', index: s.meridians - 1 }];
}

/** 경맥이 내공 생산에 주는 배수 */
export function meridianMult(s: GameState): number {
  const eight = Math.min(s.meridians, B.MERIDIANS.length);
  return B.MERIDIAN_MULT ** eight * (s.meridians > B.MERIDIANS.length ? B.DEATH_GATE_MULT : 1);
}

// ---------------------------------------------------------------- 병기

export function weaponUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_WEAPON;
}

/** 다음 등급의 병기. 더 없으면 null */
export function nextWeapon(s: GameState): B.WeaponDef | null {
  return s.weapon + 1 < B.WEAPONS.length ? B.WEAPONS[s.weapon + 1] : null;
}

export function canForge(s: GameState): boolean {
  // 하계의 병기는 선계에서 쓰지 못한다(heroStats). 듣지 않는 것에 은자를 쓰지 않게 등선한 뒤에는 벼리지 못한다
  if (s.ascended) return false;
  const next = nextWeapon(s);
  return weaponUnlocked(s) && next !== null && s.silver >= next.cost;
}

export function forgeWeapon(s: GameState): GameEvent[] {
  const next = nextWeapon(s);
  if (!next || !canForge(s)) return [];
  s.silver -= next.cost;
  s.weapon++;
  return [{ type: 'forge', weapon: s.weapon }];
}

// ---------------------------------------------------------------- 기연

export function fortuneUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_FORTUNE;
}

/** 0 이상 1 미만의 난수. 씨앗이 상태 안에 있어서 결과가 재현된다 */
function nextRandom(s: GameState): number {
  s.seed = (s.seed + 0x6d2b79f5) >>> 0;
  let t = s.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function scheduleFortune(s: GameState): void {
  s.fortuneActive = false;
  s.fortuneRare = false;
  s.fortuneTimer = B.FORTUNE_INTERVAL_MIN + nextRandom(s) * (B.FORTUNE_INTERVAL_MAX - B.FORTUNE_INTERVAL_MIN);
}

/** 기연을 잡았을 때 받는 내공. 희귀 기연(奇)이면 두 배를 받는다 */
export function fortuneReward(s: GameState): number {
  return baseQiRate(s) * B.FORTUNE_REWARD_SECONDS * (s.fortuneRare ? B.FORTUNE_RARE_REWARD_MULT : 1);
}

/** 나타나 있는 기연을 잡는다 */
export function takeFortune(s: GameState): GameEvent[] {
  if (!fortuneUnlocked(s) || !s.fortuneActive) return [];
  const rare = s.fortuneRare;
  const qi = fortuneReward(s);
  gainQi(s, qi);
  if (rare) s.fortuneBoost = B.FORTUNE_BOOST_DURATION;
  s.fortunesTaken += 1;
  scheduleFortune(s);
  return [rare ? { type: 'fortune', phase: 'taken', qi, rare: true } : { type: 'fortune', phase: 'taken', qi }];
}

function fortuneStep(s: GameState, dt: number): GameEvent[] {
  s.fortuneTimer -= dt;
  if (s.fortuneTimer > 0) return [];
  if (s.fortuneActive) {
    scheduleFortune(s);
    return [{ type: 'fortune', phase: 'gone' }];
  }
  s.fortuneActive = true;
  s.fortuneTimer = B.FORTUNE_STAY;
  s.fortuneSpot = nextRandom(s);
  // 첫 기연은 일반 인연으로 익히게 두고, 그 뒤부터 15% 확률로 희귀 기연(奇)이 뜬다
  s.fortuneRare = s.fortunesTaken > 0 && nextRandom(s) < B.FORTUNE_RARE_CHANCE;
  return [s.fortuneRare ? { type: 'fortune', phase: 'appear', rare: true } : { type: 'fortune', phase: 'appear' }];
}

/** 달성한 업적 하나의 보상을 수령한다 */
export function claimAchievement(s: GameState, id: string): boolean {
  if (!s.achievements.includes(id) || s.claimedAchievements.includes(id) || !achievementById(id)) return false;
  s.claimedAchievements.push(id);
  return true;
}

/** 달성했지만 아직 받지 않은 업적 보상을 모두 수령하고 수령한 건수를 돌려준다 */
export function claimAllAchievements(s: GameState): number {
  const claimed = new Set(s.claimedAchievements);
  let count = 0;
  for (const id of s.achievements) {
    if (!claimed.has(id) && achievementById(id)) {
      s.claimedAchievements.push(id);
      claimed.add(id);
      count++;
    }
  }
  return count;
}

/** 도달한 강호 화첩 수집 이정표 보상을 수령하고 새로 오른 단계 수를 돌려준다 */
export function claimCodex(s: GameState): number {
  const reach = codexReachableTier(s);
  if (reach <= s.codexClaimed) return 0;
  const gained = reach - s.codexClaimed;
  s.codexClaimed = reach;
  return gained;
}

/** 달성한 업적의 강호 칭호를 주인공 초상 띠에 장착하거나(빈 글이면) 해제한다 */
export function equipTitle(s: GameState, id: string): boolean {
  if (id === '') {
    s.title = '';
    return true;
  }
  if (!s.achievements.includes(id) || !achievementById(id)) return false;
  s.title = id;
  return true;
}

// ---------------------------------------------------------------- 환골탈태

export function rebirthUnlocked(s: GameState): boolean {
  // 선계의 몸은 새로 짓지 않는다
  return !s.ascended && s.peak >= B.STAGE_REBIRTH;
}

/** 지금까지의 모든 생에 쌓은 내공으로 셈한 근골. 유물이 있으면 그만큼 더 얻는다 */
function boneFor(s: GameState, totalQi: number): number {
  return Math.floor(Math.sqrt(totalQi / B.BONE_QI_UNIT) * relicMult(s, 'bone'));
}

/** 지금 환골탈태하면 얻는 근골 */
export function rebirthGain(s: GameState): number {
  return Math.max(0, boneFor(s, s.pastQi + s.lifeQi) - s.bone);
}

/** 근골이 내공 생산에 주는 배수 */
export function boneMult(s: GameState): number {
  return 1 + B.BONE_BONUS * s.bone;
}

/** 지금 환골탈태한 뒤의 근골 배수 */
export function boneMultAfter(s: GameState): number {
  return 1 + B.BONE_BONUS * (s.bone + rebirthGain(s));
}

/** 환골탈태는 초절정 이상에서, 얻을 근골이 있을 때 할 수 있다 */
export function canRebirth(s: GameState): boolean {
  return rebirthUnlocked(s) && s.stage >= B.STAGE_REBIRTH && rebirthGain(s) >= 1;
}

/**
 * 환골탈태. 몸을 새로 짓는다.
 * 내공, 무공 레벨, 경지, 경맥, 강호 서열과 명성이 처음으로 돌아가고 근골을 얻는다.
 * 문파, 은자, 병기, 해독한 비급, 열린 기능은 그대로 남는다.
 */
export function rebirth(s: GameState): GameEvent[] {
  if (!canRebirth(s)) return [];
  // 무림대회 중이면 그때까지 이긴 판으로 대회를 마친다. 전에는 대회가 소리 없이 사라져 연승도 상금도 남지 않았다
  const ended = tourActive(s) ? [endTour(s)] : [];
  const gained = rebirthGain(s);
  s.bone += gained;
  s.rebirths++;
  pushRun(s, { kind: 'rebirth', num: s.rebirths, seconds: s.lifeTime, gained, stage: s.stage, keptDisciples: totalDisciples(s) });
  note(s, 'rebirth');
  s.pastQi += s.lifeQi;
  s.lifeQi = 0;
  s.lifeTime = 0;
  s.qi = 0;
  s.fame = 0;
  s.stage = 0;
  // 열려 있던 무공은 1레벨부터 다시 올린다
  s.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
  s.rank = 0;
  s.duel = null;
  s.rest = 0;
  s.breath = 0;
  s.fortuneBoost = 0;
  s.meridians = 0;
  return [...ended, { type: 'rebirth', gained, bone: s.bone, count: s.rebirths }];
}

/** 지난 생을 마친 단계까지만 다시 오른다. 유효한 기록이 없는 옛 저장은 최고 경지로 추측하지 않는다. */
export function returnClimb(s: GameState) {
  const last = s.runs.at(-1);
  if (s.ascended || !s.rebirths || last?.kind !== 'rebirth' || last.num !== s.rebirths ||
      last.returnSeconds !== undefined || last.stage < B.STAGE_REBIRTH || last.stage > B.STAGE_LAST ||
      last.stage > s.peak || s.stage >= last.stage) return null;
  let to = s.stage;
  let available = s.qi;
  let cost = 0;
  // 명성은 조건이고 내공만 쓴다. 돌파를 한 번씩 누를 때와 같은 순서로 남은 내공에서 뺀다.
  if (!(s.autoBreak && automationUnlocked(s))) {
    while (to < last.stage) {
      const req = breakRequirement(to);
      if (!req || s.fame < req.fame || available < req.qi) break;
      available -= req.qi;
      cost += req.qi;
      to++;
    }
  }
  return { run: last.num, goal: last.stage, from: s.stage, to, cost };
}

/** 표시했던 목적지가 바뀌면 다시 고르게 한다. 각 단계의 비용, 복귀 시각과 사건은 단일 돌파가 맡는다. */
export function climbTogether(s: GameState, shown: NonNullable<ReturnType<typeof returnClimb>>): GameEvent[] {
  const plan = returnClimb(s);
  if (!plan || plan.to - plan.from < 2 || plan.run !== shown.run || plan.goal !== shown.goal ||
      plan.from !== shown.from || plan.to !== shown.to) return [];
  const events: GameEvent[] = [];
  for (let i = plan.from; i < plan.to; i++) events.push(...breakthrough(s));
  return events;
}

// ---------------------------------------------------------------- 등선

/** 등선하면 얻을 영근. 근골의 자릿수다 */
export function rootFor(bone: number): number {
  return bone < 1 ? 1 : Math.floor(Math.log10(bone)) + 1;
}

/** 문을 넘을 수 있는가. 천하제일이 된 뒤에 한 번만 넘는다 */
export function canAscend(s: GameState): boolean {
  return !s.ascended && summitReached(s);
}

/**
 * 등선. 하계의 몸을 버리고 선계로 오른다. 한 번뿐이다.
 * 내공, 무공 레벨, 경지, 경맥, 강호 서열과 명성, 근골이 사라지고 근골의 자릿수만큼 영근을 얻는다.
 * 문파와 그에 딸린 것은 하계에 그대로 남아 향화를 올려 보낸다.
 */
export function ascend(s: GameState): GameEvent[] {
  if (!canAscend(s)) return [];
  // 무림대회 중이면 그때까지 이긴 판으로 대회를 마친다. 환골탈태와 같다
  const ended = tourActive(s) ? [endTour(s)] : [];
  s.ascended = true;
  s.ascendedAt = s.time;
  s.root = rootFor(s.bone);
  s.rootGrown = 0;
  s.incense = 0;
  s.spiritVeins = 0;
  s.artifacts = 0;
  s.artifactRefines = 0;
  s.pills = 0;
  s.baking = false;
  s.bakeLeft = 0;
  s.autoBake = false;
  s.beast = 0;
  s.autoSect = false;
  s.autoSectTimer = 0;
  s.branches = 0;
  s.building = false;
  s.buildProgress = 0;
  s.guard = false;
  s.lightningTempers = 0;
  s.sbone = 0;
  s.kalpas = 0;
  s.autoKalpa = false;
  s.trueAt = 0;
  s.seals = 0;
  s.sealing = false;
  note(s, 'ascend');
  note(s, `realm-${B.IMMORTAL_STAGE / B.SUBSTAGE_NAMES.length}`);
  s.bone = 0;
  s.pastQi = 0;
  s.lifeQi = 0;
  s.lifeTime = 0;
  s.qi = 0;
  s.fame = 0;
  s.stage = B.IMMORTAL_STAGE;
  s.peak = Math.max(s.peak, s.stage);
  s.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
  // 선계 공법의 초식은 처음부터 다시 깨친다
  s.forms = { mentalArt: 0, swordArt: 0, footwork: 0, bodyGuard: 0 };
  s.rank = B.IMMORTAL_FOE;
  s.duel = null;
  s.rest = 0;
  s.breath = 0;
  s.fortuneBoost = 0;
  s.elixir = 0;
  s.meridians = 0;
  s.ultCooldown = 0;
  s.tourWins = 0;
  s.tourCooldown = 0;
  return [...ended, { type: 'ascend', root: s.root }];
}

/** 등선하면 하계에서 더는 채우지 못하는 수집 하나. have는 이룬 만큼, need는 다 이룬 것이다 */
export interface MortalLeftover {
  kind: 'weapon' | 'manuals' | 'tour';
  have: number;
  need: number;
}

/**
 * 하계에 못다 한 수집. 등선하면 대장간과 새 해독, 무림대회가 닫혀서 여기 적힌 것은 하계에서 더 채우지 못한다.
 * 등선의 문은 넘기 전에 이것을 보여 주고, 넘은 뒤의 화면은 선계의 문을 열면 거둔다고 적는다(mortalRecalled).
 * 등선할 때 저절로 마무리되는 것은 이룬 것으로 센다. 해독하던 비급 한 권은 끝까지 가고, 열려 있던 대회는 그때까지 이긴 판으로 끝난다
 */
export function mortalLeftovers(s: GameState): MortalLeftover[] {
  const all: MortalLeftover[] = [
    { kind: 'weapon', have: s.weapon + 1, need: B.WEAPONS.length },
    { kind: 'manuals', have: s.manuals + (s.studying ? 1 : 0), need: B.MANUALS.length },
    { kind: 'tour', have: Math.max(s.tourBest, tourActive(s) ? s.tourWins : 0), need: B.TOUR_FEAT_WINS },
  ];
  return all.filter((item) => item.have < item.need);
}

/** 영근이 영력 생산에 주는 배수 */
export function rootMult(s: GameState): number {
  if (sealed(s, 'root')) return 1;
  return 1 + B.ROOT_MULT_PER * s.root;
}

/** 향화로 영근을 한 번 기르는 값 */
export function rootCost(s: GameState): number {
  const early = Math.min(s.rootGrown, B.ROOT_COST_LATE_FROM);
  const late = Math.max(0, s.rootGrown - B.ROOT_COST_LATE_FROM);
  return Math.ceil(B.ROOT_COST_BASE * B.ROOT_COST_GROWTH ** early * B.ROOT_COST_GROWTH_LATE ** late);
}

export function canGrowRoot(s: GameState): boolean {
  return s.ascended && s.incense >= rootCost(s);
}

export function growRoot(s: GameState): GameEvent[] {
  if (!canGrowRoot(s)) return [];
  s.incense -= rootCost(s);
  s.rootGrown++;
  s.root++;
  return [{ type: 'root', root: s.root }];
}

/** 복속 문파와 분파를 포함한 제자 한 명의 초당 향화. */
export function incensePerDisciple(s: GameState): number {
  return s.ascended ? ((1 + s.rivals) / B.INCENSE_DIVISOR) * branchMult(s) : 0;
}

/** 하계 문파가 1초에 올려 보내는 향화. 제자가 많을수록, 복속시킨 문파가 많을수록 많다 */
export function incenseRate(s: GameState): number {
  return totalDisciples(s) * incensePerDisciple(s);
}

// ---------------------------------------------------------------- 오행 영맥

/** 오행 영맥을 정화할 수 있게 됐는가. 연기 숙련에 오르면 열린다 */
export function spiritVeinUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_SPIRIT_VEIN;
}

/** 다음에 정화할 영맥. 다섯 줄기를 모두 정화했으면 null */
export function nextSpiritVein(s: GameState): B.SpiritVeinDef | null {
  return s.spiritVeins < B.SPIRIT_VEINS.length ? B.SPIRIT_VEINS[s.spiritVeins] : null;
}

/** 정화한 오행 영맥이 영력 생산에 주는 배수 */
export function spiritVeinMult(s: GameState): number {
  return B.SPIRIT_VEIN_MULT ** s.spiritVeins;
}

export function canPurifySpiritVein(s: GameState): boolean {
  const next = nextSpiritVein(s);
  return spiritVeinUnlocked(s) && next !== null && s.qi >= next.cost;
}

/** 영력을 들여 다음 오행 영맥을 정화한다. 천겁을 넘겨도 남는다 */
export function purifySpiritVein(s: GameState): GameEvent[] {
  const next = nextSpiritVein(s);
  if (!next || !canPurifySpiritVein(s)) return [];
  s.qi -= next.cost;
  s.spiritVeins++;
  return [{ type: 'spiritVein', index: s.spiritVeins - 1 }];
}

// ---------------------------------------------------------------- 법보

/** 법보를 벼릴 수 있게 됐는가. 축기에 오르면 열린다 */
export function artifactUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_ARTIFACT;
}

/** 다음에 벼릴 법보. 다 벼렸으면 null */
export function nextArtifact(s: GameState): B.ArtifactDef | null {
  return s.artifacts < B.ARTIFACTS.length ? B.ARTIFACTS[s.artifacts] : null;
}

/** 가진 법보가 공격이나 영력 생산에 주는 배수 */
export function artifactMult(s: GameState, kind: ArtifactKind): number {
  if (sealed(s, 'artifact')) return 1;
  let mult = 1;
  for (let i = 0; i < s.artifacts && i < B.ARTIFACTS.length; i++) {
    if (B.ARTIFACTS[i].kind === kind) mult *= B.ARTIFACTS[i].mult;
  }
  return mult;
}

export function canForgeArtifact(s: GameState): boolean {
  const next = nextArtifact(s);
  return artifactUnlocked(s) && next !== null && s.incense >= next.cost;
}

/** 향화를 바쳐 다음 법보를 벼린다 */
export function forgeArtifact(s: GameState): GameEvent[] {
  const next = nextArtifact(s);
  if (!next || !canForgeArtifact(s)) return [];
  s.incense -= next.cost;
  s.artifacts++;
  return [{ type: 'artifact', artifact: s.artifacts - 1 }];
}

// ---------------------------------------------------------------- 법보 연마

/** 법보 연마를 할 수 있게 됐는가. 축기 숙련에 오르면 열린다 */
export function artifactRefineUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_ARTIFACT_REFINE;
}

/** 다음에 연마할 법보와 영력 값. 다섯 점을 모두 연마했으면 null */
export function nextArtifactRefine(s: GameState): { index: number; artifact: B.ArtifactDef; cost: number } | null {
  if (s.artifactRefines >= B.ARTIFACTS.length) return null;
  return {
    index: s.artifactRefines,
    artifact: B.ARTIFACTS[s.artifactRefines],
    cost: B.ARTIFACT_REFINE_COSTS[s.artifactRefines],
  };
}

/** 연마한 법보가 영력 생산에 주는 배수. 봉보 금제가 걸려 있으면 법보와 함께 효력이 멎는다 */
export function artifactRefineMult(s: GameState): number {
  if (sealed(s, 'artifact')) return 1;
  return B.ARTIFACT_REFINE_MULT ** s.artifactRefines;
}

export function canRefineArtifact(s: GameState): boolean {
  const next = nextArtifactRefine(s);
  return artifactRefineUnlocked(s) && next !== null && s.artifactRefines < s.artifacts && s.qi >= next.cost;
}

/** 영력을 들여 다음 벼린 법보를 연마한다. 천겁을 넘겨도 남는다 */
export function refineArtifact(s: GameState): GameEvent[] {
  const next = nextArtifactRefine(s);
  if (!next || !canRefineArtifact(s)) return [];
  s.qi -= next.cost;
  s.artifactRefines++;
  return [{ type: 'artifactRefine', artifact: next.index }];
}

// ---------------------------------------------------------------- 연단로

/** 연단로가 열렸는가. 금단에 오르면 열린다 */
export function furnaceUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_FURNACE;
}

/** 아직 단약으로 굽지 않은 영천수. 하계의 비동 심층에서 계속 길어 온다 */
export function springStock(s: GameState): number {
  return Math.max(0, s.springs - s.pills);
}

/** 단약이 영력 생산에 주는 배수 */
export function pillMult(s: GameState): number {
  if (sealed(s, 'pill')) return 1;
  return 1 + B.PILL_BONUS * s.pills;
}

/** 단약을 굽기 시작할 수 있는가. 한 번에 한 알을 굽고, 영천수 한 병이 든다 */
export function canBake(s: GameState): boolean {
  return furnaceUnlocked(s) && !s.baking && springStock(s) >= 1;
}

export function startBake(s: GameState): GameEvent[] {
  if (!canBake(s)) return [];
  s.baking = true;
  s.bakeLeft = B.PILL_SECONDS;
  return [{ type: 'bakeStart' }];
}

export function setAutoBake(s: GameState, on: boolean): void {
  s.autoBake = on;
}

/** 굽기를 dt초만큼 진행한다. 다 구워지면 단약 한 알을 얻는다 */
function bakeStep(s: GameState, dt: number): GameEvent[] {
  if (!s.baking) return [];
  s.bakeLeft -= dt;
  // 한 시간을 0.1초씩 깎으면 끝에 아주 작은 찌꺼기가 남는다
  if (s.bakeLeft > 1e-6) return [];
  s.baking = false;
  s.bakeLeft = 0;
  s.pills++;
  return [{ type: 'pill', count: s.pills }];
}

/** 자리를 비운 시간 동안의 굽기를 한꺼번에 진행한다. 이어 굽기가 켜져 있으면 영천수가 남은 만큼 잇따라 굽는다 */
function idleBaking(s: GameState, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  let left = seconds;
  for (let guard = 0; guard < 10_000 && left > 0; guard++) {
    if (!s.baking) {
      if (!(s.autoBake && canBake(s))) break;
      events.push(...startBake(s));
    }
    const used = Math.min(left, Math.max(s.bakeLeft, 1e-6));
    events.push(...bakeStep(s, used));
    left -= used;
  }
  return events;
}

// ---------------------------------------------------------------- 영수

/** 영수가 곁에 왔는가. 원영에 오르면 온다 */
export function beastUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_BEAST && s.beast > 0;
}

/** 영수를 지금 레벨에서 한 레벨 기르는 값(영력) */
export function beastCost(level: number): number {
  return Math.ceil(B.BEAST_BASE_COST * B.COST_GROWTH ** level);
}

/** 영수의 공격. 검법과 같은 식이고 법보를 곱하기 전의 값이다. 주인공의 공격에 더해진다 */
export function beastAtk(s: GameState): number {
  if (s.beast <= 0 || sealed(s, 'beast')) return 0;
  return B.ATK_PER_EFFECT * skillEffect(s.beast) * realmMult(s.stage);
}

/** 지금 가진 영력으로 기를 수 있는 레벨 수(최대 limit)와 그 값 */
export function affordableBeast(s: GameState, limit = Infinity): { count: number; cost: number } {
  let level = s.beast;
  if (level <= 0) return { count: 0, cost: 0 };
  let count = 0;
  let cost = 0;
  while (count < limit) {
    const c = beastCost(level);
    if (cost + c > s.qi) break;
    cost += c;
    level++;
    count++;
  }
  return { count, cost };
}

export function buyBeast(s: GameState, limit = 1): GameEvent[] {
  const { count, cost } = affordableBeast(s, limit);
  if (count === 0) return [];
  const before = s.beast;
  s.qi -= cost;
  s.beast = before + count;
  // 공법과 같은 레벨에서 공격이 두 배가 된다
  const milestone = B.MILESTONES.some((m) => before < m && s.beast >= m);
  return [{ type: 'beast', level: s.beast, milestone }];
}

// ---------------------------------------------------------------- 분신

/** 분신이 생겼는가. 화신에 오르면 생긴다 */
export function avatarUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_AVATAR;
}

export function setAutoSect(s: GameState, on: boolean): void {
  s.autoSect = on;
}

type AvatarWork = { cost: number } & (
  { kind: 'recruit'; tier: number } | { kind: 'hall'; hall: 'trainingGround' | 'escortAgency' }
);

/** 다음에 들일 제자나 증축할 전각. 선부의 예고와 실제 구매에서 같은 우선순위를 쓴다. */
export function nextAvatarWork(s: GameState): AvatarWork | null {
  let next: AvatarWork | null = null;
  for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) {
    if (!tierUnlocked(s, t)) continue;
    const cost = discipleCost(t, s.disciples[t]);
    if (cost < (next?.cost ?? Infinity)) next = { kind: 'recruit', tier: t, cost };
  }
  // 폐관실은 선계의 몸에 덤을 주지 못해서 올리지 않는다.
  for (const id of ['trainingGround', 'escortAgency'] as const) {
    if (!hallUnlocked(s, id)) continue;
    const cost = hallCost(id, s.halls[id]);
    if (cost < (next?.cost ?? Infinity)) next = { kind: 'hall', hall: id, cost };
  }
  return next;
}

function avatarBuy(s: GameState, events: GameEvent[]): boolean {
  const work = nextAvatarWork(s);
  if (!work || work.cost > s.silver) return false;
  const result = work.kind === 'recruit' ? recruit(s, work.tier) : upgradeHall(s, work.hall);
  // 첫 영입 한 번만 알린다. 그 뒤의 영입은 선부와 폐관 보고에 합쳐서 적는다.
  for (const e of result) {
    if (e.type === 'recruit') {
      if (s.avatarRecruits === 0) events.push({ type: 'avatarRecruit' });
      s.avatarRecruits += e.count;
    } else events.push(e);
  }
  return true;
}

/** 분신이 문파를 한 번 살핀다. 은자가 닿는 만큼, 한 번에 limit개까지 들인다 */
function avatarStep(s: GameState, limit = B.AVATAR_MAX_BUYS): GameEvent[] {
  const events: GameEvent[] = [];
  if (!(s.autoSect && avatarUnlocked(s))) return events;
  for (let bought = 0; bought < limit; bought++) if (!avatarBuy(s, events)) break;
  return events;
}

// ---------------------------------------------------------------- 하계 분파

/** 분파를 세울 수 있게 됐는가. 합체에 오르면 열린다 */
export function branchUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_BRANCH;
}

/** 다음에 세울 분파. 열 곳을 다 세웠으면 null */
export function nextBranch(s: GameState): B.BranchDef | null {
  return s.branches < B.BRANCHES.length ? B.BRANCHES[s.branches] : null;
}

/** 세운 분파가 향화에 주는 배수 */
export function branchMult(s: GameState): number {
  return 1 + B.BRANCH_INCENSE_BONUS * s.branches;
}

export function canBuild(s: GameState): boolean {
  return branchUnlocked(s) && !s.building && nextBranch(s) !== null;
}

/** 다음 분파를 세우기 시작한다. 문파 전력이 공사를 초마다 깎고, 다 깎으면 선다 */
export function startBranch(s: GameState): GameEvent[] {
  if (!canBuild(s)) return [];
  s.building = true;
  s.buildProgress = 0;
  return [{ type: 'branchStart', branch: s.branches }];
}

/** 지금 전력으로 분파가 서기까지 남은 시간(초). 시작하지 않았으면 처음부터 셈한다 */
export function branchSecondsLeft(s: GameState): number {
  const branch = nextBranch(s);
  if (!branch) return 0;
  const power = sectPower(s);
  if (power <= 0) return Infinity;
  return Math.max(0, branch.work - (s.building ? s.buildProgress : 0)) / power;
}

/** 공사를 dt초만큼 진행한다. 다 깎았으면 분파가 선다 */
function branchStep(s: GameState, dt: number): GameEvent[] {
  const branch = nextBranch(s);
  if (!s.building || !branch) return [];
  s.buildProgress += sectPower(s) * dt;
  if (s.buildProgress < branch.work * (1 - 1e-12)) return [];
  s.building = false;
  s.buildProgress = 0;
  s.branches++;
  return [{ type: 'branch', branch: s.branches - 1 }];
}

/** 분신이 문파를 맡고 있으면 분파도 이어서 세운다 */
function autoBuilding(s: GameState): boolean {
  return s.autoSect && avatarUnlocked(s);
}

/** 자리를 비운 시간 동안의 공사를 한꺼번에 진행한다 */
function idleBranches(s: GameState, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  let left = seconds;
  for (let guard = 0; guard < 100 && left > 0; guard++) {
    if (!s.building) {
      if (!(autoBuilding(s) && canBuild(s))) break;
      events.push(...startBranch(s));
    }
    const used = Math.min(left, Math.max(branchSecondsLeft(s), 1e-6));
    events.push(...branchStep(s, used));
    left -= used;
  }
  return events;
}

// ---------------------------------------------------------------- 천겁 준비

/** 천겁이 보이는가. 대승에 오르면 보이고 호신 법보를 벼릴 수 있다 */
export function kalpaUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_KALPA;
}

/** 호신 법보가 체력에 주는 배수 */
export function guardMult(s: GameState): number {
  return s.guard ? B.GUARD.mult : 1;
}

export function canForgeGuard(s: GameState): boolean {
  return kalpaUnlocked(s) && !s.guard && s.incense >= B.GUARD.cost;
}

/** 향화를 바쳐 호신 법보를 벼린다 */
export function forgeGuard(s: GameState): GameEvent[] {
  if (!canForgeGuard(s)) return [];
  s.incense -= B.GUARD.cost;
  s.guard = true;
  return [{ type: 'guard' }];
}

// ---------------------------------------------------------------- 인뢰 세례

/** 인뢰 세례를 받을 수 있게 됐는가. 대승 숙련에 오르면 열린다 */
export function lightningTemperUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_LIGHTNING_TEMPER;
}

/** 다음에 받을 인뢰 세례. 다섯 단계를 모두 마쳤으면 null */
export function nextLightningTemper(s: GameState): B.LightningTemperDef | null {
  return s.lightningTempers < B.LIGHTNING_TEMPERS.length ? B.LIGHTNING_TEMPERS[s.lightningTempers] : null;
}

/** 마친 인뢰 세례가 영력 생산에 주는 배수 */
export function lightningTemperMult(s: GameState): number {
  return B.LIGHTNING_TEMPER_MULT ** s.lightningTempers;
}

/** 다음 인뢰 세례를 받을 수 있는가. 체력이 요구 줄기를 버티고 영력이 차야 한다 */
export function canLightningTemper(s: GameState): boolean {
  const next = nextLightningTemper(s);
  return lightningTemperUnlocked(s) && next !== null && kalpaForecast(s).withstood >= next.bolts && s.qi >= next.cost;
}

/** 영력을 들여 천겁 번개를 끌어내려 단련한다. 천겁을 넘겨도 남는다 */
export function temperLightning(s: GameState): GameEvent[] {
  const next = nextLightningTemper(s);
  if (!next || !canLightningTemper(s)) return [];
  s.qi -= next.cost;
  s.lightningTempers++;
  return [{ type: 'lightningTemper', index: s.lightningTempers - 1 }];
}

/**
 * 천겁의 번개 아홉 줄기가 주는 피해. 차례대로다. 몇 번을 넘겨도 같다.
 * 대승 대성의 기준 성장이 호신 법보를 갖추고 도겁 초입에 막 올랐을 때의 체력에 맞춰 정한다.
 */
export function kalpaBolts(): number[] {
  const levels = B.IMMORTAL_REFERENCE_LEVELS[B.STAGE_TRIBULATION - B.IMMORTAL_STAGE - 1];
  const hp = statsFor(levels.swordArt, levels.footwork, levels.bodyGuard, B.STAGE_TRIBULATION, 0).hp * B.GUARD.mult;
  const total = hp * B.KALPA_HP_RATIO;
  let weight = 0;
  for (let j = 0; j < B.KALPA_BOLTS; j++) weight += B.KALPA_BOLT_GROWTH ** j;
  return Array.from({ length: B.KALPA_BOLTS }, (_, j) => (total * B.KALPA_BOLT_GROWTH ** j) / weight);
}

/**
 * 지금의 체력으로 천겁을 맞으면 어떻게 되는가. 운은 없다.
 * withstood는 버텨 낸 줄기의 수다. 아홉이면 넘는다. total은 아홉 줄기를 합친 피해다
 */
export function kalpaForecast(s: GameState): { withstood: number; total: number; hp: number } {
  const hp = heroStats(s).hp;
  let left = hp;
  let withstood = 0;
  let total = 0;
  let fallen = false;
  for (const bolt of kalpaBolts()) {
    total += bolt;
    left -= bolt;
    if (!fallen && left > 0) withstood++;
    else fallen = true;
  }
  return { withstood, total, hp };
}

// ---------------------------------------------------------------- 천겁

/** 천겁을 넘을 수 있게 됐는가. 도겁에 오르면 열린다 */
export function tribulationUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_TRIBULATION;
}

function sboneFor(totalQi: number): number {
  return Math.floor(Math.sqrt(totalQi / B.SBONE_QI_UNIT));
}

/** 지금 천겁을 넘기면 얻는 선골. 선계에서 쌓은 영력 전부로 셈한다 */
export function tribulationGain(s: GameState): number {
  return Math.max(0, sboneFor(s.pastQi + s.lifeQi) - s.sbone);
}

/** 선골이 영력 생산에 주는 배수 */
export function sboneMult(s: GameState): number {
  return 1 + B.SBONE_BONUS * s.sbone;
}

/** 지금 천겁을 넘긴 뒤의 선골 배수 */
export function sboneMultAfter(s: GameState): number {
  return 1 + B.SBONE_BONUS * (s.sbone + tribulationGain(s));
}

/** 번개 아홉 줄기를 지금의 체력으로 다 버티는가 */
export function withstandsKalpa(s: GameState): boolean {
  return kalpaForecast(s).withstood >= B.KALPA_BOLTS;
}

/** 천겁은 도겁 이상에서, 번개를 다 버틸 수 있고 얻을 선골이 있을 때 넘는다 */
export function canTribulate(s: GameState): boolean {
  return tribulationUnlocked(s) && s.stage >= B.STAGE_TRIBULATION && tribulationGain(s) >= 1 && withstandsKalpa(s);
}

/**
 * 천겁을 넘긴다. 선계의 환생이다.
 * 영력, 공법 레벨, 선계의 경지, 선방의 서열과 명성이 처음으로 돌아가고 선골을 얻는다.
 * 법보, 호신 법보, 단약, 영수, 영근, 향화, 하계의 모든 것은 그대로 남는다.
 */
export function tribulate(s: GameState): GameEvent[] {
  if (!canTribulate(s)) return [];
  return [kalpaReset(s)];
}

const RUN_HISTORY_MAX = 30;

/** 최근 환골탈태·천겁 회차 기록을 남긴다. 저장이 커지지 않게 최근 30건만 유지한다 */
function pushRun(s: GameState, record: RunRecord): void {
  s.runs.push(record);
  if (s.runs.length > RUN_HISTORY_MAX) s.runs.splice(0, s.runs.length - RUN_HISTORY_MAX);
}

/** 천겁을 넘겨 선계의 몸을 처음으로 돌린다. 얻을 선골이 없어도 돌린다 */
function kalpaReset(s: GameState): GameEvent {
  const gained = tribulationGain(s);
  s.sbone += gained;
  s.kalpas++;
  pushRun(s, { kind: 'kalpa', num: s.kalpas, seconds: s.lifeTime, gained, stage: s.stage });
  note(s, 'kalpa');
  s.pastQi += s.lifeQi;
  s.lifeQi = 0;
  s.lifeTime = 0;
  s.qi = 0;
  s.fame = 0;
  s.stage = B.IMMORTAL_STAGE;
  s.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
  s.rank = B.IMMORTAL_FOE;
  s.duel = null;
  s.rest = 0;
  s.breath = 0;
  s.fortuneBoost = 0;
  s.ultCooldown = 0;
  return { type: 'tribulation', gained, sbone: s.sbone, count: s.kalpas };
}

/** 천겁을 저절로 넘게 켜 둘 수 있는가. 진선에 오르면 열린다 */
export function autoKalpaUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_TRUE;
}

export function setAutoKalpa(s: GameState, on: boolean): void {
  s.autoKalpa = on;
}

/**
 * 켜 두었으면, 선골 배수가 넉넉히 늘 때 천겁을 넘긴다.
 * 겨루는 중이면 그 비무의 승패를 기다린다. 천겁은 서열을 처음으로 돌리므로, 기다리지 않으면
 * 선방 1위를 거의 꺾은 판이 승패 없이 사라지고 선계의 문도 열리지 않는다. 손으로 넘기는 천겁은 기다리지 않는다
 */
function autoKalpaStep(s: GameState): GameEvent[] {
  if (s.duel) return [];
  if (!(s.autoKalpa && autoKalpaUnlocked(s) && canTribulate(s))) return [];
  if (sboneMultAfter(s) < sboneMult(s) * B.AUTO_KALPA_RATIO) return [];
  return tribulate(s);
}

/** 선계의 문이 열렸는가. 선방 1위를 꺾으면 열린다. 선협편의 끝이다 */
export function trueSummitReached(s: GameState): boolean {
  return s.trueAt > 0;
}

/** 방금 선방 1위를 처음 꺾었으면 그때를 적는다 */
function trueSummitStep(s: GameState): GameEvent[] {
  if (!s.ascended || trueSummitReached(s) || s.rank < B.IMMORTAL_FOE + B.IMMORTAL_RANK_BOTTOM) return [];
  s.trueAt = s.time;
  note(s, 'true');
  return [{ type: 'trueSummit', time: s.time }];
}

// ---------------------------------------------------------------- 금제 수련

/** 금제 수련이 열렸는가. 진선 숙련에 오르면 열린다 */
export function sealUnlocked(s: GameState): boolean {
  return s.ascended && s.peak >= B.STAGE_SEAL;
}

/** 다음에 걸 금제. 걸려 있으면 지금 걸린 금제다. 다 넘겼으면 null */
export function nextSeal(s: GameState): B.SealDef | null {
  return B.SEALS[s.seals] ?? null;
}

/** 지금 그것이 금제로 봉해져 있는가 */
export function sealed(s: GameState, kind: B.SealKind): boolean {
  return s.sealing && B.SEALS[s.seals]?.kind === kind;
}

/** 넘긴 금제가 영력 생산에 주는 배수 */
export function sealMult(s: GameState): number {
  return B.SEAL_MULT ** s.seals;
}

/** 금제는 천겁을 넘기면서 건다. 도겁 이상에서 번개를 다 버틸 수 있어야 한다. 얻을 선골은 없어도 된다 */
export function canStartSeal(s: GameState): boolean {
  return sealUnlocked(s) && !s.sealing && nextSeal(s) !== null && s.stage >= B.STAGE_TRIBULATION && withstandsKalpa(s);
}

/** 금제를 걸고 천겁을 넘긴다. 연기 초입부터 다시 오르고, 도겁 초입에 닿으면 풀린다 */
export function startSeal(s: GameState): GameEvent[] {
  if (!canStartSeal(s)) return [];
  const events: GameEvent[] = [kalpaReset(s)];
  s.sealing = true;
  events.push({ type: 'sealStart', index: s.seals });
  return events;
}

/** 금제를 건 채로 도겁 초입에 올랐으면 넘긴 것이다 */
function sealStep(s: GameState): GameEvent[] {
  if (!s.sealing || s.stage < B.STAGE_TRIBULATION) return [];
  const index = s.seals;
  s.sealing = false;
  s.seals++;
  note(s, `seal-${index}`);
  return [{ type: 'seal', index, seconds: s.lifeTime, count: s.seals }];
}

/** 금제를 그만둔다. 봉한 것이 풀리고 넘긴 것으로 치지 않는다. 경지는 그대로다 */
export function liftSeal(s: GameState): GameEvent[] {
  if (!s.sealing) return [];
  s.sealing = false;
  return [{ type: 'sealLift', index: s.seals }];
}

// ---------------------------------------------------------------- 강호 기록

/** 일을 처음 이룬 때를 적는다. 이미 적혀 있으면 두지 않는다 */
function note(s: GameState, key: string): void {
  if (s.annals[key] === undefined) s.annals[key] = s.time;
}

export interface AnnalEntry {
  key: string;
  label: string;
  /** 이룬 때의 누적 플레이 시간(초). 때를 모르면 -1 */
  at: number;
}

/** 강호 기록에 적히는 일의 차례. 이야기의 순서다 */
function annalOrder(): { key: string; label: string }[] {
  const n = B.SUBSTAGE_NAMES.length;
  const list: { key: string; label: string }[] = [];
  const realm = (index: number, name: string) => list.push({ key: `realm-${index}`, label: index === 0 ? `${name}로 입문했다` : `${name}에 올랐다` });
  B.REALM_NAMES.forEach((name, i) => {
    realm(i, name);
    if (i === Math.floor(B.STAGE_REBIRTH / n)) list.push({ key: 'rebirth', label: '처음으로 환골탈태했다' });
  });
  list.push({ key: 'summit', label: '천하제일이 됐다' });
  list.push({ key: 'ascend', label: '등선했다' });
  B.IMMORTAL_REALM_NAMES.forEach((name, i) => {
    // 연기에는 등선하면서 오른다. 등선과 같은 때라서 따로 적지 않는다
    if (i > 0) realm(B.IMMORTAL_STAGE / n + i, name);
    if (i === Math.floor((B.STAGE_TRIBULATION - B.IMMORTAL_STAGE) / n)) list.push({ key: 'kalpa', label: '처음으로 천겁을 넘겼다' });
  });
  list.push({ key: 'true', label: '선계의 문을 열었다' });
  B.SEALS.forEach((seal, i) => list.push({ key: `seal-${i}`, label: `${seal.name} 금제를 넘겼다` }));
  return list;
}

/** 강호 기록에 적힌 일. 이룬 것만 이야기의 차례로 돌려준다 */
export function annals(s: GameState): AnnalEntry[] {
  return annalOrder()
    .filter((e) => s.annals[e.key] !== undefined)
    .map((e) => ({ ...e, at: s.annals[e.key] }));
}

/** 강호 기록에 적힐 수 있는 일의 수 */
export function annalTotal(): number {
  return annalOrder().length;
}

/**
 * 기록이 생기기 전의 저장에서 이미 이룬 일을 채운다.
 * 때를 아는 것(천하제일, 등선, 선계의 문)은 그때로, 모르는 것은 -1로 적는다.
 */
export function fillAnnals(s: GameState): void {
  const n = B.SUBSTAGE_NAMES.length;
  const known = (key: string, at: number) => {
    if (s.annals[key] === undefined) s.annals[key] = at;
  };
  known('realm-0', 0);
  const mortalPeak = s.ascended ? B.IMMORTAL_STAGE - 1 : s.peak;
  for (let r = 1; r <= Math.floor(mortalPeak / n); r++) known(`realm-${r}`, -1);
  if (s.rebirths > 0 || s.ascended) known('rebirth', -1);
  if (s.summitAt > 0) known('summit', s.summitAt);
  if (s.ascended) {
    known('ascend', s.ascendedAt > 0 ? s.ascendedAt : -1);
    known(`realm-${B.IMMORTAL_STAGE / n}`, s.ascendedAt > 0 ? s.ascendedAt : -1);
    for (let r = B.IMMORTAL_STAGE / n + 1; r <= Math.floor(s.peak / n); r++) known(`realm-${r}`, -1);
    if (s.kalpas > 0) known('kalpa', -1);
    if (s.trueAt > 0) known('true', s.trueAt);
    for (let i = 0; i < s.seals; i++) known(`seal-${i}`, -1);
  }
}

// ---------------------------------------------------------------- 장경각

export function libraryUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_LIBRARY;
}

/** 다음에 해독할 비급. 모두 해독했으면 null */
export function nextManual(s: GameState): B.ManualDef | null {
  return s.manuals < B.MANUALS.length ? B.MANUALS[s.manuals] : null;
}

/** 해독한 비급이 그 무공의 효과에 주는 배수 */
export function manualMult(s: GameState, id: SkillId): number {
  let mult = 1;
  for (let i = 0; i < s.manuals && i < B.MANUALS.length; i++) {
    if (B.MANUALS[i].skill === id) mult *= B.MANUALS[i].mult;
  }
  return mult;
}

/** 그 무공에서 가장 나중에 해독한 비급의 이름. 없으면 null */
export function artName(s: GameState, id: SkillId): string | null {
  if (s.ascended) return B.IMMORTAL_ARTS[id];
  let name: string | null = null;
  for (let i = 0; i < s.manuals && i < B.MANUALS.length; i++) {
    if (B.MANUALS[i].skill === id) name = B.MANUALS[i].name;
  }
  return name;
}

export function canStudy(s: GameState): boolean {
  // 하계의 비급은 선계의 공법에 닿지 않는다(heroStats, steadyQiRate). 듣지 않는 것에 은자를 쓰지 않게 등선한 뒤에는 새로 해독하지 못한다.
  // 등선하기 전에 시작한 해독은 값을 이미 치렀으므로 끝까지 간다
  if (s.ascended) return false;
  const next = nextManual(s);
  return libraryUnlocked(s) && !s.studying && next !== null && s.silver >= next.cost;
}

/** 다음 비급의 해독을 시작한다. 한 번에 하나만 해독한다 */
export function startStudy(s: GameState): GameEvent[] {
  const next = nextManual(s);
  if (!next || !canStudy(s)) return [];
  s.silver -= next.cost;
  s.studying = true;
  s.studyLeft = next.seconds;
  return [{ type: 'studyStart', manual: s.manuals }];
}

/** 해독을 dt초만큼 진행한다. 끝났으면 사건을 돌려준다 */
function studyStep(s: GameState, dt: number): GameEvent[] {
  if (!s.studying) return [];
  s.studyLeft -= dt;
  if (s.studyLeft > 1e-9) return [];
  s.studying = false;
  s.studyLeft = 0;
  s.manuals++;
  return [{ type: 'manual', manual: s.manuals - 1 }];
}

// ---------------------------------------------------------------- 비동 탐험

export function caveUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_CAVE;
}

/** 다음에 탐험할 층과 거기서 나올 유물. 모두 탐험했으면 null */
export function nextRelic(s: GameState): B.RelicDef | null {
  return s.relics < B.RELICS.length ? B.RELICS[s.relics] : null;
}

/** 가진 유물이 그 항목에 주는 배수 */
export function relicMult(s: GameState, kind: RelicKind): number {
  let mult = 1;
  for (let i = 0; i < s.relics && i < B.RELICS.length; i++) {
    if (B.RELICS[i].kind === kind) mult *= B.RELICS[i].mult;
  }
  return mult;
}

/** 층을 모두 탐험해서 심층의 영천까지 길이 났는가 */
export function deepCaveOpen(s: GameState): boolean {
  return caveUnlocked(s) && s.relics >= B.RELICS.length;
}

/** 다음 탐험에 걸리는 시간(초) */
export function exploreSeconds(s: GameState): number {
  return nextRelic(s)?.seconds ?? B.DEEP_CAVE_SECONDS;
}

/** 다음 탐험에 필요한 제자의 수. 심층은 마지막 층과 같다 */
export function exploreDisciples(s: GameState): number {
  return (nextRelic(s) ?? B.RELICS[B.RELICS.length - 1]).disciples;
}

/** 영천수가 내공 생산에 주는 배수 */
export function springMult(s: GameState): number {
  return 1 + B.DEEP_CAVE_BONUS * s.springs;
}

/** 탐험대를 보낼 수 있는가. 문파가 충분히 커야 하고, 한 번에 한 곳만 탐험한다 */
export function canExplore(s: GameState): boolean {
  return caveUnlocked(s) && !s.exploring && totalDisciples(s) >= exploreDisciples(s);
}

/** 다음 층으로, 층을 다 돌았으면 심층으로 탐험대를 보낸다 */
export function startExplore(s: GameState): GameEvent[] {
  if (!canExplore(s)) return [];
  s.exploring = true;
  s.exploreLeft = exploreSeconds(s);
  return [{ type: 'exploreStart', depth: s.relics }];
}

/** 탐험을 dt초만큼 진행한다. 돌아왔으면 유물을, 심층에서는 영천수를 얻는다 */
function exploreStep(s: GameState, dt: number): GameEvent[] {
  if (!s.exploring) return [];
  s.exploreLeft -= dt;
  if (s.exploreLeft > 1e-9) return [];
  s.exploring = false;
  s.exploreLeft = 0;
  if (s.relics >= B.RELICS.length) {
    s.springs++;
    return [{ type: 'spring', count: s.springs }];
  }
  s.relics++;
  return [{ type: 'relic', relic: s.relics - 1 }];
}

// ---------------------------------------------------------------- 문파 대전

export function warUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_WAR;
}

/** 제자들의 전력. 계층이 높을수록 크고, 연무장이 단련한 만큼 곱해진다 */
export function disciplePower(s: GameState): number {
  let power = 0;
  for (let t = 0; t < B.DISCIPLE_TIERS.length; t++) power += s.disciples[t] * B.DISCIPLE_TIERS[t].power;
  return power * trainingMult(s);
}

/** 장문인의 위명. 무림대회의 최고 기록이 문파 전력에 주는 배수다 */
export function renownMult(s: GameState): number {
  return 1 + B.WAR_RENOWN_PER_WIN * s.tourBest;
}

/** 문파 전력. 제자들의 전력에 장문인의 위명을 곱한다 */
export function sectPower(s: GameState): number {
  return disciplePower(s) * renownMult(s);
}

/** 다음에 공략할 맞수 문파. 모두 복속시켰으면 null */
export function nextRival(s: GameState): B.RivalDef | null {
  return s.rivals < B.RIVALS.length ? B.RIVALS[s.rivals] : null;
}

/** 복속시킨 문파들의 조공이 은자 수입에 주는 배수 */
export function tributeSilverMult(s: GameState): number {
  return B.WAR_SILVER_MULT ** s.rivals;
}

/** 복속시킨 문파들이 내공 생산에 주는 배수 */
export function tributeQiMult(s: GameState): number {
  return B.WAR_QI_MULT ** s.rivals;
}

export function canMarch(s: GameState): boolean {
  return warUnlocked(s) && !s.warring && nextRival(s) !== null;
}

/**
 * 다음 맞수 문파로 출정한다. 지는 일은 없다.
 * 우리 전력이 상대의 병력을 초마다 깎고, 다 깎으면 복속시킨다. 전력이 클수록 빨리 끝난다.
 */
export function march(s: GameState): GameEvent[] {
  if (!canMarch(s)) return [];
  s.warring = true;
  s.warProgress = 0;
  return [{ type: 'warStart', rival: s.rivals }];
}

/** 지금 전력으로 공략을 마치기까지 남은 시간(초). 출정하지 않았으면 처음부터 셈한다 */
export function warSecondsLeft(s: GameState): number {
  const rival = nextRival(s);
  if (!rival) return 0;
  const power = sectPower(s);
  if (power <= 0) return Infinity;
  return Math.max(0, rival.strength - (s.warring ? s.warProgress : 0)) / power;
}

/** 공략을 dt초만큼 진행한다. 병력을 다 깎았으면 복속시킨다 */
function warStep(s: GameState, dt: number): GameEvent[] {
  const rival = nextRival(s);
  if (!s.warring || !rival) return [];
  s.warProgress += sectPower(s) * dt;
  if (s.warProgress < rival.strength * (1 - 1e-12)) return [];
  s.warring = false;
  s.warProgress = 0;
  s.rivals++;
  return [{ type: 'conquest', rival: s.rivals - 1 }];
}

// ---------------------------------------------------------------- 자동화

/** 자동 돌파와 자동 탐험이 열렸는가 */
export function automationUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_AUTOMATION;
}

export function autoWarUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_AUTO_WAR;
}

export function setAutoBreak(s: GameState, on: boolean): void {
  if (automationUnlocked(s)) s.autoBreak = on;
}

export function setAutoExplore(s: GameState, on: boolean): void {
  if (automationUnlocked(s)) s.autoExplore = on;
}

export function setAutoWar(s: GameState, on: boolean): void {
  if (autoWarUnlocked(s)) s.autoWar = on;
}

/** 경맥 자동 타통이 열렸는가. 생사현관과 함께 열린다 */
export function autoMeridianUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_DEATH_GATE;
}

export function autoTourUnlocked(s: GameState): boolean {
  return s.peak >= B.STAGE_AUTO_TOUR;
}

export function setAutoMeridian(s: GameState, on: boolean): void {
  if (autoMeridianUnlocked(s)) s.autoMeridian = on;
}

export function setAutoTour(s: GameState, on: boolean): void {
  if (autoTourUnlocked(s)) s.autoTour = on;
}

/** 자동 타통과 자동 돌파가 지금 가진 내공으로 할 수 있는 일을 다 한다 */
function autoAdvance(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const meridian = s.autoMeridian && autoMeridianUnlocked(s);
  const breaking = s.autoBreak && automationUnlocked(s);
  // 경맥이 먼저다. 생산이 늘어야 다음 돌파가 빨라진다. 한꺼번에 여러 단계를 넘을 수도 있다. 환골탈태한 직후가 그렇다
  for (let guard = 0; guard < 4 * B.STAGE_COUNT; guard++) {
    if (meridian && canOpenMeridian(s)) events.push(...openMeridian(s));
    else if (breaking && canBreakthrough(s)) events.push(...breakthrough(s));
    else break;
  }
  return events;
}

/** 켜 둔 자동화가 할 일을 한다. 돌파할 수 있으면 돌파하고, 탐험대와 출정을 이어서 보낸다 */
function automationStep(s: GameState): GameEvent[] {
  const events: GameEvent[] = autoAdvance(s);
  // 자동 출전은 하던 비무가 끝나기를 기다린다. 대회에 나서면 그 비무가 승패 없이 사라져서,
  // 검신을 거의 꺾은 판을 잃을 수 있었다. 손으로 나서는 것(enterTour)은 전처럼 하던 비무를 멈춘다
  if (s.autoTour && autoTourUnlocked(s) && !s.duel && canEnterTour(s)) events.push(...enterTour(s));
  if (s.autoExplore && automationUnlocked(s) && canExplore(s)) events.push(...startExplore(s));
  if (s.autoWar && autoWarUnlocked(s) && canMarch(s)) events.push(...march(s));
  if (s.autoBake && canBake(s)) events.push(...startBake(s));
  if (autoBuilding(s) && canBuild(s)) events.push(...startBranch(s));
  events.push(...autoKalpaStep(s));
  return events;
}

/**
 * 자리를 비운 시간 동안의 탐험과 공략을 한꺼번에 진행한다.
 * 자동 탐험과 자동 출정이 켜져 있으면 끝나는 대로 다음을 이어서 보낸다.
 */
function idleExpeditions(s: GameState, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  let left = seconds;
  for (let guard = 0; guard < 10_000 && left > 0; guard++) {
    if (!s.exploring) {
      if (!(s.autoExplore && automationUnlocked(s) && canExplore(s))) break;
      events.push(...startExplore(s));
    }
    const used = Math.min(left, Math.max(s.exploreLeft, 1e-6));
    events.push(...exploreStep(s, used));
    left -= used;
  }
  left = seconds;
  for (let guard = 0; guard < 1_000 && left > 0; guard++) {
    if (!s.warring) {
      if (!(s.autoWar && autoWarUnlocked(s) && canMarch(s))) break;
      events.push(...march(s));
    }
    const used = Math.min(left, Math.max(warSecondsLeft(s), 1e-6));
    events.push(...warStep(s, used));
    left -= used;
  }
  return events;
}

// ---------------------------------------------------------------- 폐관 수련

/** 폐관실이 깊은 폐관의 내공에 더하는 비율 */
export function seclusionBonus(s: GameState): number {
  // 폐관실은 하계에 있다. 선계의 몸에는 덤을 주지 못한다
  if (s.ascended) return 0;
  return B.SECLUSION_BONUS_PER_LEVEL * s.halls.seclusionRoom;
}

export interface SeclusionReport {
  seconds: number;
  /** 폐관하는 동안 쌓인 내공. 폐관실의 덤을 포함한다 */
  qi: number;
  /** 그 가운데 폐관실이 더해 준 몫 */
  bonusQi: number;
  silver: number;
  /** 향화는 폐관 중에 쓰지 않는다. 수입은 중간에 제자와 분파가 늘어날 수 있어 실제 잔액 차이로 잰다 */
  incense: number;
  incenseRateBefore: number;
  incenseRateAfter: number;
  beastJoined: boolean;
  avatarBefore: number;
  branchBefore: number;
  relicBefore: number;
  /** 새로 꺾은 상대의 수 */
  foes: number;
  /** 폐관에 들 때와 나올 때의 서열(꺾은 상대의 수) */
  rankBefore: number;
  rankAfter: number;
  /** 폐관에 들 때와 나올 때의 경지 */
  stageBefore: number;
  stageAfter: number;
  /** 그동안 오른 무공 레벨의 합 */
  levels: number;
  /** 해독을 마친 비급의 수 */
  manuals: number;
  /** 가져온 유물의 수 */
  relics: number;
  /** 길어 온 영천수의 수 */
  springs: number;
  /** 구운 단약의 수 */
  pills: number;
  /** 분신이 들인 제자의 수 */
  disciples: number;
  /** 세운 하계 분파의 수 */
  branches: number;
  /** 넘긴 천겁의 수 */
  kalpas: number;
  /** 복속시킨 맞수 문파의 수 */
  rivals: number;
  /** 무림대회의 기록. 그동안 늘었으면 둘이 다르다 */
  tourBefore: number;
  tourAfter: number;
}

function levelSum(s: GameState): number {
  return s.skills.mentalArt + s.skills.swordArt + s.skills.footwork + s.skills.bodyGuard + s.beast;
}

function upgradeRounds(s: GameState, seconds: number): number {
  const elapsed = s.autoUpgradeTimer + seconds;
  const rounds = Math.floor((elapsed + 1e-9) / B.AUTO_UPGRADE_INTERVAL);
  s.autoUpgradeTimer = Math.max(0, elapsed - rounds * B.AUTO_UPGRADE_INTERVAL);
  return rounds;
}

/** 일반 레벨 구매는 사건이 없어도 내공을 쓴다. 지난 시간에 해당하는 강화 횟수만 허용한다. */
function idleGrowth(s: GameState, seconds: number): GameEvent[] {
  if (!s.autoUpgrade || !sectUnlocked(s)) return autoAdvance(s);
  const events: GameEvent[] = [];
  const rounds = upgradeRounds(s, seconds);
  if (rounds === 0) return autoAdvance(s);
  for (let i = 0; i < rounds; i++) {
    const before = levelSum(s);
    events.push(...autoUpgradeStep(s));
    const advanced = autoAdvance(s);
    events.push(...advanced);
    if (levelSum(s) === before && !advanced.length) break;
  }
  return events;
}

/** 승패 판정과 피해는 실시간과 폐관의 미완료 비무가 공유한다. */
function fightStep(s: GameState, dt: number, events: GameEvent[]): void {
  const d = s.duel!;
  s.rest = Math.max(0, s.rest - dt);
  const h = heroStats(s);
  const f = duelFoeStats(d);
  // 새 상대와 맞붙는 첫머리에 절초를 자동으로 쓴다. 이미 꺾은 상대에게는 쓰지 않는다
  if (d.elapsed === 0 && !d.repeat && autoUltWouldFire(s, h, f)) events.push(fireUltimate(s, true));
  d.elapsed += dt;
  d.foeHp -= h.atk * h.spd * dt;
  d.heroHp -= f.atk * f.spd * dt;
  if (d.tour) {
    if (d.foeHp <= 0) events.push(...nextTourRound(s));
    else if (d.heroHp <= 0 || d.elapsed >= B.DUEL_TIME_LIMIT) events.push(endTour(s));
  } else if (d.foeHp <= 0) {
    events.push(endDuel(s, 'win'));
    events.push(...summitStep(s));
    events.push(...trueSummitStep(s));
  } else if (d.heroHp <= 0) events.push(endDuel(s, 'defeated'));
  else if (d.elapsed >= B.DUEL_TIME_LIMIT) events.push(endDuel(s, 'timeout'));
}

/** 구간 안에서 틱으로 겨룬 비무 하나가 차지한 시간. [시작한 틱의 앞, 승패가 난 때]. 구간의 처음부터 잰다 */
type Bout = [from: number, to: number];

/**
 * 구간 하나 동안의 비무를 셈한다. bouts는 이 구간에서 틱으로 겨룬 비무들이 차지한 시간이다.
 * 앞 구간에서 넘어온 비무는 처음이 -Infinity이고, 구간이 끝나도록 승패가 나지 않은 비무는 끝이 Infinity다.
 * 그 비무들의 승패가 나기 전에는 자동 출전이 나서지 않는다(idleTours).
 * 묶어서 셈한 되풀이 비무는 넣지 않는다. 판 사이마다 쉬는 틈이 있어서 대회가 그 틈에 나선다
 */
function idleDuels(s: GameState, seconds: number): { events: GameEvent[]; bouts: Bout[] } {
  const events: GameEvent[] = [];
  const bouts: Bout[] = [];
  let left = seconds;
  const spend = (duration: number) => {
    left -= duration;
    s.ultCooldown = Math.max(0, s.ultCooldown - duration);
  };
  /** 틱 하나를 쓰고 비무를 시작한다. 실시간에서는 그 틱의 자동 출전이 비무보다 먼저 돈다. 그래서 틱의 앞부터 잰다 */
  const begin = (foe: number, repeat: boolean) => {
    const from = seconds - left;
    spend(Math.min(left, B.TICK));
    events.push(...startDuel(s, foe, repeat));
    if (s.duel) bouts.push([from, Infinity]);
  };
  // 앞 구간에서 넘어온 비무. 구간 끝의 자동 천겁이 이 비무의 승패를 기다리고 있었을 수 있다
  let carried = s.duel !== null;
  if (carried) bouts.push([-Infinity, Infinity]);
  while (left > 1e-9) {
    if (s.duel) {
      const dt = Math.min(B.TICK, left);
      spend(dt);
      fightStep(s, dt, events);
      if (!s.duel) {
        const bout = bouts[bouts.length - 1];
        if (bout) bout[1] = seconds - left;
        events.push(...autoAdvance(s));
        // 기다리던 천겁은 승패가 난 바로 뒤에 넘긴다. 구간마다 새 비무가 걸려 있어 끝내 넘기지 못하는 일이 없게 한다
        if (carried) events.push(...autoKalpaStep(s));
        carried = false;
      }
      continue;
    }
    if (s.rest > 0) {
      const used = Math.min(left, s.rest);
      s.rest -= used;
      spend(used);
      continue;
    }
    if (!(s.autoDuel && autoDuelUnlocked(s) && duelUnlocked(s))) {
      spend(left);
      break;
    }
    if (!allFoesBeaten(s) && canBeat(s, s.rank)) {
      begin(s.rank, false);
      continue;
    }
    // 이미 이긴 상대는 같은 결과가 반복된다. 완결된 판만 묶고 남은 판은 다음 구간에 이어 간다.
    const again = repeatFoe(s);
    const available = s.ultCooldown > 0 ? Math.min(left, s.ultCooldown) : left;
    if (again < 0) {
      spend(available);
      continue;
    }
    const cycle = B.TICK + rehearse(s, again, true).seconds + B.DUEL_REST;
    const count = Math.floor(available / cycle);
    if (count > 0) {
      s.fame += count * Math.max(1, Math.round(fameReward(again) * B.FAME_REPEAT_RATIO));
      spend(count * cycle);
      events.push(...autoAdvance(s));
    } else begin(again, true);
  }
  // 구간이 끝나도록 승패가 나지 않은 비무는 끝이 Infinity로 남는다.
  // 틱을 더한 값의 끝자리 오차로 구간 끝에 대회가 끼어들지 않는다
  return { events, bouts };
}

/**
 * 구간 하나 동안 열린 무림대회를 셈한다. 자동 출전이 켜져 있어야 한다.
 * bouts는 이 구간에서 틱으로 겨룬 비무들이 차지한 시간이다. 겨루는 동안에는 나서지 않고 승패가 난 뒤에 나선다.
 * 실시간의 자동 출전이 하던 비무를 기다리는 것과 같다(automationStep). 전에는 구간 전체를 대회의 시간으로 보아서,
 * 검신과 겨루는 중에 폐관하면 승패가 나기도 전에 대회의 기록과 상금이 먼저 붙었다.
 * 그 뒤에는 넘어온 비무만 기다려서, 구간 안에서 시작한 검신전이 이어지는 동안에 대회가 먼저 셈됐다
 */
function idleTours(s: GameState, seconds: number, bouts: Bout[] = []): GameEvent[] {
  if (!(s.autoTour && autoTourUnlocked(s) && tourUnlocked(s) && duelUnlocked(s))) {
    s.tourCooldown = tourWait(s.tourCooldown, seconds);
    return [];
  }
  /** 다음 대회에 나서는 때. 구간의 처음부터 잰다 */
  let next = s.tourCooldown;
  let count = 0;
  let waiting = false;
  for (const [from, to] of bouts) {
    // 이 비무를 시작하는 틱의 앞에서 재사용 시간이 다 돼 있으면 대회가 먼저 나선다. 실시간과 같은 판정이다
    while (next < seconds && tourReady(tourWait(next, from))) {
      count++;
      next += B.TOUR_COOLDOWN;
    }
    if (next >= seconds) break;
    if (next < to) {
      // 겨루는 중에 열렸다. 승패가 난 때에 나선다. 구간이 끝나도록 승패가 나지 않으면 다음 구간으로 넘긴다
      if (to >= seconds) {
        waiting = true;
        break;
      }
      next = to;
    }
  }
  if (waiting) s.tourCooldown = 0;
  else if (next >= seconds) s.tourCooldown = next - seconds;
  else {
    const after = seconds - next;
    count += 1 + Math.floor(after / B.TOUR_COOLDOWN);
    s.tourCooldown = B.TOUR_COOLDOWN - (after % B.TOUR_COOLDOWN);
  }
  if (count === 0) return [];
  const wins = tourForecast(s);
  const prize = count * wins * B.TOUR_PRIZE_SECONDS * silverRate(s);
  const improved = wins > s.tourBest;
  if (improved) s.tourBest = wins;
  s.tourWins = wins;
  s.silver += prize;
  return [{ type: 'tourEnd', wins, best: s.tourBest, improved, prize }];
}

/**
 * 깊은 폐관의 구간 하나. 그 시간만큼의 내공과 은자를 더하고, 그사이에 할 수 있게 된 일을 반영한다.
 * 기연과 호흡 가속, 영약, 환골탈태처럼 손이 가는 일은 일어나지 않는다.
 */
function idleSegment(s: GameState, seconds: number): GameEvent[] {
  const steady = steadyQiRate(s);
  // 영약은 남은 시간만큼만 듣는다
  const dosed = Math.min(seconds, s.elixir);
  gainQi(s, steady * (seconds + dosed * (B.ELIXIR_MULT - 1)));
  s.elixir -= dosed;
  if (sectUnlocked(s)) s.silver += silverRate(s) * seconds;
  s.incense += incenseRate(s) * seconds;
  // 분신은 자리를 비운 동안에도 문파를 굴린다. 구간마다 쌓인 은자를 다 쓴다
  const tended = avatarStep(s, 2_000);
  s.time += seconds;
  s.lifeTime += seconds;
  const events: GameEvent[] = [...tended, ...studyStep(s, seconds), ...idleExpeditions(s, seconds)];
  // 탐험대가 길어 온 영천수로 이어서 굽는다
  events.push(...idleBaking(s, seconds));
  events.push(...idleBranches(s, seconds));
  events.push(...idleGrowth(s, seconds));
  const duels = idleDuels(s, seconds);
  events.push(...duels.events);
  events.push(...idleTours(s, seconds, duels.bouts));
  events.push(...autoKalpaStep(s));
  for (const id of syncAchievements(s)) events.push({ type: 'achievement', id });
  return events;
}

/**
 * 폐관 수련. 자리를 비운 시간을 한꺼번에 진행한다.
 * 앞부분(ticked초까지)은 틱으로 똑같이 돌린다. 짧게 비운 것은 실제로 돌린 것과 한 치도 다르지 않다.
 * 그 뒤는 구간으로 나눠 셈한다. 구간마다 생산량에 시간을 곱해 더하고,
 * 대리 강화와 자동 비무, 무림대회, 켜 둔 자동화가 그사이에 했을 일을 반영한다.
 * 폐관실이 있으면 깊은 폐관에 들어간 뒤에 쌓인 내공에 덤이 붙는다.
 */
export function seclude(
  s: GameState,
  seconds: number,
  onEvent?: (e: GameEvent) => void,
  ticked = B.SECLUSION_SIM_LIMIT,
): SeclusionReport {
  const before = {
    // 그사이에 천겁을 넘기면 이번 생의 영력이 0으로 돌아간다. 지난 생의 것까지 합쳐서 잰다
    qi: s.pastQi + s.lifeQi,
    silver: s.silver,
    incense: s.incense,
    rate: incenseRate(s),
    beast: s.beast,
    rank: s.rank,
    stage: s.stage,
    levels: levelSum(s),
    manuals: s.manuals,
    relics: s.relics,
    springs: s.springs,
    pills: s.pills,
    disciples: s.avatarRecruits,
    branches: s.branches,
    kalpas: s.kalpas,
    rivals: s.rivals,
    tour: s.tourBest,
  };
  // 깊은 폐관에 들기 전과 든 뒤를 나눠 돌린다. 덤은 든 뒤에 쌓인 내공에만 붙는다
  const simulated = Math.min(seconds, ticked);
  const shallow = Math.min(simulated, B.SECLUSION_DEEP_AFTER);
  advance(s, shallow, onEvent);
  const deepFrom = s.pastQi + s.lifeQi;
  advance(s, simulated - shallow, onEvent);

  const rest = seconds - simulated;
  if (rest > 0) {
    // 대회 중에 자리를 비웠으면 그때까지 이긴 것으로 끝낸다
    if (tourActive(s)) {
      const ended = endTour(s);
      if (onEvent) onEvent(ended);
    }
    s.breath = 0;
    s.fortuneBoost = 0;
    const count = Math.max(1, Math.min(B.SECLUSION_SEGMENTS, Math.ceil(rest / B.SECLUSION_SEGMENT_MIN)));
    for (let i = 0; i < count; i++) {
      // 다시 오르는 첫머리에는 강화 한 번으로 생산이 크게 바뀐다. 이때만 강화 간격마다 생산을 다시 잰다.
      let left = rest / count;
      while (left > 1e-9) {
        const growing = s.autoUpgrade && s.stage < s.peak && s.lifeTime < B.SECLUSION_SIM_LIMIT;
        const step = growing ? Math.min(left, B.AUTO_UPGRADE_INTERVAL) : left;
        const done = idleSegment(s, step);
        if (onEvent) for (const e of done) onEvent(e);
        left -= step;
      }
    }
  }

  if (seconds > B.SECLUSION_DEEP_AFTER) s.rest = Math.max(s.rest, B.SECLUSION_RETURN_REST);
  let bonusQi = 0;
  if (seconds > B.SECLUSION_DEEP_AFTER && seclusionBonus(s) > 0) {
    bonusQi = (s.pastQi + s.lifeQi - deepFrom) * seclusionBonus(s);
    gainQi(s, bonusQi);
  }
  return {
    seconds,
    qi: s.pastQi + s.lifeQi - before.qi,
    bonusQi,
    silver: s.silver - before.silver,
    incense: s.incense - before.incense,
    incenseRateBefore: before.rate,
    incenseRateAfter: incenseRate(s),
    beastJoined: before.beast === 0 && s.beast > 0,
    avatarBefore: before.disciples,
    branchBefore: before.branches,
    relicBefore: before.relics,
    foes: Math.max(0, s.rank - before.rank),
    rankBefore: before.rank,
    rankAfter: s.rank,
    stageBefore: before.stage,
    stageAfter: s.stage,
    levels: levelSum(s) - before.levels,
    manuals: s.manuals - before.manuals,
    relics: s.relics - before.relics,
    springs: s.springs - before.springs,
    pills: s.pills - before.pills,
    disciples: s.avatarRecruits - before.disciples,
    branches: s.branches - before.branches,
    kalpas: s.kalpas - before.kalpas,
    rivals: s.rivals - before.rivals,
    tourBefore: before.tour,
    tourAfter: s.tourBest,
  };
}

// ---------------------------------------------------------------- 틱

/** 한 틱(TICK초)을 진행한다 */
export function tick(s: GameState): GameEvent[] {
  const dt = B.TICK;
  const events: GameEvent[] = [];
  s.time += dt;
  s.lifeTime += dt;
  gainQi(s, qiRate(s) * dt);
  if (s.breath > 0) s.breath = Math.max(0, s.breath - dt);
  if (s.fortuneBoost > 0) s.fortuneBoost = Math.max(0, s.fortuneBoost - dt);
  if (s.elixir > 0) s.elixir = Math.max(0, s.elixir - dt);
  if (s.ascended) s.incense += incenseRate(s) * dt;

  if (sectUnlocked(s)) {
    s.silver += silverRate(s) * dt;
    if (s.autoUpgrade && upgradeRounds(s, dt) > 0) events.push(...autoUpgradeStep(s));
  }
  if (s.autoSect && avatarUnlocked(s)) {
    s.autoSectTimer += dt;
    if (s.autoSectTimer >= B.AVATAR_INTERVAL) {
      s.autoSectTimer = 0;
      events.push(...avatarStep(s));
    }
  }
  if (fortuneUnlocked(s)) events.push(...fortuneStep(s, dt));
  events.push(...studyStep(s, dt));
  events.push(...exploreStep(s, dt));
  events.push(...warStep(s, dt));
  events.push(...bakeStep(s, dt));
  events.push(...branchStep(s, dt));
  events.push(...automationStep(s));

  if (s.ultCooldown > 0) s.ultCooldown = Math.max(0, s.ultCooldown - dt);
  if (s.tourCooldown > 0) s.tourCooldown = tourWait(s.tourCooldown, dt);

  if (s.duel) {
    fightStep(s, dt, events);
  } else if (s.rest > 0) {
    s.rest = Math.max(0, s.rest - dt);
  } else if (s.autoDuel && autoDuelUnlocked(s) && duelUnlocked(s)) {
    // 이길 수 있으면 다음 상대에게 도전하고, 아니면 이미 꺾은 상대 가운데 절초 없이 이길 상대를 되풀이한다
    if (!allFoesBeaten(s) && canBeat(s, s.rank)) events.push(...startDuel(s, s.rank, false));
    else {
      const again = repeatFoe(s);
      if (again >= 0) events.push(...startDuel(s, again, true));
      // 되풀이로 이길 상대도 없으면 한동안 쉬었다가 다시 본다. 판마다 처음부터 찾지 않게 한다
      else s.rest = B.DUEL_REST;
    }
  }
  for (const id of syncAchievements(s)) events.push({ type: 'achievement', id });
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
