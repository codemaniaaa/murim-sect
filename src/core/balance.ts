/**
 * 프로토타입의 수치 표.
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

/** 이 레벨에 닿을 때마다 무공의 효과가 2배가 된다 */
export const MILESTONES = [10, 25, 50, 100, 200, 400];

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

export const REALM_NAMES = ['삼류', '이류', '일류', '절정'];
export const SUBSTAGE_NAMES = ['초입', '숙련', '대성'];

/** 소단계의 총 개수. 단계 번호는 0(삼류 초입)부터 11(절정 대성)까지다 */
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

/** 각 단계를 떠나 다음 단계로 오르는 데 필요한 명성. 그 수만큼의 상대를 처음 꺾었을 때 쌓이는 명성과 같다 */
export const BREAK_RANK_TARGET = [3, 7, 11, 15, 19, 23, 27, 31, 35, 39, 43];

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
/** 지금까지 만든 마지막 단계(절정 대성) */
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

export const FOE_TITLES = ['산적', '낭인', '표사', '도객', '검객', '권사', '창수', '협객', '살수', '고수'];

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
];

/** 한 소단계에 배정된 상대의 수 */
export const FOES_PER_STAGE = 4;
/** 지금까지 만든 상대의 수. 삼류 초입에는 세 명뿐이라 하나 적다 */
export const FOE_COUNT = STAGE_COUNT * FOES_PER_STAGE - 1;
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

// ---------------------------------------------------------------- 문파

export interface DiscipleTierDef {
  name: string;
  /** 첫 한 명을 들이는 데 드는 은자의 기준값 */
  baseCost: number;
  /** 한 명이 초당 벌어 오는 은자 */
  income: number;
  /** 한 명이 문파 배수에 더하는 값 */
  bonus: number;
  /** 바로 아래 계층의 제자가 이만큼 모이면 열린다 */
  unlockAt: number;
}

/** 제자의 네 계층. 계층마다 비용의 기준값이 12배다 */
export const DISCIPLE_TIERS: DiscipleTierDef[] = [
  { name: '삼대 제자', baseCost: 30, income: 1, bonus: 0.01, unlockAt: 0 },
  { name: '이대 제자', baseCost: 360, income: 6, bonus: 0.03, unlockAt: 10 },
  { name: '일대 제자', baseCost: 4_320, income: 30, bonus: 0.08, unlockAt: 15 },
  { name: '장로', baseCost: 51_840, income: 150, bonus: 0.2, unlockAt: 20 },
];
/** 같은 계층의 제자를 한 명 들일 때마다 비용이 늘어나는 비율 */
export const DISCIPLE_COST_GROWTH = 1.15;

/** 대리 강화가 무공을 살피는 간격(초) */
export const AUTO_UPGRADE_INTERVAL = 1;
/** 대리 강화는 비용이 가진 내공의 이 비율 이하인 무공만 올린다 */
export const AUTO_UPGRADE_QI_RATIO = 0.01;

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

export type HallId = 'trainingGround' | 'escortAgency';

export interface HallDef {
  id: HallId;
  name: string;
  role: string;
  /** 첫 증축에 드는 은자 */
  baseCost: number;
  /** 레벨마다 비용이 늘어나는 비율 */
  costGrowth: number;
}

export const HALL_ORDER: HallId[] = ['trainingGround', 'escortAgency'];

export const HALLS: Record<HallId, HallDef> = {
  trainingGround: { id: 'trainingGround', name: '연무장', role: '제자의 수입', baseCost: 5_000, costGrowth: 2.5 },
  escortAgency: { id: 'escortAgency', name: '표국', role: '은자 수입', baseCost: 20_000, costGrowth: 1.8 },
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
