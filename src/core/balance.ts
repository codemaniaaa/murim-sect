/**
 * 수치와 콘텐츠의 표.
 * 이 파일이 수치의 원본이다. 의도와 목표 범위는 docs/design/balance.md에 있다.
 */

/** 시뮬레이션 한 틱의 길이(초). 고정 틱이라 같은 입력이면 같은 결과가 나온다. */
export const TICK = 0.1;

// ---------------------------------------------------------------- 무공

export type SkillId = 'mentalArt' | 'swordArt' | 'footwork' | 'bodyGuard';

export interface SkillDef {
  id: SkillId;
  name: string;
  /** 무공 이름 옆에 적는 역할 */
  role: string;
  /** 1레벨 구매 비용의 기준값. 비용은 baseCost × COST_GROWTH^레벨 */
  baseCost: number;
}

export const SKILL_ORDER: SkillId[] = ['mentalArt', 'swordArt', 'footwork', 'bodyGuard'];

export const SKILLS: Record<SkillId, SkillDef> = {
  mentalArt: { id: 'mentalArt', name: '심법', role: '내공 생산', baseCost: 15 },
  swordArt: { id: 'swordArt', name: '검법', role: '공격', baseCost: 1300 },
  footwork: { id: 'footwork', name: '신법', role: '속도', baseCost: 1300 },
  bodyGuard: { id: 'bodyGuard', name: '호체공', role: '체력', baseCost: 1300 },
};

/** 레벨마다 비용이 늘어나는 비율 */
export const COST_GROWTH = 1.15;

/** 초식을 깨칠 때 무공 효과에 곱하는 배수 */
export const MILESTONE_MULT = 2;
/** 초식을 하나씩 깨치는 레벨. 무공마다 여섯이다 */
export const FORM_MILESTONES = [10, 25, 50, 100, 200, 400];
/** 마지막 초식을 깨친 뒤로는 이만큼 오를 때마다 그 초식의 성(成)이 하나씩 오른다 */
export const MASTERY_STEP = 50;
/** 성의 끝. 마지막 초식을 깨친 것이 일성이고 십이성이 끝이다 */
export const MASTERY_MAX = 12;
/**
 * 이 레벨에 닿을 때마다 무공의 효과가 2배가 된다.
 * 앞의 여섯은 초식을 깨치는 자리이고, 그 뒤로는 50레벨마다 마지막 초식의 성이 오르는 자리다(450레벨에 이성, 950레벨에 십이성).
 */
export const MILESTONES = [
  ...FORM_MILESTONES,
  ...Array.from({ length: MASTERY_MAX - 1 }, (_, i) => FORM_MILESTONES[FORM_MILESTONES.length - 1] + MASTERY_STEP * (i + 1)),
];

/**
 * 초식. 앞의 여섯 마일스톤마다 무공에 새 초식 하나가 붙는다. 이름뿐이고 효과는 마일스톤의 2배가 전부다.
 * 그 뒤의 마일스톤은 마지막 초식의 성이 오르는 자리라서 이름이 따로 없다('반박귀진 2성').
 */
export const FORMS: Record<SkillId, string[]> = {
  mentalArt: ['토납법', '소주천', '대주천', '삼화취정', '오기조원', '반박귀진'],
  swordArt: ['횡소천군', '발초심사', '선인지로', '백홍관일', '유성간월', '검기종횡'],
  footwork: ['연자초수', '초상비', '등평도수', '팔보간선', '이형환위', '축지성촌'],
  bodyGuard: ['동피철골', '금종조', '도창불입', '수화불침', '만독불침', '금강부동'],
};

/** 심법 1레벨당 초당 내공 */
export const QI_PER_LEVEL = 1;
/** 검법 효과 1당 공격력 */
export const ATK_PER_EFFECT = 2;
/** 신법 효과 1당 속도 증가. 속도는 1 + 이 값 × 효과 */
export const SPD_PER_EFFECT = 0.05;
/** 호체공이 없을 때의 기본 체력 */
export const HP_BASE = 60;
/** 호체공 효과 1당 체력 */
export const HP_PER_EFFECT = 12;

/** 심법이 이 레벨에 이르면 검법과 비무가 열린다 */
export const SWORD_UNLOCK_LEVEL = 25;

// ---------------------------------------------------------------- 호흡 가속

/** 한 번 누르면 이어지는 시간(초) */
export const BREATH_DURATION = 30;
/** 호흡 가속 중의 내공 생산 배수 */
export const BREATH_MULT = 2;

// ---------------------------------------------------------------- 경지

export const REALM_NAMES = ['삼류', '이류', '일류', '절정', '초절정', '화경', '현경', '생사경'];
export const SUBSTAGE_NAMES = ['초입', '숙련', '대성'];

/** 지금까지 만든 소단계의 수. 단계 번호는 0(삼류 초입)부터 23(생사경 대성)까지다 */
export const STAGE_COUNT = REALM_NAMES.length * SUBSTAGE_NAMES.length;

/** 소단계 하나를 오를 때마다 전체 배수가 이만큼 곱해진다 */
export const STAGE_MULT = 2;

/** 삼류 초입에서 숙련으로 오르는 데 드는 내공 */
export const BREAK_QI_BASE = 12_000;
/** 소단계마다 필요한 내공이 늘어나는 비율 */
export const BREAK_QI_GROWTH = 2.6;
/** 이 단계부터는 필요한 내공이 더 가파르게 는다. 배수를 주는 기능이 늘어나기 때문이다 */
export const BREAK_QI_LATE_FROM = 8;
export const BREAK_QI_GROWTH_LATE = 6;
/** 이 단계(절정 대성)를 지나면 한 생으로는 넘기 어려운 벽이 된다. 환골탈태로 얻는 근골을 전제로 한다 */
export const BREAK_QI_PEAK_FROM = 11;
export const BREAK_QI_GROWTH_PEAK = 5000;
/**
 * 이 단계(초절정 숙련)를 지나면 벽이 다시 낮아진다.
 * 경맥을 다 뚫은 뒤로는 한 생 안에서 내공 생산을 불릴 수단이 줄어서, 같은 5,000배가 훨씬 높은 벽이 된다.
 */
export const BREAK_QI_GRAND_FROM = 13;
export const BREAK_QI_GROWTH_GRAND = 100;
/** 화경 숙련을 지나면 벽을 한 번 더 낮춘다. 근골 말고는 내공 생산을 불릴 수단이 거의 남지 않는다 */
export const BREAK_QI_GROWTH_FINE = 30;
/** 현경의 벽. 문파 대전의 조공과 비동 심층의 영천수가 근골을 거든다 */
export const BREAK_QI_GROWTH_PROFOUND = 200;
/** 현경 숙련에서 대성으로 가는 벽은 더 높다. 마지막 유물과 자동화가 그 무렵에 들어온다 */
export const BREAK_QI_GROWTH_PROFOUND_LAST = 500;
/**
 * 생사경의 벽 셋. 첫 벽은 남은 맞수와 영천수로, 둘째는 생사현관으로 넘고, 셋째는 근골만으로 넘는다.
 * 400레벨 뒤로 50레벨마다 초식의 성이 올라 심법이 이 구간에서 두세 번 두 배가 된다.
 * 그만큼 벽을 높였다(성이 오르기 전에는 200, 200, 20이었다). 걸리는 시간은 그때와 같게 맞췄다.
 */
export const BREAK_QI_GROWTH_LIFEDEATH = [600, 1000, 30];

/**
 * 각 단계를 떠나는 데 드는 내공이 앞 단계의 몇 배인가. 위의 값들을 단계 순서대로 늘어놓은 표다.
 * 0번이 삼류 초입에서 숙련으로 가는 비용에 대한 삼류 숙련의 배수다.
 */
export const BREAK_QI_STEPS: number[] = [
  ...Array<number>(BREAK_QI_LATE_FROM).fill(BREAK_QI_GROWTH),
  ...Array<number>(BREAK_QI_PEAK_FROM - BREAK_QI_LATE_FROM).fill(BREAK_QI_GROWTH_LATE),
  ...Array<number>(BREAK_QI_GRAND_FROM - BREAK_QI_PEAK_FROM).fill(BREAK_QI_GROWTH_PEAK),
  BREAK_QI_GROWTH_GRAND,
  BREAK_QI_GROWTH_GRAND,
  BREAK_QI_GROWTH_FINE,
  BREAK_QI_GROWTH_PROFOUND,
  BREAK_QI_GROWTH_PROFOUND,
  BREAK_QI_GROWTH_PROFOUND_LAST,
  ...BREAK_QI_GROWTH_LIFEDEATH,
];

/** 각 단계를 떠나 다음 단계로 오르는 데 필요한 명성. 그 수만큼의 상대를 처음 꺾었을 때 쌓이는 명성과 같다 */
export const BREAK_RANK_TARGET = [3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55, 59, 63, 67, 71, 75, 79, 83, 87, 91];

/** 신법이 열리는 단계(삼류 숙련) */
export const STAGE_FOOTWORK = 1;
/** 호체공이 열리는 단계(삼류 대성) */
export const STAGE_BODYGUARD = 2;
/** 비무 자동 진행이 열리는 단계(이류 초입) */
export const STAGE_AUTO_DUEL = 3;
/** 기연이 열리는 단계(이류 숙련) */
export const STAGE_FORTUNE = 4;
/** 첫 제자가 찾아오고 은자와 대리 강화가 열리는 단계(일류 초입) */
export const STAGE_SECT = 6;
/** 대장간이 서고 병기를 벼릴 수 있게 되는 단계(일류 숙련) */
export const STAGE_WEAPON = 7;
/** 약방과 연무장이 서는 단계(일류 대성) */
export const STAGE_HALLS = 8;
/** 경맥 타통이 열리는 단계(절정 초입) */
export const STAGE_MERIDIAN = 9;
/** 표국이 서는 단계(절정 숙련) */
export const STAGE_ESCORT = 10;
/** 환골탈태가 열리는 단계(초절정 초입) */
export const STAGE_REBIRTH = 12;
/** 장경각이 서는 단계(초절정 숙련) */
export const STAGE_LIBRARY = 13;
/** 폐관실이 서는 단계(초절정 대성) */
export const STAGE_SECLUSION = 14;
/** 비동 탐험이 열리는 단계(화경 초입) */
export const STAGE_CAVE = 15;
/** 절초가 열리는 단계(화경 숙련) */
export const STAGE_ULTIMATE = 16;
/** 무림대회가 열리는 단계(화경 대성) */
export const STAGE_TOURNAMENT = 17;
/** 문파 대전이 열리는 단계(현경 초입) */
export const STAGE_WAR = 18;
/** 자동 돌파와 자동 탐험이 열리는 단계(현경 숙련) */
export const STAGE_AUTOMATION = 19;
/** 자동 출정이 열리는 단계(현경 대성) */
export const STAGE_AUTO_WAR = 20;
/** 생사현관과 경맥 자동 타통이 열리는 단계(생사경 초입) */
export const STAGE_DEATH_GATE = 21;
/** 무림대회 자동 출전이 열리는 단계(생사경 숙련) */
export const STAGE_AUTO_TOUR = 22;
/** 천하오절이 나타나는 단계(생사경 대성). 다섯을 다 꺾으면 천하제일이다 */
export const STAGE_FINAL_FIVE = 23;
/** 무협편의 마지막 단계(생사경 대성) */
export const STAGE_LAST = STAGE_COUNT - 1;

// ---------------------------------------------------------------- 비무

export type FoeKind = 'tough' | 'fast' | 'heavy';

export interface FoeKindDef {
  label: string;
  /** 체력 배수 */
  hp: number;
  /** 한 번 때릴 때의 피해 배수 */
  atk: number;
  /** 초당 공격 횟수 */
  spd: number;
}

/**
 * 상대의 유형. 단단한 상대, 빠른 상대, 한 방이 강한 상대가 번갈아 나온다.
 * 세 유형 모두 체력 × 공격 × 속도가 1에 가깝게 맞춰져 있다.
 */
export const FOE_KINDS: Record<FoeKind, FoeKindDef> = {
  tough: { label: '단단하다', hp: 1.5, atk: 0.85, spd: 0.8 },
  fast: { label: '빠르다', hp: 0.8, atk: 0.7, spd: 1.8 },
  heavy: { label: '한 방이 세다', hp: 0.8, atk: 2.1, spd: 0.6 },
};
export const FOE_KIND_ORDER: FoeKind[] = ['tough', 'fast', 'heavy'];

/**
 * 강호 서열 6위 아래 상대의 칭호. 그림이 체형마다 세 단계라 칭호도 체형과 단계를 따른다.
 * 앞에서부터 서열의 아래쪽, 가운데, 위쪽이다. 위쪽의 권사와 검객은 천하오절의 권황과 검신으로 이어진다.
 */
export const FOE_TITLES: Record<FoeKind, string[]> = {
  tough: ['산적', '표사', '권사'],
  fast: ['낭인', '살수', '검객'],
  heavy: ['도객', '창수', '협객'],
};
/**
 * 상대의 그림과 칭호가 바뀌는 경지. 이 번호의 경지부터 다음 단계다.
 * 강호는 절정과 현경에서, 선계는 원영과 대승에서 바뀐다. 선계는 주인공의 옷이 바뀌는 때와 같다.
 */
export const FOE_TIER_REALMS = [3, 6];
export const IMMORTAL_FOE_TIER_REALMS = [3, 6];

/** 강호 서열의 가장 아래 순위 */
export const RANK_BOTTOM = 100;


/**
 * 경지별 기준 무공 레벨. 그 소단계를 마칠 무렵에 기대하는 전투 무공의 레벨이다.
 * 상대의 능력치는 이 기준 성장에 맞춰 만든다. 벽을 옮기려면 이 표를 고친다.
 * weapon은 그 무렵에 들고 있으리라 기대하는 병기의 등급이다.
 */
export const REFERENCE_LEVELS: { swordArt: number; footwork: number; bodyGuard: number; weapon?: number }[] = [
  { swordArt: 10, footwork: 0, bodyGuard: 0 },
  { swordArt: 18, footwork: 18, bodyGuard: 0 },
  { swordArt: 24, footwork: 24, bodyGuard: 20 },
  { swordArt: 32, footwork: 32, bodyGuard: 30 },
  { swordArt: 40, footwork: 40, bodyGuard: 39 },
  { swordArt: 48, footwork: 48, bodyGuard: 48 },
  { swordArt: 56, footwork: 56, bodyGuard: 56 },
  { swordArt: 64, footwork: 64, bodyGuard: 64, weapon: 1 },
  { swordArt: 72, footwork: 72, bodyGuard: 72, weapon: 2 },
  { swordArt: 84, footwork: 84, bodyGuard: 84, weapon: 2 },
  { swordArt: 96, footwork: 96, bodyGuard: 96, weapon: 3 },
  { swordArt: 106, footwork: 106, bodyGuard: 106, weapon: 3 },
  { swordArt: 135, footwork: 135, bodyGuard: 135, weapon: 3 },
  { swordArt: 185, footwork: 185, bodyGuard: 185, weapon: 3 },
  { swordArt: 210, footwork: 210, bodyGuard: 210, weapon: 3 },
  { swordArt: 235, footwork: 235, bodyGuard: 235, weapon: 3 },
  { swordArt: 265, footwork: 265, bodyGuard: 265, weapon: 3 },
  { swordArt: 290, footwork: 290, bodyGuard: 290, weapon: 3 },
  { swordArt: 325, footwork: 325, bodyGuard: 325, weapon: 3 },
  { swordArt: 362, footwork: 362, bodyGuard: 362, weapon: 3 },
  { swordArt: 405, footwork: 405, bodyGuard: 405, weapon: 3 },
  { swordArt: 446, footwork: 446, bodyGuard: 446, weapon: 3 },
  { swordArt: 482, footwork: 482, bodyGuard: 482, weapon: 3 },
  { swordArt: 503, footwork: 503, bodyGuard: 503, weapon: 3 },
];

/** 한 소단계에 배정된 상대의 수 */
export const FOES_PER_STAGE = 4;
/** 소단계에 배정된 상대의 수. 삼류 초입에는 세 명뿐이라 하나 적다 */
export const LADDER_FOE_COUNT = STAGE_COUNT * FOES_PER_STAGE - 1;
/**
 * 천하오절. 서열 5위부터 1위까지의 다섯이다. 생사경 대성에 올라야 도전할 수 있고,
 * 마지막 소단계의 기준 성장보다 한 명마다 이만큼씩 강하다.
 */
export const FINAL_FOE_TITLES = ['도왕', '창성', '권황', '마존', '검신'];
export const FINAL_FOE_GROWTH = 1.5;
/** 강호 서열의 상대 전부. 서열 100위부터 1위까지 백 명이다 */
export const FOE_COUNT = LADDER_FOE_COUNT + FINAL_FOE_TITLES.length;
/** 같은 소단계 안에서 상대가 차례로 강해지는 정도. 마지막 상대가 기준 성장과 맞먹는다 */
export const FOE_STEP_WEIGHTS = [0.55, 0.7, 0.85, 1.0];
/** 기준 성장의 주인공이 소단계의 마지막 상대를 쓰러뜨리는 데 걸리는 시간(초) */
export const FOE_TIME_TO_KILL = 5;
/** 기준 성장의 주인공이 소단계의 마지막 상대에게 쓰러지는 데 걸리는 시간(초) */
export const FOE_TIME_TO_DIE = 6.5;

/** 비무 한 판의 제한 시간(초). 넘기면 진 것으로 본다 */
export const DUEL_TIME_LIMIT = 20;
/** 비무와 비무 사이에 쉬는 시간(초) */
export const DUEL_REST = 1.5;

/** 첫 상대를 처음 꺾었을 때의 명성 */
export const FAME_BASE = 10;
/** 서열이 한 칸 오를 때마다 명성이 늘어나는 비율 */
export const FAME_GROWTH = 1.35;
/** 이미 꺾은 상대를 다시 이겼을 때 받는 명성의 비율 */
export const FAME_REPEAT_RATIO = 0.02;

// ---------------------------------------------------------------- 기연

/** 기연이 다시 나타나기까지의 시간(초). 이 범위 안에서 정해진다 */
export const FORTUNE_INTERVAL_MIN = 100;
export const FORTUNE_INTERVAL_MAX = 200;
/** 처음 열렸을 때 첫 기연이 나타나기까지의 시간(초) */
export const FORTUNE_FIRST_DELAY = 15;
/** 기연이 화면에 머무는 시간(초) */
export const FORTUNE_STAY = 20;
/** 기연을 잡으면 받는 내공. 지금 생산량의 몇 초치인가 */
export const FORTUNE_REWARD_SECONDS = 45;
/** 희귀 기연(奇)이 등장할 확률. 첫 기연 이후부터 판정한다 */
export const FORTUNE_RARE_CHANCE = 0.15;
/** 희귀 기연(奇)을 잡았을 때 내공/영력 보상에 곱하는 배수 */
export const FORTUNE_RARE_REWARD_MULT = 2;
/** 희귀 기연(奇)의 수련 가속 지속 시간(초) */
export const FORTUNE_BOOST_DURATION = 60;
/** 희귀 기연(奇) 수련 가속 중 내공/영력 생산 배수 */
export const FORTUNE_BOOST_MULT = 1.5;

// ---------------------------------------------------------------- 업적과 강호 화첩

/** 업적 하나를 수령할 때마다 내공·영력 생산에 더하는 비율(합연산) */
export const ACHIEVEMENT_BONUS = 0.02;
/** 업적 '무림대회 연승'이 바라는 연승의 수 */
export const TOUR_FEAT_WINS = 10;
/** 강호 화첩(도감) 수집 이정표(점수) */
export const CODEX_TIERS = [10, 20, 30, 40, 48] as const;
/** 강호 화첩 이정표 하나를 수령할 때마다 내공·영력 생산에 더하는 비율(합연산) */
export const CODEX_TIER_BONUS = 0.05;

// ---------------------------------------------------------------- 문파

export interface DiscipleTierDef {
  name: string;
  /** 첫 한 명을 들이는 데 드는 은자의 기준값 */
  baseCost: number;
  /** 한 명이 초당 벌어 오는 은자 */
  income: number;
  /** 한 명이 문파 배수에 더하는 값 */
  bonus: number;
  /** 한 명이 문파 전력에 더하는 값. 문파 대전에서 쓴다 */
  power: number;
  /** 바로 아래 계층의 제자가 이만큼 모이면 열린다 */
  unlockAt: number;
}

/** 제자의 네 계층. 계층마다 비용의 기준값이 12배다 */
export const DISCIPLE_TIERS: DiscipleTierDef[] = [
  { name: '삼대 제자', baseCost: 30, income: 1, bonus: 0.01, power: 1, unlockAt: 0 },
  { name: '이대 제자', baseCost: 360, income: 6, bonus: 0.03, power: 3, unlockAt: 10 },
  { name: '일대 제자', baseCost: 4_320, income: 30, bonus: 0.08, power: 10, unlockAt: 15 },
  { name: '장로', baseCost: 51_840, income: 150, bonus: 0.2, power: 30, unlockAt: 20 },
];
/** 같은 계층의 제자를 한 명 들일 때마다 비용이 늘어나는 비율 */
export const DISCIPLE_COST_GROWTH = 1.15;

/** 대리 강화가 무공을 살피는 간격(초) */
export const AUTO_UPGRADE_INTERVAL = 1;
/** 대리 강화는 비용이 가진 내공의 이 비율 이하인 무공만 올린다 */
export const AUTO_UPGRADE_QI_RATIO = 0.03;
/** 명성이 모자라 다음 상대를 못 이길 때는 전투 무공과 영수에 이 비율까지 허용한다 */
export const AUTO_UPGRADE_COMBAT_RATIO = 0.2;
/** 대리 강화가 한 번 살필 때 올리는 레벨의 상한. 환골탈태한 뒤에 빨리 따라잡게 해 준다 */
export const AUTO_UPGRADE_MAX_LEVELS = 10;

// ---------------------------------------------------------------- 병기

export interface WeaponDef {
  name: string;
  /** 공격력 배수 */
  mult: number;
  /** 이 등급으로 벼리는 데 드는 은자 */
  cost: number;
}

export const WEAPONS: WeaponDef[] = [
  { name: '목검', mult: 1, cost: 0 },
  { name: '철검', mult: 2, cost: 1_500 },
  { name: '명검', mult: 4, cost: 30_000 },
  { name: '신병', mult: 8, cost: 600_000 },
];

// ---------------------------------------------------------------- 전각

export type HallId = 'trainingGround' | 'escortAgency' | 'seclusionRoom';

export interface HallDef {
  id: HallId;
  name: string;
  role: string;
  /** 이 단계에 처음 오르면 선다 */
  stage: number;
  /** 첫 증축에 드는 은자 */
  baseCost: number;
  /** 레벨마다 비용이 늘어나는 비율 */
  costGrowth: number;
}

export const HALL_ORDER: HallId[] = ['trainingGround', 'escortAgency', 'seclusionRoom'];

export const HALLS: Record<HallId, HallDef> = {
  trainingGround: { id: 'trainingGround', name: '연무장', role: '제자의 수입', stage: STAGE_HALLS, baseCost: 5_000, costGrowth: 2.5 },
  escortAgency: { id: 'escortAgency', name: '표국', role: '은자 수입', stage: STAGE_ESCORT, baseCost: 20_000, costGrowth: 1.8 },
  seclusionRoom: { id: 'seclusionRoom', name: '폐관실', role: '폐관 수련', stage: STAGE_SECLUSION, baseCost: 2_000_000, costGrowth: 2 },
};

/** 연무장 한 레벨이 제자의 은자 수입에 더하는 비율 */
export const TRAINING_BONUS_PER_LEVEL = 0.25;
/** 표국 한 레벨이 벌어 오는 초당 은자 */
export const ESCORT_INCOME_PER_LEVEL = 600;

// ---------------------------------------------------------------- 약방

/** 영약 한 첩의 값(은자) */
export const ELIXIR_COST = 3_000;
/** 영약의 효과가 이어지는 시간(초) */
export const ELIXIR_DURATION = 600;
/** 영약을 먹은 동안의 내공 생산 배수 */
export const ELIXIR_MULT = 1.5;

// ---------------------------------------------------------------- 경맥

/** 기경팔맥. 이 순서대로 뚫는다. 임맥과 독맥이 마지막이다 */
export const MERIDIANS = ['대맥', '충맥', '음교맥', '양교맥', '음유맥', '양유맥', '임맥', '독맥'];
/** 첫 경맥을 뚫는 데 드는 내공 */
export const MERIDIAN_COST_BASE = 1e9;
/** 경맥 하나마다 비용이 늘어나는 비율 */
export const MERIDIAN_COST_GROWTH = 10;
/** 경맥 하나가 내공 생산에 곱하는 배수 */
export const MERIDIAN_MULT = 1.5;
/** 생사현관. 기경팔맥을 다 뚫은 뒤에 뚫는 아홉째 자리다. 생사경에 올라야 보인다 */
export const DEATH_GATE_NAME = '생사현관';
/** 생사현관이 내공 생산에 곱하는 배수 */
export const DEATH_GATE_MULT = 4;

// ---------------------------------------------------------------- 환골탈태

/**
 * 근골 하나에 해당하는 내공. 근골은 지금까지의 모든 생에 쌓은 내공을 이 값으로 나눈 것의 제곱근이다.
 * 제곱근이라서 같은 자리에서 거듭 환골탈태하면 얻는 것이 줄어든다.
 */
export const BONE_QI_UNIT = 2e8;
/** 근골 하나가 내공 생산에 더하는 비율 */
export const BONE_BONUS = 0.1;

// ---------------------------------------------------------------- 장경각

export interface ManualDef {
  /** 비급의 이름. 해독하면 그 무공의 이름이 된다 */
  name: string;
  skill: SkillId;
  /** 해독하면 그 무공의 효과에 곱해지는 배수 */
  mult: number;
  /** 해독에 걸리는 시간(초) */
  seconds: number;
  /** 해독을 시작하는 데 드는 은자 */
  cost: number;
}

/** 비급. 이 순서대로 하나씩 해독한다. 해독한 비급은 환골탈태해도 남는다 */
export const MANUALS: ManualDef[] = [
  { name: '청풍심법', skill: 'mentalArt', mult: 2, seconds: 600, cost: 300_000 },
  { name: '낙화검법', skill: 'swordArt', mult: 1.5, seconds: 1_200, cost: 600_000 },
  { name: '유운보', skill: 'footwork', mult: 1.5, seconds: 1_800, cost: 1_200_000 },
  { name: '철포삼', skill: 'bodyGuard', mult: 1.5, seconds: 2_700, cost: 2_400_000 },
  { name: '현천심공', skill: 'mentalArt', mult: 2, seconds: 3_600, cost: 5_000_000 },
  { name: '무영검', skill: 'swordArt', mult: 1.5, seconds: 5_400, cost: 10_000_000 },
  { name: '답설무흔', skill: 'footwork', mult: 1.5, seconds: 7_200, cost: 20_000_000 },
  { name: '금강불괴', skill: 'bodyGuard', mult: 1.5, seconds: 10_800, cost: 40_000_000 },
];

// ---------------------------------------------------------------- 폐관 수련

/**
 * 자리를 비운 시간 가운데 이만큼(초)은 틱으로 똑같이 돌린다. 깊은 폐관에 들기 전까지다.
 * 그 뒤는 구간으로 나눠 셈한다. 틱으로 돌리면 한 시간에 반 초쯤 걸려서 길게 두지 않는다.
 */
export const SECLUSION_SIM_LIMIT = 600;
/**
 * 그 뒤의 시간은 이만큼의 구간으로 나눠 셈한다. 구간마다 생산량에 시간을 곱해 더하고,
 * 그사이에 살 수 있게 된 무공과 넘을 수 있게 된 상대, 경지를 반영한다.
 */
export const SECLUSION_SEGMENTS = 240;
/** 구간 하나의 가장 짧은 길이(초). 짧은 폐관을 지나치게 잘게 나누지 않는다 */
export const SECLUSION_SEGMENT_MIN = 10;
/** 폐관이 이 시간(초)을 넘기면 깊은 폐관이 된다. 폐관실의 덤은 그 뒤의 시간에 붙는다 */
export const SECLUSION_DEEP_AFTER = 600;
/** 깊은 폐관에서 돌아온 뒤 다음 비무까지 쉬는 시간(초). 주인공이 폐관실에서 걸어 나와 자리에 서는 장면의 길이다 */
export const SECLUSION_RETURN_REST = 2.4;
/** 폐관실 한 레벨이 깊은 폐관의 내공에 더하는 비율 */
export const SECLUSION_BONUS_PER_LEVEL = 0.25;

// ---------------------------------------------------------------- 비동 탐험

/** 유물이 올려 주는 것 */
export type RelicKind = 'qi' | 'silver' | 'elixirTime' | 'bone' | SkillId;

export interface RelicDef {
  name: string;
  /** 무엇을 올리는가 */
  kind: RelicKind;
  mult: number;
  /** 그 층을 탐험하는 데 걸리는 시간(초) */
  seconds: number;
  /** 탐험대를 보내려면 제자가 이만큼 있어야 한다 */
  disciples: number;
}

/**
 * 비동의 층과 그 층에서 나오는 유물. 얕은 층부터 차례로 탐험한다.
 * 탐험은 은자가 들지 않는 대신 문파가 그만큼 커야 보낼 수 있다. 유물은 환골탈태해도 남는다.
 */
export const RELICS: RelicDef[] = [
  { name: '야명주', kind: 'silver', mult: 2, seconds: 300, disciples: 200 },
  { name: '옥돌 방석', kind: 'qi', mult: 2, seconds: 600, disciples: 225 },
  { name: '청동 향로', kind: 'elixirTime', mult: 2, seconds: 1_200, disciples: 250 },
  { name: '현철 숫돌', kind: 'swordArt', mult: 1.5, seconds: 1_800, disciples: 275 },
  { name: '용골 조각', kind: 'bone', mult: 1.5, seconds: 2_700, disciples: 300 },
  { name: '금사 배자', kind: 'bodyGuard', mult: 1.5, seconds: 3_600, disciples: 325 },
  { name: '풍령', kind: 'footwork', mult: 1.5, seconds: 5_400, disciples: 350 },
  { name: '천년 영지', kind: 'qi', mult: 3, seconds: 7_200, disciples: 375 },
];

/**
 * 비동 심층. 층을 모두 탐험한 뒤로는 맨 아래의 영천에서 영천수를 길어 온다.
 * 몇 번이든 되풀이할 수 있고, 필요한 제자의 수는 마지막 층과 같다.
 */
export const DEEP_CAVE_SECONDS = 1_800;
/** 영천수 한 병이 내공 생산에 더하는 비율. 곱하지 않고 더한다 */
export const DEEP_CAVE_BONUS = 0.03;

// ---------------------------------------------------------------- 절초

/** 절초 한 번이 주는 피해. 지금의 공격으로 이만큼(초) 때린 것과 같다 */
export const ULT_SECONDS = 4;
/** 절초를 다시 쓰기까지의 시간(초) */
export const ULT_COOLDOWN = 30;
/** 자동 발동은 이 시간(초) 안에 쓰러질 상대에게는 절초를 아낀다 */
export const ULT_SPARE_SECONDS = 1;

// ---------------------------------------------------------------- 무림대회

/**
 * 강호 서열의 상대가 다 나온 뒤로는 판마다 상대가 이만큼씩 강해진다.
 * 대회는 서열 100위부터 차례로 나오고, 그 뒤로는 끝없이 이어진다.
 */
export const TOUR_GROWTH = 1.25;
/** 대회가 끝난 뒤 다시 나설 수 있기까지의 시간(초) */
export const TOUR_COOLDOWN = 600;
/** 상금. 이긴 판마다 지금 은자 수입의 이만큼(초)을 받는다 */
export const TOUR_PRIZE_SECONDS = 6;
/** 최고 기록 한 판마다 내공 생산에 곱해지는 배수 */
export const TOUR_RECORD_MULT = 1.02;

// ---------------------------------------------------------------- 문파 대전

export interface RivalDef {
  name: string;
  /** 병력. 우리 문파의 전력이 초마다 이만큼씩 깎는다 */
  strength: number;
}

/** 무림대회의 최고 기록 한 판이 문파 전력에 더하는 비율. 장문인의 위명이다 */
export const WAR_RENOWN_PER_WIN = 0.04;
/** 맞수 문파 하나를 복속시킬 때마다 은자 수입에 곱해지는 배수. 조공이다 */
export const WAR_SILVER_MULT = 2;
/** 맞수 문파 하나를 복속시킬 때마다 내공 생산에 곱해지는 배수 */
export const WAR_QI_MULT = 1.5;
/** 첫 맞수의 병력 */
export const RIVAL_STRENGTH_BASE = 60_000_000;
/** 맞수마다 병력이 늘어나는 비율 */
export const RIVAL_STRENGTH_GROWTH = 1.6;
const RIVAL_NAMES = ['흑풍채', '청사방', '철기보', '혈랑곡', '만독문', '귀검장', '흑살문', '사혼궁', '혈교', '천마교'];

/** 맞수 문파. 정해진 차례로 하나씩 공략한다 */
export const RIVALS: RivalDef[] = RIVAL_NAMES.map((name, i) => ({
  name,
  strength: Math.round(RIVAL_STRENGTH_BASE * RIVAL_STRENGTH_GROWTH ** i),
}));

// ---------------------------------------------------------------- 선협편

/**
 * 선계의 경지. 하계의 경지에 이어서 센다. 연기 초입이 스물넷째 소단계다.
 * 이름은 아홉을 다 적어 두지만 지금 오를 수 있는 것은 IMMORTAL_STAGE_END까지다.
 */
export const IMMORTAL_REALM_NAMES = ['연기', '축기', '금단', '원영', '화신', '합체', '대승', '도겁', '진선'];
/** 연기 초입 */
export const IMMORTAL_STAGE = STAGE_COUNT;
/** 선계의 마지막 소단계. 진선 대성이다. 여기서는 더 돌파하지 못한다 */
export const IMMORTAL_STAGE_END = IMMORTAL_STAGE + 26;
/** 연기 숙련. 오행 영맥 정화가 열린다 */
export const STAGE_SPIRIT_VEIN = IMMORTAL_STAGE + 1;
/** 축기 초입. 법보가 열린다 */
export const STAGE_ARTIFACT = IMMORTAL_STAGE + 3;
/** 축기 숙련. 법보 연마가 열린다 */
export const STAGE_ARTIFACT_REFINE = IMMORTAL_STAGE + 4;
/** 금단 초입. 연단로가 열린다 */
export const STAGE_FURNACE = IMMORTAL_STAGE + 6;
/** 원영 초입. 영수가 곁에 온다 */
export const STAGE_BEAST = IMMORTAL_STAGE + 9;
/** 화신 초입. 분신이 하계 문파를 맡는다 */
export const STAGE_AVATAR = IMMORTAL_STAGE + 12;
/** 합체 초입. 하계에 분파를 세운다 */
export const STAGE_BRANCH = IMMORTAL_STAGE + 15;
/** 대승 초입. 천겁이 보이고 호신 법보를 벼릴 수 있다 */
export const STAGE_KALPA = IMMORTAL_STAGE + 18;
/** 대승 숙련. 인뢰 세례가 열린다 */
export const STAGE_LIGHTNING_TEMPER = IMMORTAL_STAGE + 19;
/** 도겁 초입. 천겁을 넘는 경지다. 천겁의 세기를 이 소단계의 기준 성장에 맞춘다 */
export const STAGE_TRIBULATION = IMMORTAL_STAGE + 21;
/** 진선 초입. 천겁을 저절로 넘게 켜 둘 수 있다 */
export const STAGE_TRUE = IMMORTAL_STAGE + 24;
/** 금제 수련이 열리는 소단계. 진선 숙련이다 */
export const STAGE_SEAL = IMMORTAL_STAGE + 25;

/** 선계에서 처음 돌파(연기 초입에서 숙련으로)하는 데 드는 영력 */
export const IMMORTAL_BREAK_QI_BASE = 4_000_000;
/**
 * 그 뒤로 소단계마다 영력이 늘어나는 비율. 연기의 둘, 그 뒤로 축기부터 대승까지 경지마다 셋이다.
 * 연기 숙련에서 오행 영맥이 열려 다섯 줄기를 정화하며 축기 초입으로 넘어가고,
 * 축기 구간은 법보와 축기 숙련의 법보 연마(×3.05)로 돌파하며 금단 초입의 벽이 그 배수를 흡수해 이후 리듬을 잇는다.
 * 합체 대성의 4.5배는 태청결이 200레벨의 초식을 깨쳐 영력 생산이 두 배가 되는 자리라서 높다.
 * 대승 구간은 호심경과 대승 숙련의 인뢰 세례(×3.05)로 돌파하며 도겁 초입의 벽이 그 배수를 흡수해 이후 리듬을 잇는다.
 */
export const IMMORTAL_BREAK_QI_STEPS = [10, 10, 8.5, 4, 4, 19, 3.5, 3, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2.6, 4.5, 2.4, 1.05, 2.2, 2.6, 140, 5, 5, 4, 4];

/**
 * 선방. 선계의 서열이다. 백팔 위에서 시작한다. 상대의 번호는 강호 서열의 백 명에 이어서 센다.
 * 소단계마다 네 명이고, 연기부터 진선까지 스물일곱 소단계에 백여덟 명이 있다. 진선 대성의 마지막이 선방 1위다.
 */
export const IMMORTAL_FOE = FOE_COUNT;
export const IMMORTAL_RANK_BOTTOM = 108;
export const IMMORTAL_FOE_COUNT = (IMMORTAL_STAGE_END - IMMORTAL_STAGE + 1) * FOES_PER_STAGE;
/**
 * 선방의 상대. 요수와 선인이다. 그림이 체형마다 하나씩이라 부르는 이름도 체형을 따른다.
 * 버티는 쪽이 야차, 날랜 쪽이 요호, 한 방이 무거운 쪽이 귀선이다.
 */
export const IMMORTAL_FOE_TITLES: Record<FoeKind, string> = { tough: '야차', fast: '요호', heavy: '귀선' };
/** 경지가 오를수록 오래 묵은 것이 나온다. 연기에는 붙이지 않는다. 정하지 않은 경지는 마지막 것을 쓴다 */
export const IMMORTAL_FOE_AGES = ['', '백 년', '천 년', '만 년', '십만 년', '백만 년', '천만 년', '억 년', '태고'];
/**
 * 선계의 소단계마다 기준 성장의 주인공이 갖는 공법 레벨과 공격 법보의 수. 선방의 상대는 여기에 맞춘다.
 * 법보는 능동 봇이 그 소단계에 들어설 때 가진 수로 셈한다. 축기 초입의 상대는 법보 없이도 꺾을 수 있다.
 * 금단 초입의 100레벨은 공법의 넷째 초식을 깨쳐야 닿는 세기다.
 * 영수는 원영 숙련부터 셈한다. 원영 초입의 상대는 영수 없이도 꺾을 수 있다.
 * 호신 법보는 대승 대성에서 셈한다. 그 소단계의 상대가 두 배로 세게 때린다.
 */
export const IMMORTAL_REFERENCE_LEVELS: {
  swordArt: number;
  footwork: number;
  bodyGuard: number;
  artifacts?: number;
  /** 영수를 검법과 같은 레벨로 기른 것으로 셈하는가 */
  beast?: boolean;
  /** 호신 법보를 벼린 것으로 셈하는가 */
  guard?: boolean;
}[] = [
  { swordArt: 36, footwork: 36, bodyGuard: 36 },
  { swordArt: 50, footwork: 50, bodyGuard: 50 },
  { swordArt: 62, footwork: 62, bodyGuard: 62 },
  { swordArt: 76, footwork: 76, bodyGuard: 76 },
  { swordArt: 84, footwork: 84, bodyGuard: 84, artifacts: 1 },
  { swordArt: 95, footwork: 95, bodyGuard: 95, artifacts: 2 },
  { swordArt: 100, footwork: 100, bodyGuard: 100, artifacts: 2 },
  { swordArt: 108, footwork: 108, bodyGuard: 108, artifacts: 2 },
  { swordArt: 116, footwork: 116, bodyGuard: 116, artifacts: 3 },
  { swordArt: 122, footwork: 122, bodyGuard: 122, artifacts: 3 },
  { swordArt: 129, footwork: 129, bodyGuard: 129, artifacts: 3, beast: true },
  { swordArt: 136, footwork: 136, bodyGuard: 136, artifacts: 3, beast: true },
  { swordArt: 142, footwork: 142, bodyGuard: 142, artifacts: 3, beast: true },
  { swordArt: 149, footwork: 149, bodyGuard: 149, artifacts: 3, beast: true },
  { swordArt: 155, footwork: 155, bodyGuard: 155, artifacts: 3, beast: true },
  { swordArt: 163, footwork: 163, bodyGuard: 163, artifacts: 3, beast: true },
  { swordArt: 173, footwork: 173, bodyGuard: 173, artifacts: 3, beast: true },
  { swordArt: 180, footwork: 180, bodyGuard: 180, artifacts: 3, beast: true },
  { swordArt: 186, footwork: 186, bodyGuard: 186, artifacts: 3, beast: true },
  { swordArt: 192, footwork: 192, bodyGuard: 192, artifacts: 3, beast: true },
  { swordArt: 198, footwork: 198, bodyGuard: 198, artifacts: 3, beast: true, guard: true },
  { swordArt: 210, footwork: 210, bodyGuard: 210, artifacts: 3, beast: true, guard: true },
  { swordArt: 220, footwork: 220, bodyGuard: 220, artifacts: 3, beast: true, guard: true },
  { swordArt: 230, footwork: 230, bodyGuard: 230, artifacts: 3, beast: true, guard: true },
  { swordArt: 240, footwork: 240, bodyGuard: 240, artifacts: 3, beast: true, guard: true },
  { swordArt: 250, footwork: 250, bodyGuard: 250, artifacts: 3, beast: true, guard: true },
  { swordArt: 268, footwork: 268, bodyGuard: 268, artifacts: 3, beast: true, guard: true },
];

/** 선계 공법의 이름. 하계의 무공 넷에 하나씩 대응한다 */
export const IMMORTAL_ARTS: Record<SkillId, string> = {
  mentalArt: '태청결',
  swordArt: '어검술',
  footwork: '둔술',
  bodyGuard: '금신결',
};
/** 선계 공법의 초식. 마일스톤마다 하나씩 깨친다 */
export const IMMORTAL_FORMS: Record<SkillId, string[]> = {
  mentalArt: ['인기입체', '주천운행', '영대청명', '삼청귀원', '자부통현', '태허합도'],
  swordArt: ['어검출초', '비검참요', '검광분영', '만검조종', '검기충소', '일검파천'],
  footwork: ['어풍이행', '토둔', '운둔', '뇌둔', '축지천리', '허공도'],
  bodyGuard: ['영기호체', '옥골빙기', '금강선체', '부동명왕', '만겁불마', '금신불괴'],
};

/** 영근 하나가 영력 생산에 더하는 비율 */
export const ROOT_MULT_PER = 0.2;
/** 향화로 영근을 처음 기르는 값과, 한 번 기를 때마다 값이 느는 비율 */
export const ROOT_COST_BASE = 2_000;
export const ROOT_COST_GROWTH = 1.5;
/**
 * 이만큼 기른 뒤로는 값이 느는 비율이 낮아진다. 연기 동안에는 꾸준히 기를 수 있고,
 * 그 뒤로는 몇 시간에 한 번씩 기를 수 있다. 법보를 다 벼린 뒤에 향화가 갈 곳이다.
 */
export const ROOT_COST_LATE_FROM = 12;
export const ROOT_COST_GROWTH_LATE = 1.15;
/** 향화. 1초에 제자 수 × (1 + 복속시킨 문파 수) ÷ 이 값만큼 올라온다 */
export const INCENSE_DIVISOR = 100;

/** 오행 영맥. 연기 숙련에 열리고 영력으로 정해진 차례대로 정화한다. 천겁을 넘겨도 남는다 */
export interface SpiritVeinDef {
  name: string;
  /** 인장에 새기는 한자 */
  glyph: string;
  /** 정화하는 데 드는 영력 */
  cost: number;
}
/** 오행 영맥 한 줄기가 영력 생산에 곱하는 배수. 다섯 줄기 모두 정화하면 약 3.71배다 */
export const SPIRIT_VEIN_MULT = 1.3;
export const SPIRIT_VEINS: SpiritVeinDef[] = [
  { name: '목맥', glyph: '木', cost: 2_500_000 },
  { name: '화맥', glyph: '火', cost: 9_000_000 },
  { name: '토맥', glyph: '土', cost: 30_000_000 },
  { name: '금맥', glyph: '金', cost: 100_000_000 },
  { name: '수맥', glyph: '水', cost: 280_000_000 },
];

/** 법보가 올려 주는 것. 공격이거나 영력 생산이다 */
export type ArtifactKind = 'atk' | 'qi';
export interface ArtifactDef {
  name: string;
  kind: ArtifactKind;
  mult: number;
  /** 벼리는 데 드는 향화 */
  cost: number;
}
/** 법보 한 점이 주는 배수. 다섯 점이 모두 같다 */
export const ARTIFACT_MULT = 2;
/**
 * 법보. 축기에 열리고 정해진 차례로 하나씩 벼린다. 공격과 영력 생산이 번갈아 온다.
 * 값은 향화다. 능동 봇이 축기 초입에 첫 점을, 금단 숙련~대성에 닿을 즈음 마지막 점을 벼리게 맞췄다.
 */
export const ARTIFACTS: ArtifactDef[] = [
  { name: '청홍검', kind: 'atk', mult: ARTIFACT_MULT, cost: 70_000 },
  { name: '취령주', kind: 'qi', mult: ARTIFACT_MULT, cost: 140_000 },
  { name: '파사인', kind: 'atk', mult: ARTIFACT_MULT, cost: 280_000 },
  { name: '혼원번', kind: 'qi', mult: ARTIFACT_MULT, cost: 550_000 },
  { name: '건곤권', kind: 'atk', mult: ARTIFACT_MULT, cost: 1_000_000 },
];
/** 법보 연마. 축기 숙련에 열리고 벼린 법보에 영력을 불어넣어 차례로 연마한다. 한 점마다 영력 생산이 1.25배가 되며 천겁을 넘겨도 남는다 */
export const ARTIFACT_REFINE_MULT = 1.25;
export const ARTIFACT_REFINE_COSTS = [2_500_000_000, 8_000_000_000, 30_000_000_000, 110_000_000_000, 450_000_000_000];

/** 연단로에서 단약 한 알을 굽는 데 걸리는 시간(초). 영천수 한 병이 든다 */
export const PILL_SECONDS = 3_600;
/** 단약 한 알이 영력 생산에 더하는 비율 */
export const PILL_BONUS = 0.05;

/** 영수. 원영에 오르면 곁에 온다. 다섯째 공법처럼 영력으로 기르고, 그 공격이 주인공의 공격에 더해진다 */
export const BEAST_NAME = '백호';
/** 영수를 1레벨에서 2레벨로 기르는 값. 그 뒤로는 공법과 같은 비율로 는다. 전투 공법과 같은 값이다 */
export const BEAST_BASE_COST = 1_300;

/** 분신이 하계 문파를 살피는 간격(초)과 한 번에 들이는 수의 한도 */
export const AVATAR_INTERVAL = 1;
export const AVATAR_MAX_BUYS = 10;

/**
 * 하계 분파. 합체에 오르면 하계의 문파가 분파를 세운다. 정해진 차례로 열 곳이다.
 * 문파 대전과 같은 셈이다. 문파 전력이 공사의 양을 초마다 깎고, 전력이 클수록 빨리 선다.
 */
export interface BranchDef {
  name: string;
  /** 공사의 양. 문파 전력이 초마다 이만큼씩 깎는다 */
  work: number;
}
/** 첫 분파의 공사량과, 한 곳마다 느는 비율 */
export const BRANCH_WORK_BASE = 1_800_000_000;
export const BRANCH_WORK_GROWTH = 1.2;
/** 분파 한 곳이 향화에 더하는 비율 */
export const BRANCH_INCENSE_BONUS = 0.5;
const BRANCH_NAMES = ['강남', '하북', '사천', '산동', '운남', '요동', '서역', '남해', '북해', '곤륜'];
export const BRANCHES: BranchDef[] = BRANCH_NAMES.map((name, i) => ({
  name: `${name} 분파`,
  work: Math.round(BRANCH_WORK_BASE * BRANCH_WORK_GROWTH ** i),
}));

/** 호신 법보. 대승에 오르면 벼릴 수 있다. 체력을 곱하고, 천겁과 인뢰 세례를 버티는 데 쓴다 */
export const GUARD = { name: '호심경', mult: 2, cost: 2_500_000 };

/**
 * 인뢰 세례. 대승 숙련에 열리고 체력이 버티는 천겁 번개를 영력을 들여 차례로 끌어내려 단련한다.
 * 다섯 단계이며 한 단계마다 영력 생산이 1.25배(모두 마치면 약 3.05배)가 되고 천겁을 넘겨도 남는다.
 */
export interface LightningTemperDef {
  name: string;
  /** 인장에 새기는 한자 */
  glyph: string;
  /** 체력이 버텨야 하는 천겁 번개의 줄기 수 */
  bolts: number;
  /** 끌어내리는 데 드는 영력 */
  cost: number;
}
export const LIGHTNING_TEMPER_MULT = 1.25;
export const LIGHTNING_TEMPERS: LightningTemperDef[] = [
  { name: '초뢰 세례', glyph: '初', bolts: 2, cost: 15_000_000_000_000_000 },
  { name: '삼뢰 세례', glyph: '三', bolts: 4, cost: 40_000_000_000_000_000 },
  { name: '오뢰 세례', glyph: '五', bolts: 6, cost: 95_000_000_000_000_000 },
  { name: '칠뢰 세례', glyph: '七', bolts: 7, cost: 210_000_000_000_000_000 },
  { name: '구뢰 세례', glyph: '九', bolts: 9, cost: 400_000_000_000_000_000 },
];

/** 천겁. 번개 아홉 줄기가 차례로 떨어진다. 뒤의 줄기일수록 세다 */
export const KALPA_BOLTS = 9;
/** 줄기마다 피해가 느는 비율 */
export const KALPA_BOLT_GROWTH = 1.25;
/** 첫 천겁의 아홉 줄기를 합친 피해. 도겁 초입의 기준 성장이 호신 법보를 갖췄을 때의 체력에 대한 비율이다 */
export const KALPA_HP_RATIO = 0.9;

/** 선골. 천겁을 넘겨 얻는다. 선계에서 쌓은 영력 ÷ 이 값의 제곱근이다. 근골과 같은 식이다 */
export const SBONE_QI_UNIT = 8e14;
/** 선골 하나가 영력 생산에 더하는 비율 */
export const SBONE_BONUS = 0.1;
/** 천겁을 저절로 넘게 켜 두면 선골 배수가 이만큼 늘 때 넘는다 */
export const AUTO_KALPA_RATIO = 2;

/** 금제가 봉하는 것. 선계에서 얻은 것 다섯 가운데 하나다 */
export type SealKind = 'root' | 'pill' | 'beast' | 'artifact' | 'sbone';

export interface SealDef {
  name: string;
  kind: SealKind;
  /** 걸려 있는 동안 듣지 않는 것 */
  rule: string;
}

/**
 * 금제 수련. 진선 숙련에 오르면 열린다. 정해진 차례로 다섯이다.
 * 선계에서 얻은 것 하나를 봉한 채로 천겁을 넘기고, 도겁 초입에 다시 오르면 풀리면서 넘긴 것이 된다.
 * 가벼운 것부터 무거운 것으로 놓았다. 마지막의 선골은 영력 생산의 수백 배를 내려놓는다.
 */
export const SEALS: SealDef[] = [
  { name: '봉수', kind: 'beast', rule: '영수가 싸우지 않는다' },
  { name: '봉보', kind: 'artifact', rule: '법보 다섯 점의 효력이 멎는다' },
  { name: '봉단', kind: 'pill', rule: '단약의 효력이 멎는다' },
  { name: '봉근', kind: 'root', rule: '영근의 효력이 멎는다' },
  { name: '봉골', kind: 'sbone', rule: '선골의 효력이 멎는다' },
];
/** 금제 하나를 넘길 때마다 영력 생산에 곱해지는 배수 */
export const SEAL_MULT = 2;
