/**
 * 책갈피를 처음 열 때 뒤늦게 뜨던 그림을 고른다. 책갈피의 내용은 펼쳤을 때에만 그려서, 그 안의 그림도 그때에야 받았다.
 * 주인공 책갈피를 처음 펼치면 경맥의 맥과 옥 구슬, 환골탈태나 천겁의 머리 그림, 영근의 그림이 비어 있다가 떴다(사용자가 청해 쟀다).
 * 지금 진행에서 책갈피에 보일 것만 고른다. 화면이 시작한 뒤 한가할 때 이것을 미리 받아 둔다
 */
import * as G from '../core/game';
import sprites from '../stage/sprites.json';
import { rootStage } from './hero';

/** 처음으로 돌아가는 줄(환골탈태, 등선의 문, 천겁)의 머리 그림. 큰 순간의 그림을 그대로 쓴다 */
export const RESET_ART = { rebirth: 'scene-rebirth.jpg', summit: 'scene-ascend.jpg', kalpa: 'scene-tribulation.jpg' } as const;

/** 영근의 그림은 다섯 장이다 */
const ROOT_STAGES = 5;

function rootFile(stage: number): string {
  return sprites.root[`root-${stage}` as keyof typeof sprites.root].file;
}

/** 지금 진행에서 책갈피에 보일 그림의 파일 이름(public/assets 아래). 보이지 않는 줄의 것은 넣지 않는다 */
export function drawerArt(s: G.GameState): string[] {
  const files: string[] = [];
  // 뚫은 혈도의 옥 구슬. 돌 구슬과 몸의 그림은 처음부터 화면에 적혀 있어서 이미 받았다
  if (G.meridianUnlocked(s)) files.push(sprites.meridian['bead-jade'].file);
  if (G.rebirthUnlocked(s)) files.push(RESET_ART.rebirth);
  if (G.summitReached(s) && !s.ascended) files.push(RESET_ART.summit);
  if (G.tribulationUnlocked(s)) files.push(RESET_ART.kalpa);
  if (s.ascended) {
    // 지금의 영근 그림과, 기르다가 곧 바뀔 다음 그림
    const stage = rootStage(s.root);
    files.push(rootFile(stage));
    if (stage < ROOT_STAGES) files.push(rootFile(stage + 1));
    if (G.spiritVeinUnlocked(s)) {
      for (const vein of sprites.veins) files.push(vein.file);
    }
  }
  return files;
}

/** 경락도의 맥은 여덟이다 */
const VEINS = 8;

/**
 * 가림판(mask-image)으로 쓰는 그림. 경락도의 맥 여덟이다. 따로 고르는 것은 받는 방식이 달라서다.
 * 브라우저는 가림판을 출처를 따지는 방식으로 받는데, 보통의 그림처럼 받아 둔 것은 그때 다시 쓰지 못하고 한 번 더 받았다
 */
export function drawerMasks(s: G.GameState): string[] {
  if (!G.meridianUnlocked(s)) return [];
  return Array.from({ length: VEINS }, (_, index) => sprites.meridian[`meridian-${index}` as keyof typeof sprites.meridian].file);
}

/** 글꼴 하나로 적힌 글. 같은 글꼴의 글을 모아 한 번에 받는다 */
export interface FontText {
  /** CSS의 font 줄임 꼴(기울기, 굵기, 크기, 글꼴 이름) */
  font: string;
  text: string;
}

/**
 * 글을 글꼴별로 모은다. 글꼴이 글자 묶음(조각)으로 나뉘어 있어서, 책갈피에만 나오는 드문 글자('곱', '첩', '→' 같은)는
 * 그 책갈피를 처음 펼칠 때에야 조각을 받았고 그동안 다른 글꼴로 보였다. 같은 글자는 한 번만 넣는다
 */
export function groupFontText(entries: readonly { font: string; text: string }[]): FontText[] {
  const groups = new Map<string, Set<string>>();
  for (const { font, text } of entries) {
    const set = groups.get(font) ?? new Set<string>();
    groups.set(font, set);
    for (const ch of text) if (ch.trim() !== '') set.add(ch);
  }
  return [...groups].filter(([, set]) => set.size > 0).map(([font, set]) => ({ font, text: [...set].join('') }));
}

/** 적어 두는 글자의 가장 긴 길이. 넘으면 적어 둔 것을 버리고 지금 화면의 것만 남긴다 */
export const FONT_TEXT_LIMIT = 12000;

/**
 * 지난번에 적어 둔 글꼴별 글자를 읽는다. 펼쳐야 적히는 글('문파의 셈'의 '곱' 같은)은 접힌 책갈피를 훑어서는 알 수 없다.
 * 한 번 펼쳐 본 글자를 적어 두었다가 다음에 시작할 때 미리 받는다. 깨졌거나 모양이 다르면 없는 것으로 친다
 */
export function readFontText(raw: string | null): FontText[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is FontText => typeof entry?.font === 'string' && typeof entry?.text === 'string');
  } catch {
    return [];
  }
}

/** 적어 둘 글. 너무 길어졌으면(글꼴의 이름이 바뀌어 옛것이 쌓였을 때) 지금 화면에서 본 것만 남긴다 */
export function keepFontText(all: readonly FontText[], seenNow: readonly FontText[]): FontText[] {
  const size = (list: readonly FontText[]) => list.reduce((sum, entry) => sum + entry.font.length + entry.text.length, 0);
  return size(all) <= FONT_TEXT_LIMIT ? [...all] : [...seenNow];
}

