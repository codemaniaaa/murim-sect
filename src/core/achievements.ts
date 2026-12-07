/**
 * 업적과 강호 칭호.
 * 각 업적은 소규모 영구 배수와 장착 가능한 강호 칭호를 준다.
 * 기존 3판 저장에서 불러와도 이미 달성한 업적은 소급 판정으로 즉시 열린다.
 */
import * as B from './balance';
import type { GameState } from './game';

export type TitleTier = 'wood' | 'silver' | 'crimson' | 'jade' | 'imperial';

export interface AchievementDef {
  id: string;
  /** 업적 인장에 새길 한자 1자 */
  seal: string;
  name: string;
  /** 장착해 주인공 초상 띠에 걸 수 있는 강호 칭호 */
  title: string;
  /** 칭호 명패의 품계(입문 목패 → 중견 은패 → 강호 패자 주홍 금패 → 선계 청옥패 → 선계 지존 자금선패) */
  tier: TitleTier;
  desc: string;
  world: 'mortal' | 'immortal';
  check: (s: GameState) => boolean;
}

function sumDisciples(s: GameState): number {
  return s.disciples.reduce((sum, n) => sum + n, 0);
}

function sumForms(s: GameState): number {
  return B.SKILL_ORDER.reduce((sum, id) => sum + s.forms[id], 0);
}

/**
 * 등선으로 닫힌 하계의 수집을 선계에서 거두었는가. 선계의 문을 연 뒤다.
 * 등선하면 대장간과 새 해독, 무림대회가 닫힌다. 신병, 비급 8권, 대회 10연승 가운데 못다 한 것이 있으면
 * 그 업적과 화첩을 얻을 길이 영영 없었다(병기 한 등급만 빠뜨려도 화첩이 47/48점에서 멈췄다).
 * 선계의 문을 열면 그 수집의 보상만 이룬 것으로 친다. 병기의 등급, 해독한 권수, 대회의 기록은 실제 값 그대로 둔다.
 * 저장에 따로 적지 않고 상태에서 셈한다. 업적은 이름으로 한 번만 적히고 화첩의 단계는 수로 적혀서 두 번 받을 수 없다
 */
export function mortalRecalled(s: GameState): boolean {
  return s.ascended && s.trueAt > 0;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  // 무협편 (16)
  { id: 'first-break', seal: '門', name: '입문의 첫걸음', title: '초출강호', tier: 'wood', desc: '처음으로 경지를 돌파한다', world: 'mortal', check: (s) => s.peak >= 1 || s.ascended },
  { id: 'first-form', seal: '式', name: '초식 개안', title: '초식개안', tier: 'wood', desc: '무공 초식을 처음 깨친다', world: 'mortal', check: (s) => sumForms(s) >= 1 },
  { id: 'duel-first', seal: '劍', name: '첫 비무 승리', title: '강호신예', tier: 'wood', desc: '강호 서열에서 첫 승리를 거둔다', world: 'mortal', check: (s) => s.rank >= 1 || s.ascended },
  { id: 'fortune-first', seal: '緣', name: '하늘이 내린 인연', title: '유연지인', tier: 'wood', desc: '기연을 처음 잡는다', world: 'mortal', check: (s) => s.fortunesTaken >= 1 },
  { id: 'fortune-ten', seal: '奇', name: '기연의 총아', title: '기연총아', tier: 'silver', desc: '기연을 10번 잡는다', world: 'mortal', check: (s) => s.fortunesTaken >= 10 },
  { id: 'sect-open', seal: '宗', name: '개파조사의 길', title: '개파조사', tier: 'wood', desc: '첫 문파 제자를 들인다', world: 'mortal', check: (s) => sumDisciples(s) >= 1 },
  { id: 'sect-hundred', seal: '衆', name: '백인 문파', title: '백인문주', tier: 'silver', desc: '문파 제자 100명을 모은다', world: 'mortal', check: (s) => sumDisciples(s) >= 100 },
  { id: 'sect-five-hundred', seal: '盛', name: '오백 문도', title: '대문파주', tier: 'crimson', desc: '문파 제자 500명을 모은다', world: 'mortal', check: (s) => sumDisciples(s) >= 500 },
  { id: 'weapon-master', seal: '鍛', name: '명검의 주인', title: '명검주인', tier: 'silver', desc: '대장간 마지막 병기(신병)를 벼린다', world: 'mortal', check: (s) => s.weapon >= B.WEAPONS.length - 1 || mortalRecalled(s) },
  { id: 'meridian-all', seal: '脈', name: '기경팔맥 타통', title: '팔맥통달', tier: 'silver', desc: '경맥 8개를 모두 뚫는다', world: 'mortal', check: (s) => s.meridians >= B.MERIDIANS.length || s.ascended },
  { id: 'rebirth-first', seal: '骨', name: '환골탈태', title: '탈태환골', tier: 'silver', desc: '처음으로 환골탈태한다', world: 'mortal', check: (s) => s.rebirths >= 1 },
  { id: 'manual-all', seal: '書', name: '장경각 만권', title: '만권독파', tier: 'silver', desc: '비급 8권을 모두 해독한다', world: 'mortal', check: (s) => s.manuals >= B.MANUALS.length || mortalRecalled(s) },
  { id: 'relic-all', seal: '寶', name: '비동의 주인', title: '비동탐구', tier: 'silver', desc: '비동 유물 8점을 모두 찾는다', world: 'mortal', check: (s) => s.relics >= B.RELICS.length },
  { id: 'tour-ten', seal: '武', name: '무림대회 연승', title: '무림맹주', tier: 'crimson', desc: '무림대회에서 10연승 이상 거둔다', world: 'mortal', check: (s) => s.tourBest >= B.TOUR_FEAT_WINS || mortalRecalled(s) },
  { id: 'rival-all', seal: '覇', name: '강호 제패', title: '강호패주', tier: 'crimson', desc: '맞수 문파 10곳을 모두 복속시킨다', world: 'mortal', check: (s) => s.rivals >= B.RIVALS.length },
  { id: 'summit', seal: '天', name: '천하제일', title: '천하제일', tier: 'crimson', desc: '천하오절을 모두 꺾는다', world: 'mortal', check: (s) => s.summitAt > 0 || s.ascended },

  // 선협편 (10)
  { id: 'ascend', seal: '仙', name: '등선', title: '등선도인', tier: 'jade', desc: '선계에 오른다', world: 'immortal', check: (s) => s.ascended },
  { id: 'artifact-all', seal: '器', name: '오대 법보', title: '법보장인', tier: 'jade', desc: '선계 법보 5점을 모두 벼린다', world: 'immortal', check: (s) => s.artifacts >= B.ARTIFACTS.length },
  { id: 'pill-ten', seal: '丹', name: '연단 대사', title: '연단대사', tier: 'jade', desc: '선계 단약 10알을 굽는다', world: 'immortal', check: (s) => s.pills >= 10 },
  { id: 'beast-bond', seal: '虎', name: '영수의 벗', title: '백호지주', tier: 'jade', desc: '영수 백호와 동행한다', world: 'immortal', check: (s) => s.beast >= 1 },
  { id: 'branch-all', seal: '旗', name: '십방 분파', title: '십방선종', tier: 'jade', desc: '하계 분파 10곳을 모두 세운다', world: 'immortal', check: (s) => s.branches >= B.BRANCHES.length },
  { id: 'guard-forged', seal: '鏡', name: '호심경 완성', title: '만겁호신', tier: 'jade', desc: '호신 법보 호심경을 벼린다', world: 'immortal', check: (s) => s.guard },
  { id: 'kalpa-first', seal: '劫', name: '첫 천겁 돌파', title: '도겁선인', tier: 'imperial', desc: '천겁을 처음 넘긴다', world: 'immortal', check: (s) => s.kalpas >= 1 },
  { id: 'true-summit', seal: '眞', name: '선방 제일', title: '진선지존', tier: 'imperial', desc: '선방 1위를 꺾는다', world: 'immortal', check: (s) => s.trueAt > 0 },
  { id: 'seal-all', seal: '封', name: '오금제 완수', title: '금제초월', tier: 'imperial', desc: '금제 5개를 모두 넘긴다', world: 'immortal', check: (s) => s.seals >= B.SEALS.length },
  { id: 'forms-master', seal: '極', name: '무학의 극치', title: '무학극치', tier: 'imperial', desc: '무공·공법 초식을 통산 24개 깨친다', world: 'immortal', check: (s) => sumForms(s) >= 24 },
];

const BY_ID = new Map<string, AchievementDef>(ACHIEVEMENTS.map((a) => [a.id, a]));

export function achievementById(id: string): AchievementDef | undefined {
  return BY_ID.get(id);
}

/** 새로 달성한 업적을 상태에 적고, 이번에 열린 업적 ID 목록을 돌려준다 */
export function syncAchievements(s: GameState): string[] {
  const owned = new Set(s.achievements);
  const unlocked: string[] = [];
  for (const def of ACHIEVEMENTS) {
    if (owned.has(def.id)) continue;
    if (def.check(s)) {
      s.achievements.push(def.id);
      owned.add(def.id);
      unlocked.push(def.id);
    }
  }
  return unlocked;
}

/** 수령한 업적이 내공·영력 생산에 주는 영구 배수 */
export function achievementMult(s: GameState): number {
  return 1 + s.claimedAchievements.length * B.ACHIEVEMENT_BONUS;
}

/** 달성했지만 아직 보상을 수령하지 않은 업적의 수 */
export function unclaimedAchievementCount(s: GameState): number {
  const claimed = new Set(s.claimedAchievements);
  let n = 0;
  for (const id of s.achievements) if (!claimed.has(id)) n++;
  return n;
}

/** 지금 장착한 강호 칭호의 정의. 장착한 것이 없거나 유효하지 않으면 null */
export function equippedTitle(s: GameState): AchievementDef | null {
  if (!s.title || !s.achievements.includes(s.title)) return null;
  return BY_ID.get(s.title) ?? null;
}
