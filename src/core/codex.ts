/**
 * 강호 화첩(도감). 게임 안에서 이미 쓰이는 수묵 일러스트를 수집 항목으로 묶는다.
 * 모든 해금 여부는 GameState에서 결정적으로 도출되므로 별도 저장 필드가 필요 없다.
 */
import { mortalRecalled } from './achievements';
import * as B from './balance';
import type { GameState } from './game';

export type CodexCategory = 'dress' | 'scene' | 'foes' | 'halls' | 'gear' | 'immortal';

export interface CodexEntry {
  id: string;
  category: CodexCategory;
  name: string;
  /** 잠겨 있을 때 보여 주는 해금 조건 */
  hint: string;
  /** 등선한 뒤에 보여 주는 해금 조건. 등선으로 닫혀서 hint대로는 얻을 수 없는 것에만 둔다 */
  sealedHint?: string;
  /** public/assets/ 아래의 파일명 */
  file: string;
  /** 선계 항목인가(등선 전에는 잠금 목록을 뒤로 보낸다) */
  immortal?: boolean;
  /** 해당 그림을 수집했는가 */
  unlocked: (s: GameState) => boolean;
}

export const CODEX_CATEGORIES: readonly { id: CodexCategory; label: string }[] = [
  { id: 'dress', label: '도포 · 경지' },
  { id: 'scene', label: '강호 풍경' },
  { id: 'foes', label: '천하오절' },
  { id: 'halls', label: '문파 전각' },
  { id: 'gear', label: '병기 · 유물' },
  { id: 'immortal', label: '선계 기보' },
];

/** 등선으로 닫힌 하계의 수집을 어떻게 얻는지. 업적 화면도 같은 말을 쓴다 */
export const RECALL_HINT = '선계의 문을 열면 거둔다';

const HALL_CODEX: CodexEntry[] = [
  { id: 'hall-forge', category: 'halls', name: '대장간', hint: '일류 숙련에 오른다', file: 'hall-forge.webp', unlocked: (s) => s.peak >= B.STAGE_WEAPON },
  { id: 'hall-pharmacy', category: 'halls', name: '약방', hint: '일류 대성에 오른다', file: 'hall-pharmacy.webp', unlocked: (s) => s.peak >= B.STAGE_HALLS },
  { id: 'hall-training', category: 'halls', name: '연무장', hint: '일류 대성에 오른다', file: 'hall-training.webp', unlocked: (s) => s.peak >= B.STAGE_HALLS },
  { id: 'hall-escort', category: 'halls', name: '표국', hint: '절정 숙련에 오른다', file: 'hall-escort.webp', unlocked: (s) => s.peak >= B.STAGE_ESCORT },
  { id: 'hall-library', category: 'halls', name: '장경각', hint: '초절정 숙련에 오른다', file: 'hall-library.webp', unlocked: (s) => s.peak >= B.STAGE_LIBRARY },
  { id: 'hall-seclusion', category: 'halls', name: '폐관실', hint: '초절정 대성에 오른다', file: 'hall-seclusion.webp', unlocked: (s) => s.peak >= B.STAGE_SECLUSION },
  { id: 'hall-vault', category: 'halls', name: '비동 입구', hint: '화경 초입에 오른다', file: 'hall-vault.webp', unlocked: (s) => s.peak >= B.STAGE_CAVE },
];

export const CODEX_ENTRIES: readonly CodexEntry[] = [
  // 도포 · 경지 (7)
  { id: 'dress-1', category: 'dress', name: '삼류 수련복', hint: '입문과 함께 얻는다', file: 'portrait-1.webp', unlocked: () => true },
  { id: 'dress-2', category: 'dress', name: '강호 무복', hint: '이류 초입에 오른다', file: 'portrait-2.webp', unlocked: (s) => s.peak >= 3 || s.ascended },
  { id: 'dress-3', category: 'dress', name: '고수 도포', hint: '절정 초입에 오른다', file: 'portrait-3.webp', unlocked: (s) => s.peak >= 9 || s.ascended },
  { id: 'dress-4', category: 'dress', name: '종사 법의', hint: '화경 초입에 오른다', file: 'portrait-4.webp', unlocked: (s) => s.peak >= 15 || s.ascended },
  { id: 'dress-5', category: 'dress', name: '선계 도포', hint: '등선한다', file: 'portrait-5.webp', immortal: true, unlocked: (s) => s.ascended },
  { id: 'dress-6', category: 'dress', name: '옥경 선의', hint: '원영 초입에 오른다', file: 'portrait-6.webp', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 9 },
  { id: 'dress-7', category: 'dress', name: '진선 법포', hint: '대승 초입에 오른다', file: 'portrait-7.webp', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 18 },

  // 강호 풍경 (9)
  { id: 'scene-1', category: 'scene', name: '산자락 암자', hint: '입문과 함께 열린다', file: 'bg-1-dawn.jpg', unlocked: () => true },
  { id: 'scene-2', category: 'scene', name: '산중 소문파', hint: '일류 초입에 오른다', file: 'bg-2.jpg', unlocked: (s) => s.peak >= B.STAGE_SECT || s.ascended },
  { id: 'scene-3', category: 'scene', name: '절벽 대문파', hint: '초절정 초입에 오른다', file: 'bg-3.jpg', unlocked: (s) => s.peak >= B.STAGE_REBIRTH || s.ascended },
  { id: 'scene-4', category: 'scene', name: '운해 정상', hint: '화경 초입에 오른다', file: 'bg-4.jpg', unlocked: (s) => s.peak >= B.STAGE_CAVE || s.ascended },
  { id: 'scene-5', category: 'scene', name: '청명 선계', hint: '등선한다', file: 'bg-5.jpg', immortal: true, unlocked: (s) => s.ascended },
  { id: 'scene-6', category: 'scene', name: '별밤 선산', hint: '금단 초입에 오른다', file: 'bg-7.jpg', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 6 },
  { id: 'scene-7', category: 'scene', name: '금빛 서광', hint: '화신 초입에 오른다', file: 'bg-8.jpg', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 12 },
  { id: 'scene-8', category: 'scene', name: '천겁 전야', hint: '대승 초입에 오른다', file: 'bg-6.jpg', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 18 },
  { id: 'scene-9', category: 'scene', name: '겁운이 걷힌 하늘', hint: '진선 초입에 오른다', file: 'bg-9.jpg', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.IMMORTAL_STAGE + 24 },

  // 천하오절 (5)
  ...B.FINAL_FOE_TITLES.map((name, i): CodexEntry => ({
    id: `final-${i}`,
    category: 'foes',
    name,
    hint: `강호 서열 ${B.FINAL_FOE_TITLES.length - i}위 ${name}을 꺾는다`,
    file: `foe-final-${i}.webp`,
    unlocked: (s) => s.ascended || s.rank >= B.LADDER_FOE_COUNT + i + 1,
  })),

  // 문파 전각 (7)
  ...HALL_CODEX,

  // 병기 · 유물 (12)
  ...B.WEAPONS.map((w, i): CodexEntry => ({
    id: `weapon-${i}`,
    category: 'gear',
    name: w.name,
    hint: i === 0 ? '입문과 함께 든다' : `대장간에서 ${w.name}을 벼린다`,
    sealedHint: RECALL_HINT,
    file: `item-weapon-${i}.webp`,
    // 등선한 뒤에는 벼리지 못한다. 못 벼린 등급의 그림은 선계의 문을 열면 거둔다. 병기의 등급은 그대로다
    unlocked: (s) => s.weapon >= i || mortalRecalled(s),
  })),
  ...B.RELICS.map((r, i): CodexEntry => ({
    id: `relic-${i}`,
    category: 'gear',
    name: r.name,
    hint: `비동 ${i + 1}층에서 ${r.name}을 얻는다`,
    file: `item-relic-${i}.webp`,
    unlocked: (s) => s.relics > i,
  })),

  // 선계 기보 (8)
  ...B.ARTIFACTS.map((a, i): CodexEntry => ({
    id: `artifact-${i}`,
    category: 'immortal',
    name: a.name,
    hint: `선계에서 법보 ${a.name}을 벼린다`,
    file: `item-artifact-${i}.webp`,
    immortal: true,
    unlocked: (s) => s.artifacts > i,
  })),
  { id: 'guard', category: 'immortal', name: B.GUARD.name, hint: `대승에서 ${B.GUARD.name}을 벼린다`, file: 'item-artifact-5.webp', immortal: true, unlocked: (s) => s.guard },
  { id: 'beast', category: 'immortal', name: `영수 ${B.BEAST_NAME}`, hint: '원영 초입에 올라 백호와 만난다', file: 'beast-sit.webp', immortal: true, unlocked: (s) => s.beast >= 1 },
  { id: 'nascent', category: 'immortal', name: '원영', hint: '원영 초입에 오른다', file: 'nascent.webp', immortal: true, unlocked: (s) => s.ascended && s.peak >= B.STAGE_BEAST },
];

/** 지금까지 수집한 화첩 항목의 수 */
export function codexCount(s: GameState): number {
  let count = 0;
  for (const entry of CODEX_ENTRIES) if (entry.unlocked(s)) count++;
  return count;
}

/** 현재 수집 수로 수령 가능한 화첩 이정표 단계 수(0..CODEX_TIERS.length) */
export function codexReachableTier(s: GameState): number {
  const count = codexCount(s);
  let tier = 0;
  for (const req of B.CODEX_TIERS) if (count >= req) tier++;
  return tier;
}

/** 아직 수령하지 않은 화첩 이정표 보상이 있는가 */
export function canClaimCodex(s: GameState): boolean {
  return codexReachableTier(s) > s.codexClaimed;
}

/** 강호 화첩 이정표 보상이 내공·영력 생산에 주는 배수 */
export function codexMult(s: GameState): number {
  return 1 + s.codexClaimed * B.CODEX_TIER_BONUS;
}
