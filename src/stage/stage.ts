/**
 * 무대. 배경과 주인공, 비무 상대는 그림으로, 그 밖의 것은 도형과 효과로 그린다.
 * 코어의 상태를 읽기만 한다. 여기의 난수와 시간은 연출에만 쓰이고 게임 결과에 닿지 않는다.
 * 그림을 아직 읽지 못했거나 읽지 못하는 환경에서는 도형만으로 그린다.
 */
import type { AmbienceName } from '../ambience-names';
import { awakenings } from '../awakening';
import * as B from '../core/balance';
import type { FoeKind } from '../core/balance';
import { formatNumber } from '../core/format';
import * as G from '../core/game';
import { fortuneLeft, fortuneTop } from '../fortune';
import { MOMENT_TIMING, prefersCalm, type MomentKind } from '../timing';
import { FIRST_VICTORY_BEAT_MS, FORTUNE_BEAT_MS, VICTORY_BEAT_MS } from '../resonance';
import { drawGlints } from './resonance';
import { addFloater, hitPosition, type Floater } from './floaters';
import { arenaFile, arenaFor, drawArena, LAST_STAND, lastStand, rivalSizes, showdownFile } from './arena';
import { drawShowdown, openingFrame } from './showdown';
import { arrivingMaster, challengerIndex, challengerSprites, drawArrival, drawMasterName } from './challengers';
import { drawMasterPortrait, drawWind, entranceFile, masterLayout, windFrame } from './entrance';
import { drawRealmAura, drawRealmBurst } from './realm-aura';
import { drawBreathField, drawPalmLight, meditationArt, meditationFrame, nextBreath } from './meditation';
import { formation, panoramaAt } from './prosperity';
import { drawResidents, hallForm, hallSprite } from './yard';
import { sceneImage } from './scene-image';
import { approach, formOf, forms, paintSteward, paintTiger, tigerFile, tigerStep } from './bond';
import { drawTrial } from './storm';
import { openedGate } from './gate';
import { gateFiles, mirrorFile, trialFiles, trialFrame } from './zenith';
import { drawMarcher } from './campaign';
import { drawPass, DuelMotion, type HeroMove, type OpponentMove } from './duel-motion';
import { drawTechnique, techniqueFor, type DuelInk, type Technique } from './technique';
import { aftershockFrame, drawAftershock, type Strike } from './aftershock';
import { drawFormTrail, drawImpact, impactFrame, type Impact } from './combat-art';
import { bandScale, drawFormBanner, finishCutin, type FormCard } from './form-cutin';
import {
  atmosphereKind,
  CLOUD_SEA,
  craneAt,
  driftX,
  fireflyAt,
  meteorAt,
  petalAt,
  rainAt,
  seaCloudHeight,
  SPIRIT_MOTE_COUNT,
  spiritMoteAt,
  stormFlashAlpha,
  sunbeams,
  WIND_STROKE_COUNT,
  windStrokeAt,
} from './atmosphere';
import { bandLayout, DIAL_D, faceBox, RING_D, RING_INNER, trailAfter } from './hud';
import {
  breatheScale,
  CUTIN_MS,
  cutinFrame,
  finishFrame,
  formSpeed,
  HITSTOP_ULT_MS,
  HITSTOP_WIN_MS,
  hitWeight,
  SHAKE_FINISHER_MS,
  SHAKE_FINISHER_PX,
  shakeAt,
  ULT_CONTACT_MS,
  ultFormTitle,
  ZOOM_ULT_MS,
  ZOOM_WIN_MS,
  zoomPunchAt,
  type HitWeight,
} from './juice';
import { burstRingDelays, KALPA_BOLT_MS, kalpaBoltAt, momentFrame, momentKindOf, rebirthWashBars, riseBox, type MomentFrame } from './moments';
import { AURA, auraOf, IMMORTAL_PALETTE, MORTAL_PALETTE, stagePalette, type StagePalette } from './palette';
import sprites from './sprites.json';

const HEIGHT = 320;
/** 인물의 발이 닿는 높이. 무대 높이에 대한 비율 */
const GROUND_RATIO = 0.88;
/** 원본 그림의 한 픽셀이 화면에서 차지하는 크기. 선 자세가 165픽셀쯤 되게 맞춘다 */
const UNIT = 165 / sprites.heroes[0].stance.sourceHeight;
/** 복장마다의 같은 값. 복장마다 원본의 크기가 달라서 따로 셈한다 */
const COSTUME_UNIT = sprites.heroes.map((hero) => 165 / hero.stance.sourceHeight);
/**
 * 앉은 자세를 그리는 배율. 첫 복장은 좌선 그림만 크게 그려져 있어서 줄인다.
 * 그 뒤의 복장은 네 자세를 한 장에 받아서 크기가 맞는다.
 */
const MEDITATE_SCALE = sprites.heroes.map((_, i) => i === 0 ? 0.68 : 0.96);

/** 선계의 경지 번호. 연기가 0, 진선이 8이다 */
function immortalRealm(stage: number): number {
  return Math.floor((stage - B.IMMORTAL_STAGE) / B.SUBSTAGE_NAMES.length);
}

// 화첩에 쓰인 번호를 유지하면서 경지마다 한 벌씩 배정한다.
const DRESS_BY_REALM = [0, 1, 7, 2, 10, 3, 11, 8, 4, 12, 13, 5, 14, 15, 6, 16, 9];

/** 환골탈태와 천겁 뒤에도 현재 경지에 맞춰 입는다. */
export function costumeFor(stage: number): number {
  return DRESS_BY_REALM[Math.floor(stage / B.SUBSTAGE_NAMES.length)];
}

/** 선계의 배경 번호. 누각과 바닥은 다섯 장이 같은 자리다 */
const BACKGROUND_IMMORTAL = 4;
const BACKGROUND_KALPA = 5;
const BACKGROUND_NIGHT = 6;
const BACKGROUND_GLORY = 7;
const BACKGROUND_CLEARED = 8;

/** 같은 산자락에서 무대 폭에 맞는 구도를 한 장만 받는다. 안개, 환경음, 수집 진척은 그대로다. */
export function stagePainting(index: number, width: number): string {
  return index === 0 && width < 520 ? 'bg-1-narrow.webp' : sprites.backgrounds[index].file;
}
const immortalPaintings = new Set(sprites.backgrounds.slice(BACKGROUND_IMMORTAL).map(bg => bg.file));

/**
 * 무대를 그리는 배율. 화면의 배율(뿌리의 글자 크기)에 무대를 키운 만큼(--stage-zoom)을 곱한다.
 * 무대를 키우는 값은 화면 크기를 고르는 곳(src/ui/scale.ts)이 남는 키를 보고 뿌리에 적는다.
 */
function drawScale(width: number): number {
  const root = document.documentElement;
  const ui = parseFloat(getComputedStyle(root).fontSize) / 16 || 1;
  const zoom = Number(root.style.getPropertyValue('--stage-zoom')) || 1;
  // 글자를 크게 봐도 최소 320칸의 무대에 서 있는 두 인물과 초식이 함께 보여야 한다.
  return Math.min(ui * zoom, width / 320);
}

/**
 * 올라 본 가장 높은 경지에 맞는 배경. 첫 제자가 찾아오는 일류와 초절정에서 문파가 달라지고,
 * 화경에 오르면 구름 위의 대문파가 된다. 등선한 뒤에는 선계다.
 * 선계의 하늘은 두 경지마다 바뀐다. 연기와 축기는 맑은 하늘, 금단과 원영은 별밤, 화신과 합체는 금빛 서광,
 * 대승과 도겁은 천겁이 다가오는 하늘, 진선은 겁운이 걷힌 하늘이다.
 */
export function backgroundFor(s: Pick<G.GameState, 'ascended' | 'stage' | 'peak'>): number {
  // 선계의 하늘은 지금 경지를 따른다. 천겁을 넘겨 연기로 돌아가면 하늘도 처음으로 돌아간다
  if (s.ascended) {
    const realm = immortalRealm(s.stage);
    return realm <= 1 ? BACKGROUND_IMMORTAL : realm <= 3 ? BACKGROUND_NIGHT : realm <= 5 ? BACKGROUND_GLORY : realm <= 7 ? BACKGROUND_KALPA : BACKGROUND_CLEARED;
  }
  const peak = s.peak;
  return peak < B.STAGE_SECT ? 0 : peak < B.STAGE_REBIRTH ? 1 : peak < B.STAGE_CAVE ? 2 : 3;
}

/**
 * 지금 무대에 깔리는 환경음. 배경을 따른다.
 * 강호의 산자락(뒤뜰, 담장을 두른 문파, 산 중턱의 문파)은 솔바람, 구름 위의 대문파와 선계는 높은 바람이다.
 * 선계의 별밤은 풀벌레, 겁운이 모인 하늘은 거센 바람과 먼 천둥이다.
 */
export function ambienceFor(s: Pick<G.GameState, 'ascended' | 'stage' | 'peak'>): AmbienceName {
  const background = backgroundFor(s);
  if (background === BACKGROUND_NIGHT) return 'night';
  if (background === BACKGROUND_KALPA) return 'storm';
  return background >= 3 ? 'cloud' : 'hill';
}

/** 배경이 바뀔 때 겹쳐 넘어가는 시간(밀리초) */
const BACKGROUND_FADE_MS = 1800;

/** 무대 위의 작은 글자와 붓글씨. 화면의 글꼴과 맞춘다 */
/** 무대 위의 작은 글(상대의 이름, 남은 초). 화면의 본문과 같은 명조다. 고운돋움은 가늘어서 그림 위에서 묻혔다 */
const LABEL_FONT = '"Noto Serif KR", "Nanum Myeongjo", serif';
const BRUSH_FONT = '"East Sea Dokdo", "Song Myung", "Nanum Myeongjo", serif';
/** 피해 숫자. 굵은 명조로 또렷하게 적는다 */
const PRINT_FONT = '"Noto Serif KR", "Nanum Myeongjo", serif';

const WARN = '#a8432f';
/** 대결 띠에서 상대의 체력. 검은 옻칠 틀 안에서 먹색은 보이지 않아 짙은 주홍으로 칠한다 */
const FOE_BAR = '#a33a26';
/** 겨루기가 시작될 때 상대가 짙어지며 들어서는 시간(초) */
const FOE_ENTER_SECONDS = 0.16;
/** 맞은 상대에 스치는 붉은 기의 시간(밀리초)과 처음의 짙기 */
const FOE_FLASH_MS = 140;
const FOE_FLASH_ALPHA = 0.18;
/** 원영의 키. 주인공 머리 위에 앉는다 */
const NASCENT_SIZE = 30;
/** 이름패의 키와, 한지 판 안에서 글의 양옆에 두는 여백 */
const PLATE_H = 21;
const PLATE_PAD = 7;
/** 받은 이름패 그림(350×75)에서 한지 판의 왼쪽 끝과, 오른쪽 끝에서 그림 끝까지 */
const PLATE_INNER_LEFT = 50;
const PLATE_INNER_RIGHT = 43;

type Pose = 'meditate' | 'stance' | 'attack' | 'hit';

interface SpriteInfo {
  file: string;
  width: number;
  height: number;
  sourceHeight: number;
  anchorX: number;
}

/** 상대 한 명을 그리는 데 쓰는 것. 그림, 원본의 한 픽셀이 화면에서 차지하는 크기, 발밑 그림자의 너비다 */
export interface FoeLook {
  info: SpriteInfo;
  unit: number;
  shadow: number;
}

type FoeArt = { image: HTMLImageElement; struck?: HTMLCanvasElement };
const opponentActions: Partial<Record<string, Record<OpponentMove, SpriteInfo>>> = sprites.opponentActions;

/** 대기 그림의 키를 따른다. 앞손은 두 발이 가장 가까워지는 순간에도 주인공의 등 뒤로 넘어가지 않는다. */
export function opponentPose(look: FoeLook, action: OpponentMove, rival?: keyof typeof sprites.rivalActions): FoeLook | undefined {
  if (rival && action !== 'hit') {
    const info = sprites.rivalActions[rival][action];
    return { ...look, info, unit: rivalSizes[rival][action] / info.sourceHeight };
  }
  const info = rival ? sprites.rivalHits[rival] : opponentActions[look.info.file]?.[action];
  if (!info) return;
  const tall = look.info.sourceHeight * look.unit;
  const scale = action === 'bow' ? 0.64 : action === 'attack' ? 0.88 : 0.98;
  const reach = info.width * (1 - info.anchorX) / info.height;
  const height = Math.min(tall * scale, 198, 125 / reach);
  return { ...look, info, unit: height / info.sourceHeight };
}

/** 발밑 그림자의 너비는 체형마다 다르다 */
const FOE_SHADOW: Record<FoeKind, number> = { tough: 58, fast: 62, heavy: 46 };
/**
 * 강호의 상대는 체형마다 세 단계다. 처음 받은 세 장(산적, 살수, 도객)은 주인공과 같은 배율로 그린다.
 * 뒤에 받은 두 장은 셋을 한 장에서 잘라 내서 원본의 크기가 다르다. 머리 크기가 처음의 세 장과 비슷해지게
 * 둘째 장은 표사의 키를 160픽셀, 셋째 장은 협객의 키를 178픽셀로 맞춘다. 협객이 천하오절의 도왕(175)보다 조금 크다.
 */
const FOE_UNIT_2 = 160 / sprites.foe2.tough.sourceHeight;
const FOE_UNIT_3 = 178 / sprites.foe3.heavy.sourceHeight;
const mortalLook = (info: SpriteInfo, unit: number, kind: FoeKind): FoeLook => ({ info, unit, shadow: FOE_SHADOW[kind] });
/** 단계마다의 그림. 앞에서부터 서열의 아래쪽, 가운데, 위쪽이다. 칭호의 표(B.FOE_TITLES)와 같은 차례다 */
const MORTAL_FOES: Record<FoeKind, FoeLook[]> = {
  // 산적, 표사, 권사
  tough: [mortalLook(sprites.foe.tough, UNIT, 'tough'), mortalLook(sprites.foe2.tough, FOE_UNIT_2, 'tough'), mortalLook(sprites.foe3.tough, FOE_UNIT_3, 'tough')],
  // 낭인, 살수, 검객
  fast: [mortalLook(sprites.foe2.fast, FOE_UNIT_2, 'fast'), mortalLook(sprites.foe.fast, UNIT, 'fast'), mortalLook(sprites.foe3.fast, FOE_UNIT_3, 'fast')],
  // 도객, 창수, 협객
  heavy: [mortalLook(sprites.foe.heavy, UNIT, 'heavy'), mortalLook(sprites.foe2.heavy, FOE_UNIT_2, 'heavy'), mortalLook(sprites.foe3.heavy, FOE_UNIT_3, 'heavy')],
};
/**
 * 천하오절의 그림은 다섯을 한 장에서 잘라 내서 원본의 크기가 다르다. 도왕의 키가 175픽셀쯤 되게 맞춘다.
 * 창을 세워 든 창성이 가장 높아서 200픽셀을 조금 넘는다.
 */
const FINAL_UNIT = 175 / sprites.finalFoes[0].sourceHeight;
const FINAL_SHADOW = 52;
/**
 * 선방의 상대도 셋을 한 장에서 잘라 냈다. 첫 장은 야차의 키가 192픽셀쯤 되게 맞춘다.
 * 몸을 낮춘 요호는 그보다 훨씬 낮고, 낫을 세워 든 귀선은 낫의 끝까지 210픽셀쯤이다.
 * 둘째 장과 셋째 장은 낫이 더 커서, 낫의 끝이 체력 막대(205픽셀)에 닿지 않게 귀선의 높이를 203픽셀로 맞춘다.
 * 그러면 야차의 키가 191, 193픽셀로 첫 장과 거의 같다. 세월은 차림이 말하고 몸집은 그대로다.
 */
const IMMORTAL_FOE_SHADOW: Record<FoeKind, number> = { tough: 60, fast: 56, heavy: 50 };
const IMMORTAL_SHEETS = [
  { cut: sprites.immortalFoe, unit: 192 / sprites.immortalFoe.tough.sourceHeight },
  { cut: sprites.immortalFoe2, unit: 203 / sprites.immortalFoe2.heavy.sourceHeight },
  { cut: sprites.immortalFoe3, unit: 203 / sprites.immortalFoe3.heavy.sourceHeight },
];

/**
 * 그 상대를 어느 그림으로 그리는가. 체형이 열을, 상대가 속한 경지가 단계를 정한다.
 * 무림대회(tour)에서는 번호가 판의 차례다. 서열의 백 명이 다 나온 뒤의 은거 고수는 강호의 맨 위 단계로 그린다.
 */
export function originalFoe(foe: number, tour = false): FoeLook {
  const kind = G.foeKind(foe);
  if (tour && foe >= B.FOE_COUNT) return MORTAL_FOES[kind][2];
  if (G.isFinalFoe(foe)) return { info: sprites.finalFoes[foe - B.LADDER_FOE_COUNT], unit: FINAL_UNIT, shadow: FINAL_SHADOW };
  if (G.immortalFoe(foe)) {
    const sheet = IMMORTAL_SHEETS[G.foeTier(foe)];
    return { info: sheet.cut[kind], unit: sheet.unit, shadow: IMMORTAL_FOE_SHADOW[kind] };
  }
  return MORTAL_FOES[kind][G.foeTier(foe)];
}

const newHeights = [
  { tough: 158, fast: 135, heavy: 177 },
  { tough: 164, fast: 143, heavy: 187 },
  { tough: 171, fast: 153, heavy: 192 },
];
const heavenHeights = { tough: 192, fast: 150, heavy: 202 };

export function foeLook(foe: number, tour = false): FoeLook {
  if (tour && foe >= B.FOE_COUNT) return originalFoe(foe, true);
  const index = challengerIndex(foe);
  if (index === undefined) return originalFoe(foe, tour);
  const info = challengerSprites[index];
  const kind = G.foeKind(foe);
  const heaven = G.immortalFoe(foe);
  const height = heaven ? heavenHeights[kind] : newHeights[G.foeTier(foe)][kind];
  return { info, unit: height / info.sourceHeight, shadow: (heaven ? IMMORTAL_FOE_SHADOW : FOE_SHADOW)[kind] };
}

/**
 * 벼린 법보가 주인공의 등 뒤에 떠 있는 자리. 몸의 가운데에서 잰 각도(도, 오른쪽이 0이고 위쪽으로 돈다)와 거리(픽셀), 그리는 높이(픽셀)다.
 * 첫 점인 청홍검이 어깨 위에 크게 뜨고, 나머지가 그 아래로 초승달처럼 늘어선다.
 */
const ARTIFACT_SPOTS = [
  { angle: 140, reach: 92, height: 46 },
  { angle: 166, reach: 88, height: 21 },
  { angle: 190, reach: 88, height: 23 },
  { angle: 214, reach: 88, height: 24 },
  { angle: 237, reach: 88, height: 15 },
];
/** 법보가 떠서 오르내리는 폭(픽셀)과 한 번 오르내리는 시간(밀리초) */
const ARTIFACT_BOB = 2.5;
const ARTIFACT_BOB_MS = 2400;

/** 연단로가 놓이는 자리. 수련대의 뒤쪽 끝, 두 사람의 사이다. x는 무대 너비에 대한 비율이고 height는 픽셀이다 */
const FURNACE = { x: 0.578, height: 38, drop: 9 };
/** 굽는 동안 뚜껑에서 오르는 김의 높이(픽셀)와 덩이의 수 */
const FURNACE_STEAM = 44;
const FURNACE_STEAM_PUFFS = 16;

/**
 * 영수 백호. 평소에는 앞발치에 앉고 비무에서는 뒤에서 두 수에 한 번씩 뛴다.
 * 앉은 키가 주인공의 허리쯤 오게 맞춘다. side는 주인공에게서 떨어진 거리, drop은 발밑 선보다 앞으로 나온 만큼이다.
 */
const BEAST_SPOT = { side: 60, guard: -86, drop: 7 };
/** 덮칠 때 나아가는 거리와 떠오르는 높이(픽셀) */
const BEAST_LEAP = { reach: 24, lift: 16 };

/**
 * 원영이 떠 있는 자리. 머리 위다. 발밑에서 잰 높이와 발의 중심에서 벗어난 거리(픽셀)이고 자세마다 다르다.
 * 체력 막대 아래에 들어가게 낮게 잡았다.
 */
const NASCENT_HEIGHT: Record<Pose | HeroMove, number> = { meditate: 128, stance: 180, attack: 160, hit: 174, strike: 167, evade: 161, counter: 146 };
const NASCENT_SHIFT: Record<Pose | HeroMove, number> = { meditate: 0, stance: -3, attack: 12, hit: -14, strike: 0, evade: -32, counter: 33 };
/**
 * 법상. 합체에 오르면 주인공의 뒤에 커다란 몸이 옅게 뜬다. 주인공의 선 자세를 키워서 그린다.
 * scale은 주인공에 대한 배율이고 drop은 발밑 선보다 내려간 만큼이다. 무대 위쪽에 닿지 않는 크기다.
 */
const DHARMA = { scale: 1.58, drop: 16, alpha: 0.3, back: 44 };

/** 분신이 앉은 자리. 주인공의 왼쪽 뒤, 누각의 계단 아래다. 주인공에게서 떨어진 거리(픽셀)와 크기의 배율 */
const AVATAR_SPOT = { back: 152, drop: 5, scale: 0.78, alpha: 0.44 };

/** 금단의 빛이 비치는 단전의 자리. 발밑에서 잰 높이와 발의 중심에서 벗어난 거리(픽셀)다. 자세마다 다르다 */
const CORE_HEIGHT: Record<Pose | HeroMove, number> = { meditate: 36, stance: 74, attack: 62, hit: 72, strike: 65, evade: 62, counter: 51 };
const CORE_SHIFT: Record<Pose | HeroMove, number> = { meditate: 0, stance: 5, attack: 4, hit: -3, strike: 0, evade: -4, counter: 11 };

/**
 * 선계의 배경에서 수련대의 바닥이 끝나고 구름이 시작되는 높이. 배경 그림의 높이에 대한 비율이다.
 * 향화의 연기가 이 선 너머에서 올라온다.
 */
const IMMORTAL_FLOOR_EDGE = 0.832;
/** 향화의 연기가 올라오는 자리. 무대 너비에 대한 비율이다. 누각의 오른쪽, 인물들의 뒤다 */
const INCENSE_SPOTS = [0.5, 0.66, 0.81, 0.91, 0.74];
/** 연기 한 줄기가 올라가는 높이(픽셀)와 한 번 굽이치는 데 걸리는 시간(밀리초) */
const INCENSE_RISE = 104;
const INCENSE_MS = 6400;
/** 한 줄기를 이루는 덩이의 수 */
const INCENSE_PUFFS = 36;

/** 천겁의 번개 한 줄기가 보이는 시간(밀리초)과 꺾이는 마디의 수 */
const BOLT_MS = KALPA_BOLT_MS;
const BOLT_JOINTS = 9;
/** 받은 번개 그림에서 아래 끝이 놓인 자리(너비에 대한 몫). 둘 다 왼쪽으로 치우쳐 있다 */
const BOLT_TIP = 0.21;

/** 등선의 문이 하늘에 떠 있는 자리. x는 무대 너비, bottom은 무대 높이에 대한 비율이고 height는 픽셀이다 */
const GATE = { x: 0.865, bottom: 0.43, height: 104 };
/** 선계의 문. 등선의 문과 같은 자리에 조금 더 크게 뜬다. light는 문 안의 빛이 놓인 높이(그림 높이에 대한 비율)다 */
const GATE_TRUE = { height: 122, light: 0.5 };
/** 천하제일이 된 뒤 문이 드러나는 데 걸리는 시간(밀리초) */
const GATE_FADE_MS = 3200;

type HallKey = keyof typeof sprites.hall;
/** 호신 법보. 법보들의 맨 위, 머리 뒤쪽에 뜬다 */
const GUARD_SPOT = { angle: 112, reach: 104, height: 23 };
type DiscipleKey = keyof typeof sprites.disciple;

/**
 * 전각이 서는 자리. x는 무대 너비에 대한 비율, lift는 발밑 선에서 뒤로 물러난 만큼의 높이,
 * height는 화면에 그리는 높이다. 뒤에 있을수록 작고 높이 놓인다.
 */
const HALL_SPOTS: { key: HallKey; id?: B.HallId; x: number; lift: number; height: number; open: (s: G.GameState) => boolean }[] = [
  { key: 'hall-pharmacy', x: 0.485, lift: 22, height: 56, open: (s) => s.peak >= B.STAGE_HALLS },
  { key: 'hall-training', id: 'trainingGround', x: 0.58, lift: 22, height: 58, open: (s) => G.hallUnlocked(s, 'trainingGround') },
  { key: 'hall-library', x: 0.775, lift: 25, height: 92, open: (s) => G.libraryUnlocked(s) },
  { key: 'hall-escort', id: 'escortAgency', x: 0.678, lift: 23, height: 72, open: (s) => G.hallUnlocked(s, 'escortAgency') },
  { key: 'hall-seclusion', id: 'seclusionRoom', x: 0.862, lift: 23, height: 54, open: (s) => G.hallUnlocked(s, 'seclusionRoom') },
  // 비고는 전각들과 떨어져 왼쪽 끝, 축대 아래의 바위틈에 놓는다. 오른쪽에는 설 자리가 없다
  { key: 'hall-vault', x: 0.052, lift: 12, height: 38, open: (s) => G.caveUnlocked(s) },
  // 대장간은 가장 앞쪽에 크게 선다
  { key: 'hall-forge', x: 0.948, lift: 5, height: 86, open: (s) => G.weaponUnlocked(s) },
];

/**
 * 앞마당의 제자. 전각과 같은 축척으로 작게 그린다. 주인공과 같은 땅에 서 있지만 멀리 있는 사람들이다.
 * 한 줄에 열 명씩 서고, 줄이 둘을 넘으면 맨 앞줄은 앉아서 좌선한다.
 */
const CROWD_MAX = 30;
const CROWD_ROW = 10;
/** 제자가 서는 자리의 왼쪽 끝과 너비. 무대 너비에 대한 비율이다. 약방과 연무장의 앞이다 */
const CROWD_LEFT = 0.47;
const CROWD_SPAN = 0.19;
/** 선 제자와 앉은 제자의 키(픽셀) */
const CROWD_STAND = 19;
const CROWD_SIT = 12;
/** 수련하는 제자가 한 번 내리치고 다음에 내리치기까지의 시간(밀리초) */
const CROWD_BEAT_MS = 1700;
/** 한 박자 가운데 내리친 자세로 있는 몫. 0.3초쯤이다 */
const CROWD_STRIKE = 0.18;
/** 같은 줄 안에서 사람마다 박자가 어긋나는 폭(박자의 몫) */
const CROWD_SPREAD = 0.3;

/**
 * 앞마당 제자의 자세. 앉은 줄은 좌선, 선 줄은 치켜들었다가 내리친다.
 * 두 자세의 그림을 읽지 못했으면 전에 쓰던 치켜든 그림 한 장으로 선다
 */
export function crowdPose(sit: boolean, striking: boolean, hasSwing: boolean): DiscipleKey {
  if (sit) return 'disciple-sit';
  if (!hasSwing) return 'disciple-train';
  return striking ? 'disciple-strike' : 'disciple-raise';
}
/** 작게 줄여 그릴 때 자글거리지 않게 미리 줄여 두는 크기(픽셀) */
const CROWD_ART = 84;

/** 화면에 보이는 제자의 수. 여덟까지는 한 명씩 늘고, 그 뒤로는 열 배가 될 때마다 열네 명쯤 는다 */
function crowdSize(disciples: number): number {
  if (disciples <= 8) return Math.max(0, disciples);
  return Math.min(CROWD_MAX, Math.round(8 + 14 * Math.log10(disciples / 8)));
}

/**
 * 제자의 그림을 작게 줄이고 빛깔을 가라앉힌다. 원본의 보랏빛은 수묵 배경에서 혼자 튄다.
 */
function muted(image: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  const scale = CROWD_ART / image.naturalHeight;
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = CROWD_ART;
  // 이 임시 판은 바로 아래에서 픽셀을 읽는다. 첫 무대의 GPU 그리기를 기다리지 않도록 읽기용으로 만든다.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const grey = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    // 잿빛 쪽으로 반 넘게 당기고 조금 어둡게 한다
    d[i] = (d[i] * 0.42 + grey * 0.58) * 0.9;
    d[i + 1] = (d[i + 1] * 0.42 + grey * 0.58) * 0.9;
    d[i + 2] = (d[i + 2] * 0.42 + grey * 0.58) * 0.92;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/**
 * 배경 위를 흐르는 안개. 그림은 멈춰 있으므로 산허리의 안개만 천천히 오른쪽으로 흘려 화면이 살아 있게 한다.
 * y는 무대 높이에 대한 비율, width와 height는 픽셀, speed는 1초에 가는 픽셀, alpha는 짙기, seed는 처음 자리다.
 */
interface Mist {
  y: number;
  width: number;
  height: number;
  speed: number;
  alpha: number;
  seed: number;
}
const MIST: Mist[] = [
  { y: 0.44, width: 420, height: 64, speed: 4.8, alpha: 0.58, seed: 0.08 },
  { y: 0.56, width: 520, height: 78, speed: 8.1, alpha: 0.71, seed: 0.55 },
  { y: 0.63, width: 360, height: 56, speed: 11.4, alpha: 0.61, seed: 0.83 },
  { y: 0.5, width: 300, height: 50, speed: 6.4, alpha: 0.51, seed: 0.31 },
];
/** 구름 위의 대문파(배경 4)에서는 구름바다가 더 짙고 높은 데에도 구름이 지난다 */
const MIST_CLOUDS: Mist[] = [
  { y: 0.3, width: 380, height: 46, speed: 6.3, alpha: 0.51, seed: 0.62 },
  { y: 0.47, width: 560, height: 84, speed: 5.4, alpha: 0.78, seed: 0.12 },
  { y: 0.58, width: 480, height: 80, speed: 9.3, alpha: 0.85, seed: 0.47 },
  { y: 0.66, width: 400, height: 60, speed: 12.6, alpha: 0.71, seed: 0.9 },
  { y: 0.53, width: 320, height: 54, speed: 7.6, alpha: 0.61, seed: 0.74 },
];
/** 별밤의 배경에서 구름이 지나는 가장 높은 자리(무대 높이의 비율). 이보다 위는 별이 뜬 짙은 하늘이다 */
const MIST_NIGHT_FROM = 0.4;
/** 안개는 왼쪽의 건물을 가리지 않는다. 이 자리(무대 너비의 비율)부터 서서히 드러난다 */
const MIST_FROM = 0.26;
const MIST_FULL = 0.46;

/** 가장자리가 풀어진 안개 한 덩이. 한 번 그려 두고 늘여서 쓴다. tint는 빛깔이다 */
function mistArt(tint: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  // 크기가 다른 덩이 몇 개를 겹쳐서 모양이 고르지 않게 한다
  for (const [cx, cy, rx, ry, a] of [
    [128, 52, 120, 34, 0.5],
    [84, 44, 70, 28, 0.45],
    [176, 50, 78, 30, 0.45],
    [130, 38, 56, 22, 0.35],
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    glow.addColorStop(0, `rgba(${tint}, ${a})`);
    glow.addColorStop(0.6, `rgba(${tint}, ${a * 0.45})`);
    glow.addColorStop(1, `rgba(${tint}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return canvas;
}

/** 대장간 굴뚝의 자리. 그림의 왼쪽 끝에서 너비의 이만큼 떨어진 꼭대기다 */
const FORGE_CHIMNEY = 0.26;
/** 연기 한 줄기가 올라가 사라지기까지의 시간(밀리초)과 한꺼번에 떠 있는 줄기의 수 */
const SMOKE_MS = 4200;
const SMOKE_PUFFS = 6;

/** 출정하는 제자의 수와 행렬이 마당과 무대 끝 사이를 오가는 시간(밀리초) */
const MARCH_SIZE = 8;
const MARCH_MS = 6000;

/**
 * 공략하는 맞수의 깃발. 무대 오른쪽 끝, 행렬이 나가는 쪽에 선다.
 * 키(픽셀), 오른쪽 끝에서 떨어진 거리(픽셀), 병력을 다 꺾었을 때 기우는 각도(라디안)다
 */
const BANNER_HEIGHT = 86;
const BANNER_INSET = 72;
const BANNER_LEAN = 0.32;
/** 깃발이 서고(나타나고) 쓰러지는 데 걸리는 시간(밀리초) */
const BANNER_RISE_MS = 900;
const BANNER_FALL_MS = 1400;

/** 새 전각이 서는 데 걸리는 시간(밀리초). 먹이 번지듯 아래에서 올라온다 */
const HALL_RISE_MS = 1200;
/** 초식의 이름이 잇달아 뜰 때 사이에 두는 시간(밀리초) */
const FORM_GAP_MS = 1150;
/** 폐관실에서 걸어 나와 제자리에 서기까지의 시간(밀리초) */
const RETURN_MS = 1900;
/** 이 경지(생사경)에서는 기운이 화면 전체를 덮는다 */
const VEIL_REALM = 7;
/** 절초의 붓 자국이 무대에 남는 시간 */
const ULT_STROKE_MS = 560;


interface Ring {
  born: number;
  /** 다 퍼졌을 때의 반지름과 걸리는 시간. 적지 않으면 크고 느린 고리다 */
  reach?: number;
  life?: number;
  /** 기운의 색으로 그릴 것인가. 아니면 먹색이다 */
  aura?: boolean;
}

/** 받은 붓 자국. 먹의 짙기만 담긴 그림이라 쓸 때 색을 입힌다 */
const STROKES = ['stroke-bar', 'stroke-line', 'stroke-ring', 'stroke-slash', 'slash-arc-0', 'slash-arc-1', 'aura-swirl', 'splat-burst', 'splat-streak', 'fx-ult', 'fx-bolt-0', 'fx-bolt-1', 'fx-mote-0', 'fx-mote-1', 'fx-mote-2', 'seal-base'] as const;
/** 기운 방울. 주인공 둘레를 도는 기운과 경맥의 점이다. 점마다 셋 가운데 하나를 쓴다 */
const MOTES = ['fx-mote-0', 'fx-mote-1', 'fx-mote-2'] as const;
/** 쓸 때 받는 붓 자국. 선계의 구름과 등선의 획은 하계에서 쓰이지 않는다. 처음부터 받으면 첫 화면이 늦다 */
const LATE_STROKES = ['fx-cloud-0', 'fx-cloud-1', 'fx-cloud-2', 'stroke-rise', 'duel-dust'] as const;
type StrokeName = (typeof STROKES)[number] | (typeof LATE_STROKES)[number] | DuelInk;
/** 선계의 구름을 물들이는 빛깔. 하계의 안개와 같다 */
const CLOUD_TINT = 'rgb(250, 248, 242)';
/**
 * 구름 밑에 받치는 그늘. 선계의 배경은 구름이 이미 희어서 흰 구름만 얹으면 덩이가 보이지 않는다.
 * 같은 그림을 청묵으로 물들여 조금 아래에 옅게 먼저 깔면 붓 자국의 꼴이 읽힌다. 짙기는 구름의 몫이고 내려앉는 깊이는 키의 몫이다
 */
const CLOUD_SHADE = 0.26;
const CLOUD_SHADE_DROP = 0.14;
/** 무대 자연 입자 그림. 채색을 그대로 살려 그린다(꽃잎 둘, 대나무잎 하나, 학 두 자세) */
const STAGE_PARTICLES = ['fx-petal-0', 'fx-petal-1', 'fx-leaf-0', 'fx-crane-0', 'fx-crane-1'] as const;
type ParticleName = (typeof STAGE_PARTICLES)[number];

/** 기운의 소용돌이가 기운의 반지름보다 얼마나 넓게 그려지는가. 처음에는 1.35배로 짙기와 함께 몸 둘레를 크게 덮어 무거웠다(사용자가 짚었다) */
const AURA_SWIRL_REACH = 1.05;
/** 기운의 짙기에 곱하는 소용돌이의 짙기 */
const AURA_SWIRL_ALPHA = 0.72;
/** 소용돌이 아래에 까는 둥근 빛의 짙기. 지금까지의 원반을 이만큼만 남긴다 */
const AURA_UNDER = 0.3;

/**
 * 검기의 호 두 벌. 받은 그림에서 먹 픽셀에 원을 맞춰(최소제곱) 잰 호의 중심(그림 폭·높이의 비)과 반지름(폭의 비),
 * 붓이 지나간 각도(그림 좌표에서 시계 방향, 도)다. 붓이 가늘게 들어가 굵어졌다가 먹 방울을 튀기며 빠지는 쪽으로 쓸어 간다.
 * 0은 머리 위에서 앞으로 부풀어 발치로 내려베고, 1은 받은 그대로면 주인공 쪽으로 부풀어 좌우를 뒤집어 앞 아래에서 머리 위로 올려벤다
 */
const SLASH_ARCS: readonly { name: StrokeName; cx: number; cy: number; r: number; from: number; to: number; flip: boolean }[] = [
  { name: 'slash-arc-0', cx: 0.431, cy: 0.396, r: 0.418, from: -145, to: 128, flip: false },
  { name: 'slash-arc-1', cx: 0.544, cy: 0.568, r: 0.435, from: 115, to: 315, flip: true },
];

/** 무대에 찍혔다가 마르며 사라지는 붓 자국 하나 */
interface Stamp {
  name: StrokeName;
  x: number;
  y: number;
  /** 그림의 가로 크기(픽셀) */
  size: number;
  angle: number;
  /** 좌우를 뒤집는가 */
  flip: boolean;
  color: string;
  alpha: number;
  born: number;
  life: number;
  /** 사라질 때까지 이만큼 더 커진다. 0.2면 1.2배가 된다 */
  grow: number;
  /** 터지는 빛보다 위에 그리는가. 돌파의 일원상이 그렇다 */
  over: boolean;
}

/** 튀는 먹물 한 방울 */
interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  born: number;
  life: number;
}

/** 결정적 순간의 장면. timing.ts의 갈래마다 획과 덮임이 다르다 */
interface Scene {
  born: number;
  kind: MomentKind;
  /** 모임이 끝나고 터짐(고리·먹물·떨림)이 일어났는가 */
  burst: boolean;
  /** 획이 끝나고 찍는 때(등선 금박 등)의 효과가 일어났는가 */
  stamped: boolean;
  /** 일원상의 시작 회전각 */
  angle: number;
}

/** 등선 세로 획의 끝에서 흩날리는 금박 조각 하나 */
interface GoldFleck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  size: number;
  phase: number;
}

/** 비무 막타 뒤 바닥에 옅게 남았다가 다음 비무에 마르는 자국 */
interface GroundMark {
  x: number;
  y: number;
  size: number;
  angle: number;
  /** 0이면 남아 있고, 양수면 그 시각부터 마른다 */
  dryAt: number;
}

interface Mote {
  angle: number;
  dist: number;
  speed: number;
}

function assetUrl(file: string): string {
  return `${import.meta.env.BASE_URL}assets/${file}`;
}

/** 표지의 구도는 화면 비율에, 산문은 저장된 세계에 맞춘다. */
export function titleArtUrl(ascended: boolean, tall = false): string {
  return assetUrl(`title-${ascended ? 'heaven' : 'jianghu'}${tall ? '-tall' : ''}.webp`);
}

/** 끝맺음 장면에 가득 까는 그림. 열린 선계의 문 앞에 주인공이 서 있다 */
export function endingArtUrl(): string {
  return assetUrl('ending.jpg');
}

/** 큰 순간에 가득 까는 그림. 파일의 이름은 화면 쪽(moment.ts)이 안다 */
export function sceneArtUrl(file: string): string {
  return assetUrl(file);
}

/** 그림을 한 색으로 칠한 그림자를 만든다 */
function silhouette(image: HTMLImageElement, color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(image, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

export class Stage {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 600;
  private floaters: Floater[] = [];
  private rings: Ring[] = [];
  private motes: Mote[] = [];
  private foeFlash = 0;
  private heroFlash = 0;
  private drops: Drop[] = [];
  private stamps: Stamp[] = [];
  /** 받은 붓 자국과, 거기에 색을 입혀 둔 것 */
  private strokes = new Map<StrokeName, HTMLImageElement>();
  private readonly duelInk = this.ink.bind(this);
  private strokeAsked = new Set<StrokeName>();
  /** 무대 자연 입자 그림(꽃잎, 대나무잎, 수묵 학) */
  private particles = new Map<ParticleName, HTMLImageElement>();
  /** 원영의 그림. 받기 전에는 도형으로 그린다 */
  private nascent: HTMLImageElement | null = null;
  /** 비무 대결 띠의 그림 */
  private hud = new Map<string, HTMLImageElement>();
  /** 대결 띠에 넣는 주인공의 초상. 지금 복장의 것만 받는다 */
  private portraits = new Map<number, HTMLImageElement | null>();
  /** 지금 겨루는 상대의 그림. 대결 띠에서 얼굴을 잘라 온다 */
  private duelFoeArt: { image: HTMLImageElement; file: string } | null = null;
  /** 막대가 줄어든 뒤 한 박자 늦게 따라오는 자국. 겨루는 상대가 바뀌면 처음부터 */
  private trail = { key: '', hero: 1, foe: 1, at: 0 };
  /** 무대 왼쪽 위의 경지 낙관의 오른쪽 끝(무대의 길이). 대결 띠가 그 오른쪽에 선다 */
  private reserved = { left: 0, at: -Infinity, dueling: false };
  private tinted = new Map<string, HTMLCanvasElement>();
  private scene: Scene | null = null;
  private shake: { born: number; duration: number; power: number } | null = null;
  /** 지금 무대가 선계인가. 사건 처리와 기본 붓 자국 색이 이 값을 따른다 */
  private immortal = false;
  /** 비무 막타 뒤 바닥에 옅게 남는 자국. 한 번에 하나만 남긴다 */
  private groundMark: GroundMark | null = null;
  /** 판정 뒤에는 코어에서 상대가 사라진다. 마지막 자세에 필요한 정보만 잠깐 둔다. */
  private finish: { foe: number; born: number; reason: G.DuelOutcome; first: boolean } | null = null;
  private readonly motion = new DuelMotion();
  private arenaSince: number | null = null;
  private opening: { foe: number; born: number } | null = null;
  private entrance: { foe: number; born: number; file: string; image: HTMLImageElement | null } | null = null;
  /** 등선 세로 획의 끝에서 흩날리는 금박 조각들 */
  private flecks: GoldFleck[] = [];
  /** 천겁 번개가 떨어진 바닥의 그을린 자국들 */
  private kalpaScorches: { x: number; y: number; size: number; angle: number }[] = [];
  /** 타격 순간 전투 연출만 아주 잠깐 멈추는 끝 시각(히트스톱). 코어 틱에는 닿지 않는다 */
  private hitstopUntil = 0;
  private hitstopNow = 0;
  /** 절초·승리 순간 무대가 살짝 당겨졌다 풀리는 연출 */
  private zoomPunch: { born: number; ms: number; peak: number; cx: number; cy: number; vignette: boolean } | null = null;
  /** 절초 발동 시 무대 위쪽을 가로지르는 먹물 컷인 띠 */
  private ultCutin: FormCard | null = null;
  private impact: Impact | null = null;
  private strike: Strike | null = null;
  private entered = false;
  private formArt: { immortal: boolean; image: HTMLImageElement } | null = null;
  /** 닿거나 피하는 한 프레임에서만 소리를 낸다. */
  onHit: ((cue: Technique | 'counter' | 'evade' | 'repeat', heavy: boolean) => void) | null = null;
  /** 기연을 잡은 때. 그 자리에서 금빛 기운이 주인공에게 흘러든다 */
  private fortuneTaken = -1;
  private rareGlow: { born: number; spot: number } | null = null;
  private victoryGlow = -Infinity;
  private sparks: { fromX: number; fromY: number; born: number; life: number; bend: number; r: number }[] = [];
  /** 띄우려고 줄 세워 둔 초식의 이름 */
  private forms: { text: string; at: number }[] = [];
  private formAt = 0;
  /** 폐관에서 걸어 나오는 중인가 */
  private returning: { born: number } | null = null;
  /** 방금 쓴 절초. 무대에 큰 붓 자국 하나를 긋는다 */
  private ult: { born: number; damage: number; struck: boolean } | null = null;
  private lastPulse = 0;
  private lastDraw = 0;
  private breathCycles = 0;
  /** 화면 크기의 배율. 무대도 화면과 같은 비율로 커진다 */
  private scale = 1;
  private clientWidth = 0;
  /** 연출을 줄이는가. 설정에서 바꾸면 바로 따라오게 그릴 때마다 묻는다 */
  private get calm(): boolean {
    return prefersCalm();
  }

  /** 주인공의 그림. 파일 이름이 열쇠다 */
  private readonly hero = new Map<string, HTMLImageElement>();
  /** 파일별로 보관해 화면을 돌렸을 때도 같은 그림을 두 번 받지 않는다. 받는 중이면 null이다. */
  private readonly backgrounds = new Map<string, HTMLImageElement | null>();
  private backgroundFile = '';
  private backgroundBefore = '';
  private backgroundSince = 0;
  /** 돌파 순간에는 이미 오른 경지와 보이는 차림이 다르다. */
  private dressedRealm = -1;
  private get costume(): number {
    return DRESS_BY_REALM[this.dressedRealm] ?? -1;
  }
  private preparedCostume = -1;
  /** 상대의 그림. 파일 이름이 열쇠다. 받는 중이면 null이다 */
  private readonly foeArt = new Map<string, FoeArt>();
  /** 영수의 두 자세 */
  private tigerForm = -1;
  private tigerAt = 0;
  private gate: HTMLImageElement | null = null;
  private gateTrue: HTMLImageElement | null = null;
  private trialPrepared = false;
  private gatePrepared = false;
  /** 등선의 문이 드러나기 시작한 때. 이미 천하제일인 채로 켰으면 처음부터 다 보인다 */
  private gateBorn = -Infinity;
  /** 천겁의 번개. born은 떨어지는 때, seed는 꺾이는 모양을 정하는 값이다 */
  private readonly bolts: { born: number; seed: number; index: number; struck: boolean }[] = [];
  /** 전각의 그림. 파일 이름이 열쇠다 */
  private readonly props = new Map<string, HTMLImageElement>();
  /** 앞마당에 세울 제자의 그림. 작게 줄이고 빛깔을 가라앉힌 것이다 */
  private readonly crowd = new Map<DiscipleKey, HTMLCanvasElement>();
  private crowdPending = false;
  private readonly mist = mistArt('250, 248, 242');
  /** 굴뚝의 연기. 안개와 같은 덩이를 먹빛으로 그린 것이다 */
  private readonly smoke = mistArt('58, 54, 50');
  /** 향화의 연기. 밝은 선계의 하늘 위에서 보이게 옅은 잿빛으로 그린다 */
  private readonly incense = mistArt('128, 120, 124');
  /** 문파 대전의 행렬. 나가는 것과 돌아오는 것이 차례로 지나간다. born은 걷기 시작한 때이고 아직이면 음수다 */
  private readonly marches: { out: boolean; born: number }[] = [];
  /** 깃발이 선 때. 출정하면 오른쪽 끝에 깃발이 올라온다 */
  private bannerBorn = -Infinity;
  /** 쓰러지는 깃발. 복속시키면 그때 기운 각도에서 땅으로 넘어가며 옅어진다 */
  private bannerFall: { rival: number; born: number; from: number } | null = null;
  /** 지금 그린 깃발의 기운 각도. 쓰러질 때 여기서 시작한다 */
  private bannerTilt = 0;
  /** 전각이 선 때. 막 선 전각은 올라오는 장면을 그린다 */
  private readonly hallBorn = new Map<HallKey, number>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('캔버스를 쓸 수 없다');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** 첫 배경과 주인공은 첫 그리기에서 받는다. 입문 전에는 뒤에 쓸 소품과 글꼴을 받지 않는다. */
  warm(): void {
    this.entered = true;
    this.loadArt();
    // 캔버스는 글꼴을 스스로 불러오지 않는다. 무대에 쓰는 글자를 미리 불러 둔다
    void document.fonts?.load(`64px ${BRUSH_FONT}`, `승패절초성·絶0123456789${Object.values(B.FORMS).flat().join('')}${Object.values(B.IMMORTAL_FORMS).flat().join('')}`);
    void document.fonts?.load(`600 11px ${LABEL_FONT}`, `서열위초번째판은거고수선방다시겨루는중0123456789${Object.values(B.FOE_TITLES).flat().join('')}${B.FINAL_FOE_TITLES.join('')}${Object.values(B.IMMORTAL_FOE_TITLES).join('')}${B.IMMORTAL_FOE_AGES.join('')}${B.REALM_NAMES.join('')}${B.IMMORTAL_REALM_NAMES.join('')}${B.SUBSTAGE_NAMES.join('')}`);
    void document.fonts?.load(`700 15px ${PRINT_FONT}`, '강타피해絶0123456789.,만억조경해');
  }

  private loadArt(): void {
    for (const name of STROKES) this.wantStroke(name);
    for (const name of STAGE_PARTICLES) {
      const image = new Image();
      image.onload = () => {
        this.particles.set(name, image);
      };
      image.src = assetUrl(`${name}.webp`);
    }
    {
      const image = new Image();
      image.onload = () => {
        this.gate = image;
      };
      image.src = assetUrl(sprites.gate.file);
    }
    {
      const image = new Image();
      image.onload = () => {
        this.gateTrue = image;
      };
      image.src = assetUrl(sprites.gateTrue.file);
    }
    for (const info of Object.values(sprites.hall)) {
      const image = new Image();
      image.onload = () => {
        this.props.set(info.file, image);
      };
      image.src = assetUrl(info.file);
    }
    {
      const image = new Image();
      image.onload = () => {
        this.nascent = image;
      };
      image.src = assetUrl(sprites.nascent.nascent.file);
    }
    // 비무 대결 띠. 막대의 틀, 초상 테, 청동 원판, 이름패다
    for (const [key, info] of Object.entries(sprites.hud)) {
      const image = new Image();
      image.onload = () => {
        this.hud.set(key, image);
      };
      image.src = assetUrl(info.file);
    }
    // 제자 그림은 하계의 문파가 열릴 때만 필요하다. 입문 직후와 선계에서는 가공하지 않는다.
    this.crowdPending = true;
  }

  private loadCrowd(): void {
    this.crowdPending = false;
    for (const key of Object.keys(sprites.disciple) as DiscipleKey[]) {
      const image = new Image();
      image.onload = () => {
        this.crowd.set(key, muted(image));
      };
      image.src = assetUrl(sprites.disciple[key].file);
    }
  }

  /**
   * 배경은 쓸 때 받는다. 아홉 장을 처음에 다 받으면 첫 화면이 늦다.
   * 받는 동안에는 전의 배경이 그대로 보이다가, 다 받으면 겹쳐 넘어간다.
   */
  private wantBackground(file: string): void {
    if (this.backgrounds.has(file)) return;
    this.backgrounds.set(file, null);
    const image = new Image();
    image.onload = () => {
      this.backgrounds.set(file, image);
    };
    image.src = assetUrl(file);
  }

  /** 상대의 그림을 받아 둔다. 받았으면 그것을, 아직이면 null을 돌려준다 */
  private wantFoe(info: SpriteInfo): FoeArt | null {
    const have = this.foeArt.get(info.file);
    if (have) return have.image.complete && have.image.naturalWidth > 0 ? have : null;
    // 장시간 자동 비무에서도 대기·공격·피격·인사 세 사람 분량만 남긴다.
    if (this.foeArt.size >= 12) this.foeArt.delete(this.foeArt.keys().next().value!);
    const image = new Image();
    this.foeArt.set(info.file, { image });
    image.onerror = () => window.setTimeout(() => {
      if (this.foeArt.get(info.file)?.image === image) this.foeArt.delete(info.file);
    }, 5000);
    image.src = assetUrl(info.file);
    return null;
  }

  private wantHero(info: Pick<SpriteInfo, 'file'>): HTMLImageElement | null {
    const have = this.hero.get(info.file);
    if (have) return have.complete && have.naturalWidth > 0 ? have : null;
    const image = new Image();
    this.hero.set(info.file, image);
    image.onerror = () => window.setTimeout(() => {
      if (this.hero.get(info.file) === image) this.hero.delete(info.file);
    }, 5000);
    image.src = assetUrl(info.file);
    return null;
  }

  /** 돌파를 준비할 때 다음 옷을 읽어 둔다. 새 자세가 늦으면 직전 옷으로 동작을 잇는다. */
  private dressFor(realm: number, pose: Pose, gathering: boolean): void {
    const next = DRESS_BY_REALM[realm];
    if (this.preparedCostume !== next) {
      this.preparedCostume = next;
      const keep = new Set(Object.values(sprites.heroes[this.costume] ?? {}).map(frame => frame.file));
      if (this.dressedRealm >= 0) keep.add(meditationArt[this.dressedRealm].file);
      for (const file of this.hero.keys()) if (!keep.has(file)) this.hero.delete(file);
      for (const frame of Object.values(sprites.heroes[next])) this.wantHero(frame);
    }
    if (this.dressedRealm === realm) return;
    const ready = this.entered && pose === 'meditate' && this.wantHero(meditationArt[realm]);
    if (this.dressedRealm >= 0 && (gathering || (!ready && !this.wantHero(sprites.heroes[next][pose])))) return;
    this.dressedRealm = realm;
  }

  /**
   * 그리는 코드는 배율 1일 때의 길이로 적는다.
   * 화면을 키우면 캔버스의 변환에 배율을 곱해 무대 전체가 같은 비율로 커진다.
   */
  private resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.clientWidth = this.canvas.clientWidth || 600;
    this.scale = drawScale(this.clientWidth);
    this.reserved.at = -Infinity;
    this.width = this.clientWidth / this.scale;
    this.canvas.width = Math.round(this.clientWidth * ratio);
    this.canvas.height = Math.round(HEIGHT * this.scale * ratio);
    this.canvas.style.height = `${HEIGHT * this.scale}px`;
    this.ctx.setTransform(ratio * this.scale, 0, 0, ratio * this.scale, 0, 0);
    this.ctx.imageSmoothingQuality = 'high';
  }

  /** 깊은 폐관에서 돌아왔다. 주인공이 폐관실에서 걸어 나온다 */
  comeBack(now: number): void {
    this.returning = this.calm ? null : { born: now };
    this.rings.push({ born: now + (this.calm ? 0 : RETURN_MS), reach: 120, life: 700, aura: true });
  }

  /** 강화 버튼을 눌렀을 때 무대가 답한다. 기운이 한 번 퍼진다 */
  pulse(now: number): void {
    if (now - this.lastPulse < 90) return;
    this.lastPulse = now;
    this.rings.push({ born: now, reach: 64, life: 420, aura: true });
  }

  private palette(): StagePalette {
    return stagePalette(this.immortal);
  }

  /** 감쇠하는 붓 떨림을 건다. 연출 줄이기에서는 흔들지 않는다 */
  private triggerShake(now: number, duration: number, power: number): void {
    if (this.calm) return;
    if (this.shake) {
      const rem = 1 - (now - this.shake.born) / this.shake.duration;
      if (rem > 0 && this.shake.power * rem * rem > power) return;
    }
    this.shake = { born: now, duration, power };
  }

  clearFinish(): void {
    this.victoryGlow = -Infinity;
    this.impact = null;
    this.strike = null;
    this.ult = null;
    this.ultCutin = null;
    this.opening = null;
    this.entrance = null;
    this.canvas.classList.remove('show-form', 'showdown');
    if (!this.finish) return;
    this.finish = null;
    this.hitstopUntil = 0;
    this.zoomPunch = null;
    this.shake = null;
  }

  onEvents(events: G.GameEvent[], now: number): void {
    const learned = awakenings(events);
    for (const e of events) {
      const moment = momentKindOf(e);
      if (moment) {
        // 연속 돌파가 숙련·대성에서 끝나도 같은 묶음에서 건넌 초입의 연출을 이어 간다.
        if (moment === 'minor' && this.scene?.born === now && this.scene.kind === 'major') continue;
        if (e.type === 'ascend') this.immortal = true;
        // 몸을 새로 짓거나 세계가 바뀌면 앞 비무의 결과와 피해 숫자·컷인·바닥 자국을 걷는다
        if (e.type === 'rebirth' || e.type === 'ascend' || e.type === 'tribulation') {
          this.clearFinish();
          this.floaters = [];
          this.forms = [];
          this.formAt = 0;
          this.zoomPunch = null;
          this.hitstopUntil = 0;
          this.groundMark = null;
          this.kalpaScorches = [];
          this.bolts.length = 0;
          this.flecks = [];
        }
        // 연출을 줄였을 때는 그어진 획이 나타나는 것으로 이 순간을 알린다. 퍼지는 고리는 더하지 않는다
        this.scene = { born: now, kind: moment, burst: false, stamped: false, angle: Math.random() * Math.PI * 2 };
        // 천하제일은 가로 한 획이 마르면서 문이 드러나고, 선계의 문은 세로 빛 틈과 함께 드러난다
        if (moment === 'summit') this.gateBorn = this.calm ? -Infinity : now + MOMENT_TIMING.summit.stampAt;
        if (moment === 'gate') this.gateBorn = this.calm ? -Infinity : now;
        // 천겁. 번개 아홉 줄기가 차례로 떨어지고, 떨어질 때마다 아홉 점이 금니로 바뀐다
        if (moment === 'kalpa') {
          this.kalpaScorches = [];
          this.bolts.length = 0;
          if (!this.calm) {
            for (let j = 0; j < B.KALPA_BOLTS; j++) {
              this.bolts.push({ born: now + kalpaBoltAt(j), seed: j * 7.31 + 1.7, index: j, struck: false });
            }
          }
        }
      } else if (e.type === 'unlock') {
        // 새로 선 전각은 올라오는 장면을 그린다
        const risen: HallKey[] =
          e.what === 'weapon'
            ? ['hall-forge']
            : e.what === 'halls'
              ? ['hall-pharmacy', 'hall-training']
              : e.what === 'escort'
                ? ['hall-escort']
                : e.what === 'library'
                  ? ['hall-library']
                  : e.what === 'seclusion'
                    ? ['hall-seclusion']
                    : e.what === 'cave'
                      ? ['hall-vault']
                      : [];
        for (const key of risen) this.hallBorn.set(key, now);
      } else if (e.type === 'hall' && hallForm(e.level) !== hallForm(e.level - 1)) {
        const spot = HALL_SPOTS.find(spot => spot.id === e.hall);
        if (spot) this.hallBorn.set(spot.key, now);
      } else if (e.type === 'warStart' || e.type === 'conquest') {
        // 출정하면 행렬이 깃발을 들고 나가고, 복속시키면 돌아온다. 몰려서 일어나면 마지막 둘만 보인다
        if (!this.calm) {
          if (this.marches.length >= 2) this.marches.pop();
          this.marches.push({ out: e.type === 'warStart', born: -1 });
        }
        // 출정하면 맞수의 깃발이 오른쪽 끝에 서고, 복속시키면 쓰러진다
        if (e.type === 'warStart') {
          this.bannerBorn = this.calm ? -Infinity : now;
          this.bannerFall = null;
        } else if (!this.calm) {
          this.bannerFall = { rival: e.rival, born: now, from: this.bannerTilt };
        }
        if (e.type === 'conquest') for (let i = 0; i < 2; i++) this.rings.push({ born: now + i * 160, reach: 170, life: 800, aura: true });
      } else if (e.type === 'branch') {
        for (let i = 0; i < 2; i++) this.rings.push({ born: now + i * 160, reach: 170, life: 800, aura: true });
      } else if (e.type === 'fortune' && e.phase === 'taken') {
        this.fortuneTaken = now;
        this.rareGlow = e.rare && !this.calm ? { born: now, spot: 0 } : null;
      } else if (e.type === 'forge' || e.type === 'artifact' || e.type === 'guard') {
        this.rings.push({ born: now, reach: 110, life: 600, aura: true });
      } else if (e.type === 'lightningTemper') {
        // 인뢰 세례: 천겁 번개를 끌어내려 단련한다. 단계가 오를수록 떨어지는 줄기가 늘어난다(1~3줄기)
        this.rings.push({ born: now, reach: 150, life: 720, aura: true });
        if (!this.calm) {
          const count = Math.min(3, Math.ceil((e.index + 1) / 2));
          for (let j = 0; j < count; j++) {
            this.bolts.push({ born: now + j * 140, seed: (e.index * 3 + j) * 5.71 + 2.3, index: -1, struck: false });
          }
          this.triggerShake(now, SHAKE_FINISHER_MS, SHAKE_FINISHER_PX);
        }
      } else if (e.type === 'duelStart') {
        // 다음 비무가 시작되면 앞 비무 막타의 바닥 자국이 마른다
        if (this.groundMark && this.groundMark.dryAt === 0) this.groundMark.dryAt = now;
        this.clearFinish();
        if (!this.calm && arenaFor(e.foe, e.repeat)) this.opening = { foe: e.foe, born: now };
        if (this.entered && !this.calm && !e.repeat) {
          const file = entranceFile(e.foe);
          if (file) this.entrance = { foe: e.foe, born: now, file, image: sceneImage(file) };
        }
      } else if (e.type === 'duelEnd') {
        this.entrance = null;
        this.strike = null;
        if (this.ultCutin) this.ultCutin.duration = finishCutin(now - this.ultCutin.born);
        if (e.repeat) continue;
        this.floaters = this.floaters.filter((f) => f.kind !== 'hit');
        if (this.calm) continue;
        const first = !!e.firstVictory;
        this.finish = { foe: e.foe, born: now, reason: e.reason, first };
        if (!e.won) continue;
        this.victoryGlow = now + (first ? FIRST_VICTORY_BEAT_MS : VICTORY_BEAT_MS);
        const fit = Math.max(0.6, Math.min(1, this.width / 620));
        const foeX = this.width * (fit < 1 ? 0.76 : 0.72);
        const ground = Math.round(HEIGHT * GROUND_RATIO);
        this.groundMark = { x: foeX, y: ground - 5 * fit, size: 118 * fit, angle: (Math.random() - 0.5) * 0.6, dryAt: 0 };
        this.splash(foeX, ground - 92 * fit, 1, 'finisher', fit, now);
        if (this.entered) this.strike = { born: now, weight: 'finisher', to: foeX / this.width };
        this.triggerShake(now, SHAKE_FINISHER_MS, SHAKE_FINISHER_PX);
        this.hitstopNow = now;
        this.hitstopUntil = Math.max(this.hitstopUntil, now + (first ? 96 : HITSTOP_WIN_MS));
        this.zoomPunch = {
          born: now, ms: first ? 460 : ZOOM_WIN_MS, peak: first ? 1.055 : 1.024,
          cx: this.width * 0.56, cy: ground - 95, vignette: first,
        };
      } else if (e.type === 'ultimate') {
        this.ult = { born: now, damage: e.damage, struck: false };
        this.floaters = this.floaters.filter(f => f.kind !== 'hit');
      } else if (e.type === 'tourStart') {
        this.clearFinish();
        this.rings.push({ born: now, reach: 150, life: 700, aura: true });
      } else if (e.type === 'milestone') {
        if (this.rings.at(-1)?.born !== now) this.rings.push({ born: now });
        // 한 권에서 여러 단계를 넘으면 마지막 이름만 남긴다.
        if (learned.get(e.skill)?.last === e) {
          this.formAt = Math.max(now, this.formAt + FORM_GAP_MS);
          this.forms.push({ text: e.form, at: this.formAt });
        }
      } else if (e.type === 'meridian' || e.type === 'manual' || e.type === 'relic' || e.type === 'spring' || e.type === 'pill' || (e.type === 'beast' && e.milestone)) {
        this.rings.push({ born: now });
      }
    }
  }

  draw(s: G.GameState, now: number): void {
    if (Math.abs((this.canvas.clientWidth || this.clientWidth) - this.clientWidth) > 1 || Math.abs(drawScale(this.clientWidth) - this.scale) > 0.001) {
      this.resize();
    }
    const ctx = this.ctx;
    const w = this.width;
    const ground = Math.round(HEIGHT * GROUND_RATIO);
    const t = now / 1000;
    const dt = Math.min(0.05, Math.max(0, (now - this.lastDraw) / 1000));
    this.lastDraw = now;
    this.immortal = s.ascended;
    if (this.entered && s.ascended) {
      if (!this.trialPrepared && G.tribulationUnlocked(s)) {
        this.trialPrepared = true;
        trialFiles.forEach(file => sceneImage(file));
        if (s.guard) sceneImage(mirrorFile);
      }
      if (!this.gatePrepared && (s.rank >= B.IMMORTAL_FOE + B.IMMORTAL_RANK_BOTTOM - 1 || G.trueSummitReached(s))) {
        this.gatePrepared = true;
        gateFiles.forEach(file => sceneImage(file));
      }
    }
    // 표지를 걷고 절초를 배운 뒤에만 이 세계의 그림을 준비한다.
    if (this.entered && !this.calm && G.ultUnlocked(s) && this.formArt?.immortal !== s.ascended) {
      const image = new Image();
      image.src = assetUrl(s.ascended ? 'cutin-dragon.webp' : 'cutin-phoenix.webp');
      this.formArt = { immortal: s.ascended, image };
    }
    if (this.calm) this.impact = null;
    const pal = stagePalette(s.ascended);
    if (s.duel && this.finish) this.clearFinish();
    // 피해는 이미 판정됐다. 대결 띠와 재사용 대기시간은 두고 무대의 공방만 늦춘다.
    if (this.ult && this.ult.born !== this.ultCutin?.born) {
      // 그림이 늦게 도착해도 읽던 이름과 피해량이 도중에 옆으로 튀지 않는다.
      const image = this.formArt?.image;
      this.ultCutin = {
        born: this.ult.born, label: ultFormTitle(s), damage: formatNumber(this.ult.damage),
        quiet: this.calm || !!s.duel?.repeat, duration: s.duel ? CUTIN_MS : finishCutin(0),
        image: image?.complete && image.naturalWidth > 0 ? image : undefined,
      };
      this.canvas.classList.add('show-form');
    }
    if (this.ultCutin && this.calm) this.ultCutin.quiet = true;
    const card = this.ultCutin;
    const cutin = card && cutinFrame(now - card.born, card.duration, card.quiet);
    if (card && !cutin && now >= card.born) {
      this.ultCutin = null;
      this.canvas.classList.remove('show-form');
    }
    if (!s.duel || this.ultCutin?.quiet || (this.ult && now - this.ult.born >= ULT_STROKE_MS)) this.ult = null;
    const ultAge = this.ult ? Math.max(0, now - this.ult.born) : -1;
    const ending = this.finish && finishFrame(now - this.finish.born, this.finish.reason, this.finish.first, this.calm, !!arenaFor(this.finish.foe));
    if (!ending) this.finish = null;
    // 히트스톱 동안에는 전투 동작과 먹물 방울만 잠깐 멈춰 타격의 무게를 살린다
    const frozen = !this.calm && now < this.hitstopUntil;
    const combatNow = frozen ? this.hitstopNow : now;
    const combatDt = frozen ? 0 : dt * formSpeed(ultAge);

    // 결정적 순간의 진행. timing.ts의 시간표와 calm 규칙을 momentFrame이 한곳에서 계산한다
    let mf: MomentFrame | null = null;
    if (this.scene) {
      mf = momentFrame(this.scene.kind, now - this.scene.born, this.calm);
      if (!mf) {
        if (this.scene.kind === 'kalpa') this.kalpaScorches = [];
        this.scene = null;
      }
    }
    const scene = this.scene;
    const gather = mf ? mf.gather : 0;
    const afterGather = scene && mf && mf.phase !== 'gather' ? (this.calm ? now - scene.born : now - scene.born - MOMENT_TIMING[scene.kind].gatherMs) : -1;

    // 좁은 화면에서는 인물을 줄이고 사이를 벌린다
    const fit = Math.max(0.6, Math.min(1, w / 620));
    const heroX = w * (fit < 1 ? 0.34 : 0.4);
    const foeX = w * (fit < 1 ? 0.76 : 0.72);
    const duel = s.duel;
    const hero = G.heroStats(s);
    const foeStats = duel && G.duelFoeStats(duel);
    const motion = this.motion.advance(duel, combatDt, hero.spd, foeStats?.spd ?? 0, foeX - heroX, fit, this.calm,
      this.entered && !this.ult);
    const breath = G.breathActive(s);
    const realm = Math.min(AURA.length - 1, Math.floor(s.stage / B.SUBSTAGE_NAMES.length));
    // 반복전은 가벼운 궤적만 쓴다. 표지와 수련 중에는 비무용 그림을 받지 않는다.
    const technique = this.entered && duel && !duel.repeat && !this.calm ? techniqueFor(realm) : null;
    if (technique) {
      this.wantStroke(`duel-ink-${technique}`);
      this.wantStroke('duel-ink-burst');
      this.wantStroke('duel-dust');
    }
    if (this.calm || motion?.started || (this.strike?.weight !== 'finisher' && (!technique || this.ult))) this.strike = null;

    // 터지는 순간과 세게 맞은 순간에는 감쇠하는 붓 떨림이 돌고, 절초·승리·천겁 아홉째에는 살짝 당겨졌다 풀린다
    ctx.save();
    let zoomVignette = 0;
    if (this.zoomPunch && !this.calm) {
      const zAge = now - this.zoomPunch.born;
      if (zAge >= this.zoomPunch.ms) {
        this.zoomPunch = null;
      } else {
        const z = zoomPunchAt(zAge, this.zoomPunch.ms, this.zoomPunch.peak);
        if (z > 1.0001) {
          ctx.translate(this.zoomPunch.cx, this.zoomPunch.cy);
          ctx.scale(z, z);
          ctx.translate(-this.zoomPunch.cx, -this.zoomPunch.cy);
        }
        if (this.zoomPunch.vignette) {
          zoomVignette = Math.max(0, 1 - zAge / 260) * 0.24;
        }
      }
    }
    if (this.shake && !this.calm) {
      const sAge = now - this.shake.born;
      if (sAge >= this.shake.duration) {
        this.shake = null;
      } else {
        const off = shakeAt(sAge, this.shake.power, this.shake.duration);
        if (Math.abs(off.x) > 0.01 || Math.abs(off.y) > 0.01) {
          ctx.fillStyle = pal.paper;
          ctx.fillRect(0, 0, w, HEIGHT);
          ctx.translate(off.x, off.y);
        }
      }
    }

    // 대면할 상대의 한 장만 준비한다. 결전지 로드 중이나 실패 시에는 평소 무대가 남는다.
    const arena = duel ? arenaFor(duel.foe, duel.repeat, duel.tour) : this.finish ? arenaFor(this.finish.foe) : undefined;
    // 다음 상대의 한 장만 준비한다. 비무첩을 열지 않고 도전해도 첫 박자에 쓸 수 있다.
    if (this.entered && !this.calm && !duel && G.duelUnlocked(s) && !G.allFoesBeaten(s)) {
      const file = entranceFile(s.rank);
      if (file) sceneImage(file);
    }
    const next = arena ?? (!duel && G.duelUnlocked(s) && !G.allFoesBeaten(s) ? arenaFor(s.rank) : undefined);
    if (this.entered && next) {
      this.wantBackground(arenaFile(next));
      if (!this.calm) {
        this.wantBackground(showdownFile(next));
        const actions = sprites.rivalActions[next.id];
        this.wantFoe(actions.attack);
        this.wantFoe(actions.bow);
      }
    }
    // 복귀 중이던 비무에는 등장 장면을 재생하지 않는다. 늦게 도착한 그림은 다음 판에서 쓴다.
    const intro = this.opening;
    const faces = intro && arena && this.backgrounds.get(showdownFile(arena));
    const heroArt = card ? card.image : this.formArt?.image;
    // 같은 프레임의 도전 입력은 requestAnimationFrame의 시각보다 몇 ms 늦을 수 있다.
    // 아직 첫 획도 못 그린 대면을 끝난 장면으로 지우지 않는다.
    const introAge = intro ? Math.max(0, now - intro.born) : -1;
    const frame = intro && arena && !this.calm && !card?.quiet &&
      (duel?.foe === intro.foe || (cutin && this.finish?.foe === intro.foe))
      ? openingFrame(introAge, card ? Math.max(0, now - card.born) : undefined, card?.duration) : null;
    const clash = faces && heroArt?.naturalWidth ? frame : null;
    if (intro && (!frame || (!clash && (introAge > 320 || card)))) this.opening = null;
    if (intro) this.canvas.classList.toggle('showdown', !!clash);
    const finalStand = !!arena && !!duel && !!foeStats && lastStand(duel.foeHp, foeStats.hp);
    const plate = arena && this.backgrounds.get(arenaFile(arena));
    if (!plate || motion?.started) this.arenaSince = null;
    if (plate && motion && this.arenaSince === null) this.arenaSince = now;
    const age = this.arenaSince === null ? 0 : (now - this.arenaSince) / 1000;
    const opacity = (this.calm ? 1 : Math.min(1, age / 0.28)) * (ending?.alpha ?? 1);
    if (!plate || opacity < 1) {
      const bg = backgroundFor(s);
      this.drawBackground(w, ground, bg, now, pal);
      this.drawSkyAtmosphere(w, bg, t, s.ascended, breath, heroX, ground - 72 * fit, pal);
      // 문을 넘은 뒤에는 문이 보이지 않는다
      // 선방 1위를 꺾으면 같은 자리에 선계의 문이 열린다
      if ((G.summitReached(s) && !s.ascended) || G.trueSummitReached(s)) this.drawGate(w, now, s.ascended, mf);
      // 문이 열려 있으면 등선의 치솟는 획을 미리 받아 둔다. 문을 넘는 순간에 청하면 420ms의 획에 대지 못한다
      if (G.summitReached(s) && !s.ascended) this.wantStroke('stroke-rise');
      // 선계에는 하계의 전각과 제자가 없다. 문파가 올리는 향화의 연기만 구름 너머에서 올라온다
      if (s.ascended) {
        this.marches.length = 0;
        this.drawIncense(w, s, now);
        if (G.furnaceUnlocked(s)) this.drawFurnace(w, s, now, pal);
      }
      this.drawMist(w, bg, now);
      if (!s.ascended) this.drawSect(w, ground, s, now, pal);
      this.drawForegroundAtmosphere(w, bg, t, s.ascended, pal);
    }
    if (plate && arena && opacity > 0) {
      if (this.canvas.dataset.arena !== arena.id) this.canvas.dataset.arena = arena.id;
      drawArena(ctx, plate, arena, w, HEIGHT, ground, foeX, fit, opacity,
        t, age, finalStand, this.calm);
    } else if (this.canvas.dataset.arena) {
      delete this.canvas.dataset.arena;
    }

    // 기운이 모이는 동안 둘레가 어두워져서 기운이 도드라진다 (천겁은 먹구름 덮임으로 따로 그린다)
    if (mf && mf.kind !== 'kalpa' && mf.dim > 0.005) {
      ctx.fillStyle = `rgba(30, 28, 25, ${0.4 * mf.dim})`;
      ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
    }

    // 바닥에 남는 자국(비무 막타 자국 0.12, 천겁 그을린 자국 0.18). 인물보다 먼저 그린다
    this.drawGroundMarks(ground, heroX, fit, now, mf, pal);

    // 공격 동작. 실제 피해는 틱마다 이어지고, 동작은 보기 좋은 빠르기로만 보여 준다
    // 시작 사건에서만 입장한다. 저장에서 이어 받은 비무나 절초가 끝난 뒤에 다시 나타나지 않는다.
    const entryAge = this.entrance ? Math.max(0, (now - this.entrance.born) / 1000) : Infinity;
    if (!duel || duel.foe !== this.entrance?.foe || this.calm || this.ult || card || entryAge >= 1.05) this.entrance = null;
    const entry = this.entrance;
    if (entry && !entry.image && entryAge < .32) entry.image = sceneImage(entry.file);
    const wind = entry && duel ? windFrame(duel, entryAge, this.calm) : undefined;
    const arrival = entry && duel ? arrivingMaster(duel, entryAge, this.calm) : undefined;
    const banner = arrival && entry?.image ? masterLayout(w, fit, entryAge) : null;
    let pose: Pose = 'meditate';
    let heroShift = 0;
    let foeShift = 0;
    let foeStruck = false;
    let swing = -1;
    let slashTurn = 0;
    if (duel && motion) {
      if (motion.started) {
        if (this.groundMark && this.groundMark.dryAt === 0) this.groundMark.dryAt = now;
        this.foeFlash = this.heroFlash = -Infinity;
        this.floaters = this.floaters.filter(f => f.kind !== 'hit');
        this.impact = null;
      }
      heroShift = motion.heroShift;
      foeShift = motion.foeShift - (wind?.slide ?? 0) * fit;
      swing = motion.hero.swing;
      slashTurn = Math.abs(motion.hero.index % 2);
      if (motion.hero.hit && !this.ult) {
        this.foeFlash = now;
        const hitDmg = (hero.atk * hero.spd) / motion.hero.beat;
        const formBurst = G.milestoneCount(s.skills.swordArt) > 0 && motion.hero.index % 4 === 3;
        const weight = duel.repeat ? 'light' : hitWeight({ damage: hitDmg, foeHp: duel.foeHp, formBurst });
        if (this.entered) {
          const cue = duel.repeat ? 'repeat' : motion.move === 'counter' ? 'counter' : techniqueFor(realm);
          this.onHit?.(cue, weight === 'heavy');
        }
        if (!this.calm && weight === 'heavy') {
          this.hitstopNow = now;
          this.hitstopUntil = Math.max(this.hitstopUntil, now + 42);
          this.triggerShake(now, 120, 1.6);
        }
        this.splash(foeX - foeShift, ground - 92 * fit, 1, weight, fit, now);
        if (technique) {
          this.strike = {
            born: now, weight, from: (heroX + heroShift) / w, to: (foeX - foeShift) / w,
            turn: slashTurn ? 1 : -1, style: technique, counter: motion.move === 'counter',
          };
        }
        const heavy = weight === 'heavy';
        if (!cutin && !clash) this.floaters = addFloater(this.floaters, {
          text: formatNumber(hitDmg),
          ...hitPosition(w, foeX - foeShift, ground, fit, heavy),
          born: now,
          color: pal.ink,
          size: heavy ? 17 : 15,
          kind: 'hit',
          heavy,
        });
      }
      if (this.ult) swing = -1;
      pose = this.ult ? (ultAge < 330 ? 'attack' : 'stance')
        : swing >= 0 ? 'attack' : motion.foe.recoil > 0 ? 'hit' : 'stance';
      foeStruck = now - this.foeFlash < FOE_FLASH_MS;
    } else {
      if (ending) {
        pose = ending.pose;
        heroShift = ending.heroShift * fit;
        foeShift = -ending.recoil * fit;
        swing = ending.swing;
        slashTurn = 1;
      }
    }

    // 잔상과 지면의 파편은 두 인물, 피해 숫자, 비무첩보다 뒤에 그린다.
    if (this.strike) {
      const frame = aftershockFrame(now - this.strike.born, this.strike.weight);
      if (frame) drawAftershock(ctx, this.strike, frame, w, ground, fit, s.ascended, this.duelInk, this.strokes.get('duel-dust'));
      else this.strike = null;
    }

    // 생사경에서는 기운이 화면 전체를 덮는다. 숨 쉬듯 짙어졌다 옅어진다
    if (realm === VEIL_REALM) {
      const breathe = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.7);
      const veil = ctx.createRadialGradient(heroX, ground - 90 * fit, 40 * fit, heroX, ground - 90 * fit, w * 0.95);
      veil.addColorStop(0, `rgba(${pal.glareRgb}, ${0.22 + 0.1 * breathe})`);
      veil.addColorStop(0.35, `rgba(${auraOf(realm)}, ${0.1 + 0.06 * breathe})`);
      veil.addColorStop(1, `rgba(${auraOf(realm)}, ${0.2 + 0.08 * breathe})`);
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, HEIGHT);
    }

    // 폐관에서 돌아오는 길. 폐관실 문 앞에서 제자리까지 걸어 나온다. 폐관실이 서기 전이면 제자리에서 나타난다
    let walk = 1;
    let walkX = 0;
    let walkLift = 0;
    if (this.returning) {
      const p = (now - this.returning.born) / RETURN_MS;
      if (p >= 1 || duel) {
        this.returning = null;
      } else {
        // 처음에는 빠르고 다가올수록 느려진다
        walk = 1 - (1 - p) ** 2.2;
        pose = 'stance';
        const door = HALL_SPOTS.find((spot) => spot.key === 'hall-seclusion')!;
        if (door.open(s)) {
          walkX = (w * door.x - heroX) * (1 - walk);
          // 걸음마다 몸이 조금 오르내린다
          walkLift = (door.lift * (1 - walk) + Math.abs(Math.sin(p * Math.PI * 7)) * 3 * (1 - p)) * fit;
        }
      }
    }

    // 돌파 때는 옛 차림으로 기운을 모은다. 새 옷을 꺼낼 때까지 손끝과 부양 높이도 옛 자세에 맞춘다.
    const gathering = !this.calm && mf && mf.phase === 'gather' && mf.kind !== 'kalpa';
    this.dressFor(realm, pose, !!gathering);
    const seated = this.entered && pose === 'meditate';
    const dressedRealm = this.dressedRealm;
    const seat = meditationArt[dressedRealm];
    const seatedImage = seated ? this.wantHero(seat) : null;
    this.breathCycles = nextBreath(this.breathCycles, dt, breath, this.calm);
    const practice = seated ? meditationFrame(dressedRealm, this.breathCycles, breath, this.calm) : null;
    const hover = (practice?.lift ?? 0) * fit;

    // 주인공의 기운
    const auraX = heroX + heroShift + walkX;
    const auraY = ground - hover - walkLift - (pose === 'meditate' ? 46 : 78) * fit;
    const auraTime = this.calm ? 0 : t;
    const pulse = practice?.inhale ?? 0.5 + 0.5 * Math.sin(auraTime * (breath ? 6 : 1.6));
    // 돌파 장면에서는 기운이 작게 뭉쳤다가 터지면서 크게 번진다
    const squeeze = mf && !this.calm ? (gathering ? 1 - 0.5 * gather : 1 + 0.6 * Math.max(0, 1 - Math.max(0, afterGather) / 500)) : 1;
    const radius = (62 + Math.min(s.stage, 7) * 5 + pulse * (breath ? 9 : 4)) * fit * squeeze;
    const strength = Math.min(0.95, 0.2 + Math.min(s.stage, 8) * 0.035 + (breath ? 0.12 : 0) + (gathering ? 0.5 * gather : 0));
    // 받은 먹의 소용돌이를 기운색으로 물들여 돌린다. 줄기가 바깥으로 갈수록 시계 방향으로 감겨 있어
    // 시계 반대 방향으로 돌려야 줄기 끝이 끌려오며 기운이 뿜어져 나오는 것처럼 보인다. 숨을 고르는 동안은 빨리 돈다.
    // 크기를 달리한 두 겹을 다른 빠르기로 돌려 한 장을 돌리는 티가 나지 않게 한다.
    // 아래에는 지금까지의 둥근 빛을 옅게 깔아 소용돌이의 빈틈이 하얗게 뚫려 보이지 않게 한다
    const swirl = this.ink('aura-swirl', `rgb(${auraOf(realm)})`);
    const glow = ctx.createRadialGradient(auraX, auraY, radius * 0.15, auraX, auraY, radius);
    const under = swirl ? AURA_UNDER : 1;
    glow.addColorStop(0, `rgba(${auraOf(realm)}, ${strength * under})`);
    glow.addColorStop(0.7, `rgba(${auraOf(realm)}, ${strength * 0.45 * under})`);
    glow.addColorStop(1, `rgba(${auraOf(realm)}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(auraX, auraY, radius, 0, Math.PI * 2);
    ctx.fill();
    if (swirl) {
      const turn = practice?.turn ?? auraTime * (breath ? 0.9 : 0.22);
      const layers: [number, number, number][] = [
        [AURA_SWIRL_REACH, -turn, AURA_SWIRL_ALPHA],
        [AURA_SWIRL_REACH * 0.62, -turn * 1.7 + 2.1, AURA_SWIRL_ALPHA * 0.8],
      ];
      for (const [reach, angle, alpha] of layers) {
        const size = radius * reach * 2;
        ctx.save();
        ctx.translate(auraX, auraY);
        ctx.rotate(angle);
        ctx.globalAlpha = Math.min(1, strength * alpha);
        ctx.drawImage(swirl, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    if (walk >= 1 && !gathering) {
      const victory = ending?.victory ?? 0;
      const size = practice ? practice.haloRadius * fit : Math.min(radius, 98 * fit) * (0.9 + victory * 0.19);
      const center = practice ? ground - hover - practice.haloHeight * fit : auraY - (pose === 'meditate' ? 25 : 5) * fit;
      drawRealmAura(ctx, realm, auraX, center, size, auraTime, !!duel, victory);
    }
    // 뚫은 경맥은 기운의 둘레를 도는 점으로 보인다
    // 받은 기운 방울을 기운의 색으로 물들여 쓴다. 전에는 동그라미 점이었다
    for (let i = 0; i < s.meridians; i++) {
      const angle = auraTime * 0.8 + (i / B.MERIDIANS.length) * Math.PI * 2;
      const mx = auraX + Math.cos(angle) * radius * 0.82;
      const my = auraY + Math.sin(angle) * radius * 0.82;
      const drop = this.ink(MOTES[i % MOTES.length], `rgb(${auraOf(realm)})`);
      if (drop) {
        const size = 9 * fit;
        ctx.drawImage(drop, mx - size / 2, my - size / 2, size, (size * drop.height) / drop.width);
      } else {
        ctx.beginPath();
        ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${auraOf(realm)})`;
        ctx.fill();
      }
    }

    this.drawMotes(auraX, auraY, radius * 0.8, practice ? this.breathCycles * 5 : auraTime, s, pal);
    if (!this.calm && mf?.kind === 'major') drawRealmBurst(ctx, realm, heroX, auraY, fit, mf);

    // 사방의 기운이 주인공에게 빨려 든다
    if (gathering) {
      ctx.fillStyle = `rgb(${auraOf(realm)})`;
      for (let i = 0; i < 30; i++) {
        const angle = i * 2.4 + gather * 3.2;
        const dist = (1 - gather) ** 1.6 * (150 + (i % 5) * 34) + 12;
        ctx.globalAlpha = Math.min(1, gather * 1.6);
        ctx.beginPath();
        ctx.arc(heroX + Math.cos(angle) * dist, auraY + Math.sin(angle) * dist * 0.7, 1.4 + (i % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (scene && mf && mf.phase !== 'gather' && !scene.burst) {
      scene.burst = true;
      for (const delay of burstRingDelays(this.calm)) this.rings.push({ born: now + delay });
      if (!this.calm) {
        this.burst(heroX, auraY, 34, now);
        this.triggerShake(now, 320, 4.5);
      }
    }
    if (scene && mf && mf.phase === 'dry' && !scene.stamped) {
      scene.stamped = true;
      // 등선(3-4): 치솟는 세로 획의 끝에서 금박이 흩날린다 (calm에서는 생략)
      if (mf.kind === 'ascend' && !this.calm) {
        for (let i = 0; i < 22; i++) {
          const spread = (Math.random() - 0.5) * Math.PI * 1.1;
          const speed = 35 + Math.random() * 115;
          this.flecks.push({
            // 받은 획은 위로 가며 오른쪽으로 기운다. 금박은 획이 끝난 자리에서 난다
            x: (this.strokes.has('stroke-rise') ? riseBox(heroX, ground, ground + 12).tipX : heroX) + (Math.random() - 0.5) * 28 * fit,
            y: 10 + Math.random() * 24,
            vx: Math.sin(spread) * speed,
            vy: Math.cos(spread) * speed * 0.45 + 14,
            born: now,
            life: 750 + Math.random() * 550,
            size: (4.2 + Math.random() * 3.8) * fit,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    let info = sprites.heroes[this.costume][pose];
    let image = this.wantHero(info);
    let unit = COSTUME_UNIT[this.costume];
    if (seatedImage) {
      image = seatedImage;
      info = { file: seat.file, width: image.naturalWidth, height: image.naturalHeight, sourceHeight: seat.height, anchorX: .5 };
      unit = 1;
    }
    let move: HeroMove | undefined;
    // 같은 옷의 세 자세만 준비한다. 다음 옷을 읽는 동안은 기존 동작을 유지한다.
    if (technique && motion && this.costume === costumeFor(s.stage)) {
      const poses = sprites.heroMotions[this.costume];
      this.wantHero(poses.strike);
      this.wantHero(poses.evade);
      this.wantHero(poses.counter);
      const action = motion.move;
      // 검기는 기존의 들어 올리는 자세에서 뻗는 자세로 넘어간다.
      const raising = action === 'strike' && technique === 'sword' && motion.hero.phase < 0.13;
      if (action && !raising) {
        const frame = this.wantHero(poses[action]);
        if (frame) {
          move = action;
          info = poses[action];
          image = frame;
          // 같은 줄의 세 동작은 같은 비율로 그려서, 몸을 낮출 때 키도 함께 낮아진다.
          unit = 149 / poses.strike.sourceHeight;
        }
      }
    }
    if (this.canvas.dataset.heroMove !== move) {
      if (move) this.canvas.dataset.heroMove = move;
      else delete this.canvas.dataset.heroMove;
    }
    if (motion?.foe.hit && move === 'evade') this.onHit?.('evade', false);
    if (motion?.foe.hit && move !== 'evade' && !this.ult) {
      this.heroFlash = now;
      this.splash(heroX + heroShift, ground - 86 * fit, -1, 'light', fit, now);
    }
    if (!image && (pose === 'hit' || pose === 'attack')) {
      info = sprites.heroes[this.costume].stance;
      image = this.wantHero(info);
    }
    // 발밑의 옅은 그림자. 인물이 바닥에 붙어 보이게 한다
    if (image || duel || ending) {
      ctx.fillStyle = `rgba(${pal.inkRgb}, 0.16)`;
      ctx.beginPath();
      // 떠 있을 때는 그림자가 작고 옅다
      const lifted = hover > 0 ? 0.72 : 1;
      if (walk >= 1) {
        ctx.ellipse(heroX + heroShift, ground + 2, (move === 'counter' ? 69 : move ? 57 : pose === 'meditate' ? 50 : 44) * fit * lifted, 7 * fit * lifted, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const opponent = duel ?? this.finish;
      if (opponent) {
        ctx.globalAlpha = ending?.alpha ?? 1;
        ctx.beginPath();
        ctx.ellipse(foeX - foeShift, ground + 2, foeLook(opponent.foe, duel?.tour).shadow * fit, 7 * fit, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    // 등장 문양은 두 사람 뒤에 깐다. 파고드는 주먹까지 가리지 않게 한다.
    if (wind && entry) drawWind(ctx, wind, foeX, ground, fit, entry.image);
    if (arrival) drawArrival(ctx, arrival, foeX - foeShift, ground, fit, entryAge, this.ink('stroke-ring', '#ffda83'));

    // 주인공
    if (image) {
      // 멀리 있을 때는 작고 옅다. 그림은 오른쪽을 보고 있어서 걸어 나올 때는 뒤집는다
      const near = walk >= 1 ? 1 : 0.42 + 0.58 * walk;
      const size = (pose === 'meditate' && !seatedImage ? MEDITATE_SCALE[this.costume] : 1) * fit * near;
      // 합체에 오르면 등 뒤에 법상이 뜬다. 가장 먼저 그려서 모든 것의 뒤에 선다
      if (s.ascended && s.stage >= B.STAGE_BRANCH && walk >= 1) {
        const form = sprites.heroes[this.costume].stance;
        const giant = this.wantHero(form);
        if (giant) {
          const breathe = this.calm ? 1 : 0.86 + 0.14 * Math.sin(now / 2300);
          this.drawSprite(giant, form, heroX - DHARMA.back * fit, ground + DHARMA.drop * fit, DHARMA.scale * fit, false, DHARMA.alpha * breathe, COSTUME_UNIT[this.costume]);
        }
      }
      if (practice && !mf) {
        const leaf = this.particles.get(dressedRealm < 2 ? 'fx-leaf-0' : dressedRealm % 2 ? 'fx-petal-0' : 'fx-petal-1');
        drawBreathField(ctx, practice, auraX, ground + 1, fit, leaf);
      }
      // 분신이 하계를 맡으면 장부를 읽고, 쉬는 동안에는 원래 모습으로 좌선한다.
      if (s.ascended && s.peak >= B.STAGE_AVATAR) {
        const seat = sprites.heroes[this.costume].meditate;
        const double = this.wantHero(seat);
        if (double) {
          const ax = heroX - AVATAR_SPOT.back * fit;
          const ay = ground + AVATAR_SPOT.drop * fit;
          const reach = 54 * fit;
          const halo = ctx.createRadialGradient(ax, ay - 44 * fit, 0, ax, ay - 44 * fit, reach);
          halo.addColorStop(0, 'rgba(150, 196, 232, 0.3)');
          halo.addColorStop(1, 'rgba(150, 196, 232, 0)');
          ctx.fillStyle = halo;
          ctx.fillRect(ax - reach, ay - 44 * fit - reach, reach * 2, reach * 2);
          const breathe = this.calm ? 1 : 0.9 + 0.1 * Math.sin(now / 1500);
          ctx.save();
          ctx.globalAlpha *= 0.82;
          const managing = this.entered && s.autoSect && paintSteward(ctx, 1, ax, ay, 125 * fit, this.calm ? 0 : now);
          ctx.restore();
          if (!managing) this.drawSprite(double, seat, ax, ay, MEDITATE_SCALE[this.costume] * AVATAR_SPOT.scale * fit, false, AVATAR_SPOT.alpha * breathe, COSTUME_UNIT[this.costume]);
        }
      }
      // 벼린 법보는 등 뒤에 떠 있다. 몸보다 먼저 그려서 옷자락 뒤로 간다
      if (s.ascended && (s.artifacts > 0 || s.guard) && walk >= 1) this.drawArtifacts(heroX + heroShift, ground - hover, pose === 'meditate', s.artifacts, s.guard, G.sealed(s, 'artifact'), fit, now);
      const shown = move ?? pose;
      const heroBreathe = !seatedImage && (shown === 'meditate' || shown === 'stance') ? breatheScale(combatNow, 1700, 0.013, 0, this.calm) : 1;
      this.drawSprite(image, info, heroX + heroShift + walkX, ground - hover - walkLift, size, walk < 1 && walkX > 4, Math.min(1, 0.25 + walk * 1.5), unit, heroBreathe);
      if (practice && !mf && seatedImage) {
        drawPalmLight(ctx, practice, auraX, ground - hover + 2, seat.height * size, seat.height * size * info.width / info.height);
      }
      // 원영에 오르면 머리 위에 작은 원영이 앉아 있다
      if (s.stage >= B.STAGE_BEAST && walk >= 1) {
        const bob = this.calm ? 0 : Math.sin(now / 1300) * 1.2 * fit;
        const above = seatedImage ? seat.height + 20 : NASCENT_HEIGHT[shown];
        this.drawNascent(heroX + heroShift + NASCENT_SHIFT[shown] * fit, ground - hover - above * fit + bob, fit);
      }
      // 금단에 오르면 단전에 금빛 단이 비친다. 숨 쉬듯 밝아졌다 가라앉는다
      if (s.stage >= B.STAGE_FURNACE && walk >= 1) {
        const cx = heroX + heroShift + CORE_SHIFT[shown] * fit;
        const cy = ground - hover - CORE_HEIGHT[shown] * fit;
        const breathe = practice ? .5 + .5 * pulse : this.calm ? 0.75 : 0.75 + 0.25 * Math.sin(now / 900);
        const reach = 15 * fit;
        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
        glow.addColorStop(0, `rgba(255, 236, 170, ${0.95 * breathe})`);
        glow.addColorStop(0.22, `rgba(244, 190, 60, ${0.7 * breathe})`);
        glow.addColorStop(1, 'rgba(236, 170, 40, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(cx - reach, cy - reach, reach * 2, reach * 2);
      }
    } else {
      this.drawFigure(heroX + heroShift, ground, {
        color: `rgb(${auraOf(realm)})`,
        seated: !duel && !ending,
        facing: 1,
        sword: G.duelUnlocked(s),
        weapon: s.weapon,
        build: 'hero',
        flash: now - this.heroFlash < 90 && !!duel,
      }, pal);
    }

    // 영수는 한 걸음 뒤에서 따라와 발치에 앉는다. 금제 중에는 수련을 해도 뛰지 않는다.
    if (this.entered && G.beastUnlocked(s)) {
      const form = formOf(s.beast);
      if (form !== this.tigerForm) {
        this.tigerForm = form;
        this.tigerAt = now;
        for (let i = 0; i < 6; i++) sceneImage(tigerFile(form, i));
      }
      const sealed = G.sealed(s, 'beast');
      const arrival = this.calm || sealed || duel ? 1 : approach(now - this.tigerAt);
      const returning = walk < 1 && !this.calm && !sealed;
      const follow = returning ? Math.abs(walkX) + (1 - walk) * 95 * fit : (1 - arrival) * 176 * fit;
      const beat = duel ? combatNow / 1000 * Math.min(hero.spd, 2) : 0;
      const { pose: step, leap } = tigerStep(follow > 1 ? follow / (80 * fit) : 0, this.calm, sealed, beat);
      const motion = sealed ? 'sealed' : step === 1 ? 'leap' : step ? 'walk' : 'sit';
      const mark = `${form + 1}-${motion}`;
      if (this.canvas.dataset.tiger !== mark) this.canvas.dataset.tiger = mark;
      // 비무 중에는 뒷발을 따라 뛴다. 낮게 내미는 주먹과 상대 사이를 비워 둔다.
      const side = duel || ending ? BEAST_SPOT.guard + BEAST_LEAP.reach * leap : BEAST_SPOT.side + form * 8;
      const bx = heroX + side * fit
        + (returning && walkX > 0 ? follow : -follow) + (sealed ? 0 : heroShift * 0.24);
      const by = ground + BEAST_SPOT.drop * fit - (returning ? walkLift : 0);
      paintTiger(ctx, form, bx, by, forms[form].size * fit * (returning ? 0.45 + walk * 0.55 : 1),
        step, leap * BEAST_LEAP.lift * fit, returning && walkX > 0, sealed);
    } else if (this.tigerForm >= 0) {
      this.tigerForm = -1;
      delete this.canvas.dataset.tiger;
    }
    // 천겁의 먹구름과 번개. 하늘에서 주인공의 머리 위로 꺾이며 떨어지고, 바닥에 그을린 자국을 남긴다
    if (mf && mf.kind === 'kalpa' && mf.dim > 0.005) {
      ctx.fillStyle = `rgba(26, 30, 44, ${0.58 * mf.dim})`;
      ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      const age = now - bolt.born;
      if (age < 0) continue;
      if (!bolt.struck) {
        bolt.struck = true;
        // 번개가 떨어진 바닥에 그을린 자국(splat-burst, 0.18)이 겹쳐 쌓인다(천겁 전용)
        if (bolt.index >= 0) {
          this.kalpaScorches.push({
            x: heroX + Math.sin(bolt.seed * 4.1) * 30 * fit,
            y: ground - 4 * fit,
            size: (76 + (bolt.index % 3) * 14) * fit,
            angle: bolt.seed,
          });
        }
        // 히트스톱과 줌은 아홉째 줄기에만 준다(55ms, 1.036. 절초와 같다)
        if (bolt.index === B.KALPA_BOLTS - 1 && !this.calm) {
          this.hitstopNow = now;
          this.hitstopUntil = Math.max(this.hitstopUntil, now + HITSTOP_ULT_MS);
          this.zoomPunch = { born: now, ms: ZOOM_ULT_MS, peak: 1.036, cx: heroX, cy: ground - 96 * fit, vignette: true };
        }
      }
      if (age > BOLT_MS) {
        this.bolts.splice(i, 1);
        continue;
      }
      const fade = 1 - age / BOLT_MS;
      const endX = heroX;
      const endY = ground - 150 * fit;
      const startX = heroX + Math.sin(bolt.seed * 3.1) * 90 * fit;
      ctx.fillStyle = `rgba(255, 252, 232, ${0.14 * fade})`;
      ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
      // 받은 먹 번개를 하늘에서 머리 위까지 늘여 세운다. 금빛을 조금 크게 깔고 그 위에 흰 번개를 얹는다
      const which = Math.floor(bolt.seed * 1000) % 2 === 0 ? 'fx-bolt-0' : 'fx-bolt-1';
      const glow = this.ink(which, 'rgb(255, 214, 120)');
      const core = this.ink(which, 'rgb(255, 255, 250)');
      if (glow && core) {
        const height = endY + 6;
        // 받은 그림이 가늘어서 가로로 조금 넓혀 굵게 보이게 한다
        const width = ((height * core.width) / core.height) * 1.5;
        // 번개 끝(그림 아래쪽에서 왼쪽으로 치우친 곳)이 머리 위에 닿게 놓는다. 하늘 쪽은 시작 자리로 기운다
        const tipX = endX - width * BOLT_TIP;
        const lean = Math.atan2(startX - endX, height) * 0.5;
        ctx.save();
        ctx.translate(endX, endY);
        ctx.rotate(lean);
        ctx.translate(-endX, -endY);
        ctx.globalAlpha = 0.6 * fade;
        ctx.drawImage(glow, tipX - width * 0.06, -6, width * 1.12, height);
        ctx.globalAlpha = 0.95 * fade;
        ctx.drawImage(core, tipX, -6, width, height);
        ctx.restore();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(startX, -6);
      for (let k = 1; k <= BOLT_JOINTS; k++) {
        const p = k / BOLT_JOINTS;
        // 아래로 갈수록 덜 흔들려서 머리 위에 모인다
        const sway = k === BOLT_JOINTS ? 0 : Math.sin(bolt.seed * (k + 2) * 2.7) * 22 * fit * (1 - p * 0.6);
        ctx.lineTo(startX + (endX - startX) * p + sway, -6 + (endY + 6) * p);
      }
      ctx.lineJoin = 'miter';
      ctx.strokeStyle = `rgba(255, 226, 150, ${0.55 * fade})`;
      ctx.lineWidth = 7 * fit;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * fade})`;
      ctx.lineWidth = 2.2 * fit;
      ctx.stroke();
    }

    // 검기. 검끝이 지나간 궤적이 받은 반달형 붓 자국으로 남는다. 내려베기와 올려베기가 한 번씩 번갈아 나오고,
    // 둘 다 상대 쪽으로 부푼다. 호의 중심에서 부채꼴로 잘라 시작점에서 끝점까지 쓸어 가며 드러내서 검이 실제로 지나가는 것처럼 보인다.
    // 병기가 좋을수록 크고 짙고, 목검은 먹색이다. 전에는 곧은 사선 붓 자국(stroke-slash)을 네모로 잘라 드러내서 그어 놓은 것처럼 보였다
    if (swing >= 0 && !this.calm && move !== 'counter' && (!technique || technique === 'sword')) {
      const color = s.weapon > 0 ? `rgb(${auraOf(realm)})` : pal.ink;
      const arc = SLASH_ARCS[slashTurn];
      const brush = this.ink(arc.name, color);
      const fade = Math.sin(Math.min(1, swing) * Math.PI);
      if (brush) {
        const radius = (64 + s.weapon * 5) * fit;
        const k = radius / (arc.r * brush.width);
        const reach = this.calm ? 1 : Math.min(1, swing * 1.8);
        ctx.save();
        ctx.translate(heroX + heroShift + 34 * fit, ground - 100 * fit);
        // 올려베는 호는 받은 그림이 주인공 쪽으로 부풀어 좌우를 뒤집는다
        ctx.scale(arc.flip ? -k : k, k);
        const cx = arc.cx * brush.width;
        const cy = arc.cy * brush.height;
        const from = (arc.from * Math.PI) / 180;
        const to = from + (((arc.to - arc.from) * Math.PI) / 180) * reach;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, brush.width + brush.height, from, to);
        ctx.closePath();
        ctx.clip();
        ctx.globalAlpha = (s.weapon > 0 ? 0.66 : 0.42) * fade;
        ctx.drawImage(brush, -cx, -cy);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }

    // 상대
    const top = ground - 205 * fit;
    // 상대는 겨루는 동안에만 선다. 전에는 겨루기 전에도 다음 상대를 옅게 세우고 머리 위에 이름을 달았는데,
    // 누구와 겨룰지는 비무 책갈피에 있고 겨루면 대결 띠에 이름이 뜨니 무대가 붐비기만 했다(사용자가 짚었다).
    // 겨루기가 시작되면 잠깐 사이에 짙어지며 들어선다
    const visibleFoe = duel?.foe ?? this.finish?.foe;
    if (this.canvas.dataset.arrival !== arrival?.name) {
      if (arrival) this.canvas.dataset.arrival = arrival.name;
      else delete this.canvas.dataset.arrival;
    }
    let rivalPose: OpponentMove | undefined;
    if (visibleFoe !== undefined) {
      const foe = visibleFoe;
      const kind = G.foeKind(foe);
      const enter = motion ? (this.calm ? 1 : Math.min(1, motion.elapsed / FOE_ENTER_SECONDS)) : ending?.alpha ?? 0;
      // 새 원화가 늦거나 실패하면 비무첩과 같은 경지·체형의 기존 그림을 쓴다.
      const tour = !!duel?.tour;
      let look = foeLook(foe, tour);
      const stance = look;
      const foeLift = wind ? Math.min(wind.lift, Math.max(0, 205 - look.info.sourceHeight * look.unit)) * fit : 0;
      let foeArt = this.wantFoe(look.info);
      // 비무첩을 펼치는 것만으로는 자세를 받지 않는다. 대회는 판 사이에 바로 다음 상대가 선다.
      if (duel && this.entered && !duel.repeat && !this.calm) {
        if (arena) this.wantFoe(sprites.rivalHits[arena.id]);
        else {
          const moves = opponentActions[stance.info.file];
          if (moves) {
            this.wantFoe(moves.hit);
            this.wantFoe(moves.attack);
            if (!tour) this.wantFoe(moves.bow);
          }
        }
      }
      if (!foeArt) {
        let standIn = originalFoe(foe, tour);
        if (standIn.info.file === look.info.file) {
          standIn = !tour && G.immortalFoe(foe)
            ? { info: sprites.immortalFoe[kind], unit: IMMORTAL_SHEETS[0].unit, shadow: IMMORTAL_FOE_SHADOW[kind] }
            : mortalLook(sprites.foe[kind], UNIT, kind);
        }
        const ready = this.wantFoe(standIn.info);
        if (ready) {
          look = standIn;
          foeArt = ready;
        }
      }
      // 대결 띠의 얼굴은 대기 자세에서만 잘라 낸다. 동작 그림을 기다릴 때도 대기 자세를 유지한다.
      this.duelFoeArt = foeArt ? { image: foeArt.image, file: look.info.file } : null;
      const ultHit = ultAge >= ULT_CONTACT_MS && ultAge < ULT_CONTACT_MS + 170;
      const action = ultHit ? 'hit' : motion?.opponentMove ?? ending?.action;
      if (action && !this.calm) {
        const pose = opponentPose(stance, action, arena?.id);
        const art = pose && this.wantFoe(pose.info);
        if (art && pose) {
          rivalPose = action;
          look = pose;
          foeArt = art;
        }
      }
      // 고개를 숙인 뒤에는 먹물과 결정타를 등 뒤에 남겨 얼굴을 가리지 않는다.
      if (rivalPose === 'bow') this.drawContact(now, combatDt, pal, s.ascended, heroX + heroShift, foeX, ground, fit);
      if (foeArt) {
        // 그림은 오른쪽을 보고 있어서 좌우를 뒤집는다
        const foeBreathe = breatheScale(combatNow, 1500, 0.013, 1.4, this.calm);
        const lean = motion && !this.calm && !rivalPose ? 0.07 * motion.hero.recoil - 0.085 * motion.foe.reach : 0;
        this.drawSprite(foeArt.image, look.info, foeX - foeShift, ground - foeLift, fit, true, enter, look.unit, foeBreathe, lean);
        // 맞는 순간에는 붉은 기를 아주 옅게 스치고 사라지게 얹는다
        if (foeStruck) {
          foeArt.struck ??= silhouette(foeArt.image, WARN);
          this.drawSprite(foeArt.struck, look.info, foeX - foeShift, ground - foeLift, fit, true, FOE_FLASH_ALPHA * (1 - Math.max(0, now - this.foeFlash) / FOE_FLASH_MS), look.unit, foeBreathe, lean);
        }
      } else {
        ctx.globalAlpha = enter;
        this.drawFigure(foeX - foeShift, ground - foeLift, {
          color: pal.ink,
          seated: false,
          facing: -1,
          sword: true,
          weapon: 0,
          build: kind,
          flash: foeStruck,
        }, pal);
        ctx.globalAlpha = 1;
      }
    }
    if (arrival && !banner) drawMasterName(ctx, arrival, Math.min(foeX, w - 80), ground, entryAge, this.ink('stroke-bar', '#111b28'), BRUSH_FONT);
    const figure = visibleFoe !== undefined ? this.duelFoeArt?.file : undefined;
    if (this.canvas.dataset.opponent !== figure) {
      if (figure) this.canvas.dataset.opponent = figure;
      else delete this.canvas.dataset.opponent;
    }
    if (this.canvas.dataset.rivalPose !== rivalPose) {
      if (rivalPose) this.canvas.dataset.rivalPose = rivalPose;
      else delete this.canvas.dataset.rivalPose;
    }

    if (motion && !this.calm && !this.ult) {
      const left = heroX + heroShift;
      const right = foeX - foeShift;
      drawPass(ctx, motion.foe, right, left + (move === 'evade' ? 31 * fit : 0), ground, fit, arena?.color ?? '#a23621');
      if (technique) drawTechnique(ctx, motion.hero, left, right, ground, fit, realm, this.duelInk, move);
      else drawPass(ctx, motion.hero, left, right, ground, fit, s.ascended ? '#14998e' : '#cb8225');
    }

    // 절초 피해는 타격 박자에 따라 뜨는 숫자와 섞이지 않게 초식 아래에 고정한다.
    const ult = this.ult;
    if (ult) {
      if (!ult.struck && ultAge >= ULT_CONTACT_MS) {
        ult.struck = true;
        this.splash(foeX - foeShift, ground - 92 * fit, 1, 'heavy', fit, now, 22);
        this.foeFlash = now;
        this.impact = { born: now, kind: 'ultimate' };
        this.triggerShake(now, 260, 4.2);
        this.hitstopNow = now;
        this.hitstopUntil = Math.max(this.hitstopUntil, now + HITSTOP_ULT_MS);
        this.zoomPunch = { born: now, ms: ZOOM_ULT_MS, peak: 1.036, cx: (heroX + foeX) * 0.5, cy: ground - 96 * fit, vignette: true };
      }
      // 붓끝이 상대에게 닿으면 여분의 획만 더 뻗는다.
      const p = ultAge / ULT_STROKE_MS;
      const head = Math.min(1, ultAge / ULT_CONTACT_MS);
      const fade = Math.min(1, (ULT_STROKE_MS - ultAge) / (ULT_STROKE_MS - ULT_CONTACT_MS));
      const x0 = heroX + heroShift + 26 * fit;
      const span = foeX - foeShift - x0;
      const tip = span * head + 70 * fit * Math.max(0, Math.min(1, (ultAge - ULT_CONTACT_MS) / 55));
      const reach = tip / (span + 70 * fit);
      const x1 = x0 + tip;
      const y0 = ground - 118 * fit;
      const y1 = ground - 84 * fit;
      drawFormTrail(ctx, x0, y0, span, y1 - y0, fit, p, s.ascended, head);
      const mid = (x0 + x1) / 2;
      const thick = (16 + s.weapon * 3) * fit;
      const brush = this.ink('fx-ult', `rgb(${auraOf(realm)})`);
      if (brush) {
        // 받은 붓 자국을 주인공에게서 상대까지 늘여 긋는다. 붓이 지나간 데까지만 보인다
        const length = foeX - foeShift + 70 * fit - x0;
        const height = thick * 3.4;
        ctx.save();
        ctx.translate(x0 - 18 * fit, y0 + 6 * fit);
        ctx.rotate(Math.atan2(y1 - y0, length) - 0.1);
        ctx.beginPath();
        ctx.rect(0, -height, (length + 18 * fit) * reach, height * 2);
        ctx.clip();
        ctx.globalAlpha = 0.86 * fade;
        ctx.drawImage(brush, 0, -height / 2, length + 18 * fit, height);
        // 가운데에 흰 먹을 한 번 더 얹어 날이 선 것처럼 보이게 한다
        const core = this.ink('fx-ult', `rgb(${pal.glareRgb})`);
        if (core) {
          ctx.globalAlpha = 0.42 * fade;
          ctx.drawImage(core, length * 0.05, -height * 0.11, (length + 18 * fit) * 0.92, height * 0.22);
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      } else {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mid, y0 - 44 * fit - thick, x1, y1);
        ctx.quadraticCurveTo(mid, y0 - 44 * fit + thick, x0, y0);
        ctx.closePath();
        ctx.fillStyle = `rgba(${auraOf(realm)}, ${0.78 * fade})`;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(mid, y0 - 44 * fit - thick * 0.25, x1, y1);
        ctx.quadraticCurveTo(mid, y0 - 44 * fit + thick * 0.25, x0, y0);
        ctx.closePath();
        ctx.fillStyle = `rgba(${pal.glareRgb}, ${0.7 * fade})`;
        ctx.fill();
      }
    }

    if (duel && foeStats) {
      const f = foeStats;
      // 이미 꺾은 상대와 되풀이해 겨룰 때도 이름만 적는다. 전에는 '· 다시'를 붙였는데 뜻이 잘 와닿지 않았다(사용자가 빼자고 했다)
      const name = duel.tour ? `${duel.foe + 1}번째 판 · ${G.tourFoeName(duel.foe)}` : G.foeName(duel.foe);
      ctx.save();
      const focus = clash ?? banner ?? (card?.image && !card.quiet ? cutin : null);
      if (focus) {
        const scale = bandScale(w, focus.alpha);
        ctx.translate(w * (1 - scale) / 2, 0);
        ctx.scale(scale, scale);
      }
      this.drawDuelBand(s, w, heroX, foeX, Math.max(0, duel.heroHp) / hero.hp, Math.max(0, duel.foeHp) / f.hp, Math.max(0, B.DUEL_TIME_LIMIT - duel.elapsed), `rgb(${auraOf(realm)})`, name, `${duel.foe}|${duel.tour ? 1 : 0}`, now, pal, arena ? finalStand : undefined);
      ctx.restore();
    }

    // 기연을 잡으면 그 자리의 금빛 기운이 흩어졌다가 주인공에게 빨려 든다
    if (this.fortuneTaken >= 0) {
      const fx = w * fortuneLeft(s.fortuneSpot);
      const fy = HEIGHT * fortuneTop(s.fortuneSpot);
      if (!this.calm) {
        for (let i = 0; i < 16; i++) {
          this.sparks.push({
            fromX: fx + (Math.random() - 0.5) * 30,
            fromY: fy + (Math.random() - 0.5) * 30,
            born: now + i * 22,
            life: 520 + Math.random() * 260,
            bend: (Math.random() - 0.5) * 120,
            r: 1.6 + Math.random() * 1.8,
          });
        }
      }
      this.fortuneTaken = -1;
      if (this.rareGlow) this.rareGlow.spot = s.fortuneSpot;
      this.rings.push({ born: now + (this.calm ? 0 : FORTUNE_BEAT_MS), reach: 96, life: 620, aura: true });
    }
    if (this.sparks.length > 0) {
      this.sparks = this.sparks.filter((k) => now - k.born < k.life);
      ctx.fillStyle = `rgb(${pal.goldRgb})`;
      for (const k of this.sparks) {
        const p = (now - k.born) / k.life;
        if (p < 0) continue;
        // 처음에는 머뭇거리다 끝에서 빨려 든다. 길은 조금 휜다
        const e = p * p * (3 - 2 * p);
        const x = k.fromX + (heroX - k.fromX) * e + Math.sin(p * Math.PI) * k.bend * 0.35;
        const y = k.fromY + (auraY - k.fromY) * e - Math.sin(p * Math.PI) * Math.abs(k.bend) * 0.5;
        ctx.globalAlpha = Math.min(1, 1.6 - p * 1.2);
        ctx.beginPath();
        ctx.arc(x, y, k.r * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // 차례가 된 초식의 이름을 주인공 위에 띄운다
    while (this.forms.length > 0 && this.forms[0].at <= now) {
      const form = this.forms.shift()!;
      this.floaters = addFloater(this.floaters, { text: form.text, x: heroX, y: top - 14, born: now, color: `rgb(${auraOf(realm)})`, size: 46 });
    }

    if (this.rareGlow) {
      const { born, spot } = this.rareGlow;
      if (this.calm || now - born >= FORTUNE_BEAT_MS) this.rareGlow = null;
      else drawGlints(ctx, w * fortuneLeft(spot), HEIGHT * fortuneTop(spot), 104 * fit, now - born, 'rare', s.ascended);
    }
    if (!this.calm && now - this.victoryGlow < 490) {
      drawGlints(ctx, foeX, ground - 92 * fit, 119 * fit, now - this.victoryGlow, 'win', s.ascended);
    }
    if (rivalPose !== 'bow') {
      const center = this.impact?.kind === 'finisher' ? foeX : foeX - foeShift;
      this.drawContact(now, combatDt, pal, s.ascended, heroX + heroShift, center, ground, fit);
    }
    this.drawRings(auraX, auraY, now, realm, pal);
    this.drawFloaters(now, pal);

    // 결정적 순간의 획과 덮임(3-0 ~ 3-5)
    if (scene && mf) {
      if (mf.kind === 'kalpa') {
        ctx.save();
        ctx.globalAlpha = mf.phase === 'dry' || this.calm ? mf.strokeAlpha : 1;
        drawTrial(ctx, w, HEIGHT, trialFrame(now - scene.born, false, this.calm), s.guard, false);
        ctx.restore();
      }
      this.drawMoment(w, ground, heroX, auraY, fit, realm, scene, mf, pal, now);
      if (!this.calm && scene.kind === 'major') {
        drawGlints(ctx, auraX, auraY, 212 * fit, now - scene.born - MOMENT_TIMING.major.gatherMs, 'major', s.ascended);
      }
    }
    if (this.flecks.length > 0) {
      this.drawFleckBurst(now, dt, pal);
    }
    this.drawStamps(now, true);
    ctx.restore();

    // 절초 발동 시 가장자리 먹빛 비네트와 수묵 컷인 띠는 카메라 흔들림 바깥에 또렷하게 올린다
    if (zoomVignette > 0.005) {
      const edge = ctx.createRadialGradient(w * 0.5, HEIGHT * 0.5, Math.min(w, HEIGHT) * 0.34, w * 0.5, HEIGHT * 0.5, Math.max(w, HEIGHT) * 0.72);
      edge.addColorStop(0, 'rgba(24, 22, 20, 0)');
      edge.addColorStop(1, `rgba(24, 22, 20, ${zoomVignette})`);
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, HEIGHT);
    }
    if (banner && arrival && entry?.image) {
      drawMasterPortrait(ctx, banner, arrival, entry.image, BRUSH_FONT, PRINT_FONT);
    } else if (clash && arena && intro && heroArt && faces) {
      drawShowdown(ctx, w, this.immortal, intro.foe, arena, heroArt, faces, clash, card, BRUSH_FONT, PRINT_FONT);
    } else if (card && cutin) drawFormBanner(ctx, w, now - card.born, cutin, card, this.immortal,
      this.ink('seal-base', '#ac3524'), { brush: BRUSH_FONT, print: PRINT_FONT });
  }

  private drawContact(now: number, dt: number, pal: StagePalette, ascended: boolean, hero: number, foe: number, ground: number, fit: number): void {
    this.drawStamps(now, false);
    this.drawDrops(now, dt, pal);
    if (!this.impact) return;
    const frame = impactFrame(now - this.impact.born, this.impact.kind);
    if (frame) drawImpact(this.ctx, foe, ground - 92 * fit, fit, frame, ascended, this.duelInk, hero);
    else this.impact = null;
  }

  /** 맞은 자리에서 강약에 맞춰 먹물이 튄다. 섬광과 필선은 drawImpact에서 그린다. */
  private splash(
    x: number,
    y: number,
    dir: 1 | -1,
    weight: HitWeight,
    fit: number,
    now: number,
    drops?: number,
  ): void {
    if (this.calm) return;
    const isFinisher = weight === 'finisher';
    const isHeavy = weight === 'heavy';
    if (weight !== 'light' && (isFinisher || !this.impact)) this.impact = { born: now, kind: weight };
    const dropCount = drops ?? (isFinisher ? 16 : isHeavy ? 10 : 4);
    const stampName: StrokeName = isFinisher ? 'splat-burst' : 'splat-streak';
    const stampSize = (isFinisher ? 148 : isHeavy ? 96 + Math.random() * 18 : 54 + Math.random() * 14) * fit;
    const stampAlpha = isFinisher ? 0.62 : isHeavy ? 0.54 : 0.34;
    const stampLife = isFinisher ? 620 : isHeavy ? 440 : 280;
    this.stamp(
      stampName,
      x + dir * (isFinisher ? 6 : 20) * fit,
      y + (Math.random() - 0.5) * 24 * fit,
      stampSize,
      { alpha: stampAlpha, life: stampLife, grow: isFinisher ? 0.16 : isHeavy ? 0.13 : 0.08, angle: (Math.random() - 0.5) * 0.7, flip: dir < 0 },
      now,
    );
    for (let i = 0; i < dropCount; i++) {
      const angle = -0.9 + Math.random() * 1.5;
      const speed = (60 + Math.random() * (isFinisher ? 170 : isHeavy ? 150 : 120)) * fit;
      this.drops.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(angle) * speed * dir,
        vy: Math.sin(angle) * speed - 40,
        r: (1 + Math.random() * (isFinisher ? 2.8 : 2.3)) * fit,
        born: now,
        life: 360 + Math.random() * 260,
      });
    }
    if (this.drops.length > 160) this.drops.splice(0, this.drops.length - 160);
  }

  /** 기운이 터질 때 먹물이 사방으로 흩어진다 */
  private burst(x: number, y: number, count: number, now: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 120 + Math.random() * 300;
      this.drops.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.7 - 60,
        r: 1.2 + Math.random() * 3.4,
        born: now,
        life: 500 + Math.random() * 500,
      });
    }
  }

  /** 붓 자국 하나를 받아 둔다. 한 번만 청한다 */
  private wantStroke(name: StrokeName): void {
    if (this.strokeAsked.has(name)) return;
    this.strokeAsked.add(name);
    const image = new Image();
    image.onload = () => {
      this.strokes.set(name, image);
    };
    image.src = assetUrl(`${name}.webp`);
  }

  /** 색을 입힌 붓 자국. 그림이 아직 오지 않았으면 null. 쓸 때 받는 것은 여기서 청한다 */
  private ink(name: StrokeName, color: string): HTMLCanvasElement | null {
    const key = `${name}|${color}`;
    const made = this.tinted.get(key);
    if (made) return made;
    const image = this.strokes.get(name);
    if (!image) {
      this.wantStroke(name);
      return null;
    }
    const canvas = silhouette(image, color);
    this.tinted.set(key, canvas);
    return canvas;
  }

  /** 붓 자국 하나를 무대에 찍는다 */
  private stamp(
    name: StrokeName,
    x: number,
    y: number,
    size: number,
    how: { color?: string; alpha?: number; life?: number; grow?: number; angle?: number; flip?: boolean; over?: boolean },
    now: number,
  ): void {
    this.stamps.push({
      name,
      x,
      y,
      size,
      angle: how.angle ?? 0,
      flip: how.flip ?? false,
      color: how.color ?? this.palette().ink,
      alpha: how.alpha ?? 0.5,
      born: now,
      life: how.life ?? 400,
      grow: how.grow ?? 0,
      over: how.over ?? false,
    });
    if (this.stamps.length > 24) this.stamps.splice(0, this.stamps.length - 24);
  }

  private drawStamps(now: number, over: boolean): void {
    const ctx = this.ctx;
    if (!over) this.stamps = this.stamps.filter((m) => now - m.born < m.life);
    for (const m of this.stamps) {
      if (m.over !== over) continue;
      const image = this.ink(m.name, m.color);
      if (!image) continue;
      const p = (now - m.born) / m.life;
      // 찍히는 순간에 가장 짙고, 마르면서 옅어진다
      const width = m.size * (1 + m.grow * p);
      const height = (width * image.height) / image.width;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(m.angle);
      if (m.flip) ctx.scale(-1, 1);
      ctx.globalAlpha = m.alpha * (1 - p * p);
      ctx.drawImage(image, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  private drawDrops(now: number, dt: number, pal: StagePalette): void {
    const ctx = this.ctx;
    this.drops = this.drops.filter((d) => now - d.born < d.life);
    ctx.fillStyle = pal.ink;
    for (const d of this.drops) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 420 * dt;
      d.vx *= 1 - 1.6 * dt;
      const p = (now - d.born) / d.life;
      ctx.globalAlpha = 0.75 * (1 - p * p);
      ctx.beginPath();
      // 날아가는 쪽으로 조금 길쭉하다
      ctx.ellipse(d.x, d.y, d.r * 1.5, d.r, Math.atan2(d.vy, d.vx), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 바닥에 남는 자국들.
   * 비무 막타의 자국(0.12)은 한 번에 하나만 남았다가 다음 비무가 시작되면 마르고(2-3),
   * 천겁의 그을린 자국(0.18)은 번개가 떨어질 때마다 겹쳤다가 장면이 끝나면 마른다(3-5).
   */
  private drawGroundMarks(ground: number, heroX: number, fit: number, now: number, mf: MomentFrame | null, pal: StagePalette): void {
    const ctx = this.ctx;
    const burst = this.ink('splat-burst', pal.ink);
    if (this.groundMark) {
      let alpha = 0.12;
      if (this.groundMark.dryAt > 0) {
        const dp = (now - this.groundMark.dryAt) / 500;
        if (dp >= 1) {
          this.groundMark = null;
          alpha = 0;
        } else {
          alpha = 0.12 * (1 - dp);
        }
      }
      if (this.groundMark && alpha > 0.002 && burst) {
        const w = this.groundMark.size;
        const h = (w * burst.height) / burst.width;
        ctx.save();
        ctx.translate(this.groundMark.x, this.groundMark.y);
        ctx.scale(1, 0.36);
        ctx.rotate(this.groundMark.angle);
        ctx.globalAlpha = alpha;
        ctx.drawImage(burst, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }
    // 천겁 바닥 그을린 자국(0.18)
    const kalpaAlpha = mf && mf.kind === 'kalpa' ? (mf.phase === 'dry' ? mf.strokeAlpha : 1) : 0;
    if (kalpaAlpha > 0.002 && burst) {
      if (this.kalpaScorches.length > 0) {
        for (const sc of this.kalpaScorches) {
          const w = sc.size;
          const h = (w * burst.height) / burst.width;
          ctx.save();
          ctx.translate(sc.x, sc.y);
          ctx.scale(1, 0.36);
          ctx.rotate(sc.angle);
          ctx.globalAlpha = 0.18 * kalpaAlpha;
          ctx.drawImage(burst, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
      } else if (this.calm && mf && mf.kind === 'kalpa') {
        const w = 104 * fit;
        const h = (w * burst.height) / burst.width;
        ctx.save();
        ctx.translate(heroX, ground - 4 * fit);
        ctx.scale(1, 0.36);
        ctx.globalAlpha = 0.18 * mf.strokeAlpha;
        ctx.drawImage(burst, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** 등선 세로 획의 끝에서 흩날리는 금박 조각(3-4). 연출 줄이기에서는 나오지 않는다 */
  private drawFleckBurst(now: number, dt: number, pal: StagePalette): void {
    const ctx = this.ctx;
    this.flecks = this.flecks.filter((f) => now - f.born < f.life);
    const moteArt = this.ink('fx-mote-0', pal.gold);
    for (const f of this.flecks) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 38 * dt;
      f.vx *= 1 - 1.2 * dt;
      const p = (now - f.born) / f.life;
      const flip = 0.2 + 0.8 * Math.abs(Math.cos(p * Math.PI * 3.5 + f.phase));
      const alpha = Math.min(0.68, (1 - p * p) * (0.48 + 0.2 * (1 - flip)));
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.phase + p * 2.2);
      ctx.scale(flip, 1);
      ctx.globalAlpha = alpha;
      if (moteArt) {
        const h = (f.size * moteArt.height) / moteArt.width;
        ctx.drawImage(moteArt, -f.size / 2, -h / 2, f.size, h);
      } else {
        ctx.fillStyle = pal.gold;
        ctx.fillRect(-f.size * 0.45, -f.size * 0.3, f.size * 0.9, f.size * 0.6);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 결정적 순간의 무대 획과 덮임(3-0 ~ 3-5).
   * - minor: 일원상이 한 번에 찍혔다가 마른다
   * - major(3-1): 일원상이 부채꼴로 잘려 280ms에 걸쳐 한 바퀴 그어진다
   * - rebirth(3-2): 가로 붓 자국 세 줄이 80ms 틈으로 위에서 아래로 씻어 내리고 뒤를 한지색이 덮는다
   * - summit(3-3): 무대 가운데 높이에 굵은 가로 한 획(너비 86%)이 320ms에 그어진다
   * - ascend(3-4): 발밑에서 무대 위 끝까지 세로 한 획이 420ms에 치솟으며 한지색에서 옥백으로 물든다
   * - kalpa(3-5): 무대 위쪽 가운데에 먹 점 아홉이 줄기마다 하나씩 금니로 바뀐다
   * - calm에서는 움직이는 획 없이 그어진 결과가 CALM_REVEAL_MS에 걸쳐 나타난다
   */
  private drawMoment(
    w: number,
    ground: number,
    heroX: number,
    auraY: number,
    fit: number,
    realm: number,
    scene: Scene,
    mf: MomentFrame,
    pal: StagePalette,
    now: number,
  ): void {
    const ctx = this.ctx;
    const elapsed = now - scene.born;
    const timing = MOMENT_TIMING[mf.kind];

    // 천겁(3-5): 무대 위쪽 가운데에 먹 점 아홉을 한 줄로 찍어 두고 줄기마다 금니로 바꾼다
    if (mf.kind === 'kalpa') {
      const dotFade = this.calm
        ? mf.strokeAlpha
        : mf.phase === 'dry'
          ? mf.strokeAlpha
          : Math.min(1, elapsed / 220);
      if (dotFade > 0.005) {
        const gap = 18 * fit;
        const startX = w * 0.5 - ((B.KALPA_BOLTS - 1) * gap) / 2;
        const y = 26;
        for (let j = 0; j < B.KALPA_BOLTS; j++) {
          const lit = j < mf.kalpaLit;
          const x = startX + j * gap;
          const dotColor = lit ? pal.gold : pal.ink;
          const mote = this.ink(MOTES[j % MOTES.length], dotColor);
          ctx.save();
          // 어두운 먹구름 위에서도 아홉 자리가 또렷하게 읽히도록 은은한 자리빛을 깐다
          if (lit) {
            const glow = ctx.createRadialGradient(x, y, 0, x, y, 9 * fit);
            glow.addColorStop(0, `rgba(248, 224, 146, ${0.65 * dotFade})`);
            glow.addColorStop(1, 'rgba(248, 224, 146, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(x, y, 9 * fit, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = `rgba(${pal.glareRgb}, ${0.32 * dotFade})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, 4.5 * fit, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.globalAlpha = (lit ? 0.96 : 0.82) * dotFade;
          if (mote) {
            const size = (lit ? 10 : 8.5) * fit;
            ctx.drawImage(mote, x - size / 2, y - size / 2, size, (size * mote.height) / mote.width);
          } else {
            ctx.fillStyle = dotColor;
            ctx.beginPath();
            ctx.arc(x, y, (lit ? 4.2 : 3.5) * fit, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      // 아홉째 줄기 뒤 터지는 빛
      if (!this.calm && mf.phase === 'dry') {
        const gp = Math.min(1, (elapsed - timing.stampAt) / 680);
        if (gp < 1) {
          const glare = ctx.createRadialGradient(heroX, auraY, 0, heroX, auraY, w * 1.1);
          glare.addColorStop(0, `rgba(${pal.glareRgb}, ${0.95 * (1 - gp)})`);
          glare.addColorStop(0.65, `rgba(${pal.glareRgb}, ${0.6 * (1 - gp)})`);
          glare.addColorStop(1, `rgba(${pal.glareRgb}, 0)`);
          ctx.fillStyle = glare;
          ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    if (mf.phase === 'gather') return;
    const afterGather = this.calm ? elapsed : elapsed - timing.gatherMs;

    // 작은 돌파(minor)와 큰 돌파(major, 3-1)
    if (mf.kind === 'minor' || mf.kind === 'major') {
      if (!this.calm && afterGather >= 0 && afterGather < 480) {
        const gp = afterGather / 480;
        const glare = ctx.createRadialGradient(heroX, auraY, 0, heroX, auraY, w * 0.75);
        glare.addColorStop(0, `rgba(${pal.glareRgb}, ${0.92 * (1 - gp)})`);
        glare.addColorStop(0.5, `rgba(${pal.glareRgb}, ${0.45 * (1 - gp)})`);
        glare.addColorStop(1, `rgba(${pal.glareRgb}, 0)`);
        ctx.fillStyle = glare;
        ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
      }
      const ring = this.ink('stroke-ring', `rgb(${auraOf(realm)})`);
      if (ring && mf.stroke > 0 && mf.strokeAlpha > 0.005) {
        const baseSize = (mf.kind === 'major' ? 260 : 250) * fit;
        // 마르면서 조금 번진다. 연출을 줄였을 때는 spread가 0이라 그어진 크기 그대로다
        const width = baseSize * (1 + 0.14 * mf.spread);
        const height = (width * ring.height) / ring.width;
        ctx.save();
        ctx.translate(heroX, auraY);
        ctx.rotate(mf.kind === 'minor' ? scene.angle : 0);
        // 3-1: 큰 돌파에서는 부채꼴로 잘라 280ms에 걸쳐 시작각(105도)에서 한 바퀴 드러낸다
        if (mf.kind === 'major' && mf.stroke < 1) {
          const start = (105 * Math.PI) / 180;
          const end = start + Math.PI * 2 * mf.stroke;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, width + height, start, end);
          ctx.closePath();
          ctx.clip();
        }
        ctx.globalAlpha = (mf.kind === 'major' ? 0.84 : 0.8) * mf.strokeAlpha;
        ctx.drawImage(ring, -width / 2, -height / 2, width, height);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // 환골탈태(3-2): 가로 붓 자국 세 줄이 80ms 틈으로 위에서 아래로 씻어 내리고, 뒤를 한지색이 덮는다
    if (mf.kind === 'rebirth') {
      const bar = this.ink('stroke-bar', pal.ink);
      if (!this.calm && mf.phase === 'stroke') {
        const washY = HEIGHT * mf.cover;
        if (washY > 1) {
          const veil = ctx.createLinearGradient(0, 0, 0, Math.min(HEIGHT + 20, washY + 36));
          veil.addColorStop(0, `rgba(${MORTAL_PALETTE.glareRgb}, 0.96)`);
          veil.addColorStop(Math.max(0, Math.min(1, washY / (washY + 36))), `rgba(${MORTAL_PALETTE.glareRgb}, 0.92)`);
          veil.addColorStop(1, `rgba(${MORTAL_PALETTE.glareRgb}, 0)`);
          ctx.fillStyle = veil;
          ctx.fillRect(-10, -10, w + 20, washY + 46);
        }
        const bars = rebirthWashBars(afterGather, timing.strokeMs);
        const drawW = w * 1.06;
        const drawH = 54;
        for (let i = 0; i < bars.length; i++) {
          const b = bars[i];
          if (b.alpha <= 0.005) continue;
          const y = -drawH * 0.4 + b.progress * (HEIGHT + drawH * 0.8);
          ctx.save();
          ctx.translate(w * 0.5, y);
          if (i % 2 === 1) ctx.scale(-1, 1);
          ctx.globalAlpha = b.alpha * 0.82;
          if (bar) ctx.drawImage(bar, -drawW / 2, -drawH / 2, drawW, drawH);
          else {
            ctx.fillStyle = pal.ink;
            ctx.fillRect(-drawW / 2, -drawH * 0.25, drawW, drawH * 0.5);
          }
          ctx.restore();
        }
      } else {
        if (mf.cover > 0.005) {
          ctx.fillStyle = `rgba(${pal.glareRgb}, ${mf.cover})`;
          ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
        }
        if (this.calm && bar && mf.strokeAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = 0.2 * mf.strokeAlpha;
          ctx.drawImage(bar, -w * 0.03, HEIGHT * 0.42, w * 1.06, 52);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      return;
    }

    // 천하제일(3-3): 무대 가운데 높이에 굵은 가로 한 획(무대 너비의 86%)이 왼쪽에서 오른쪽으로 320ms에 그어진다
    if (mf.kind === 'summit') {
      if (!this.calm && afterGather >= 0 && afterGather < 560) {
        const gp = afterGather / 560;
        const glare = ctx.createRadialGradient(w * 0.5, HEIGHT * 0.5, 0, w * 0.5, HEIGHT * 0.5, w * 0.95);
        glare.addColorStop(0, `rgba(${pal.glareRgb}, ${0.72 * (1 - gp)})`);
        glare.addColorStop(1, `rgba(${pal.glareRgb}, 0)`);
        ctx.fillStyle = glare;
        ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
      }
      const strokeW = w * 0.86;
      const x0 = (w - strokeW) * 0.5;
      const cy = HEIGHT * 0.5;
      const strokeH = Math.min(72, Math.max(46, w * 0.085));
      const bar = this.ink('stroke-bar', pal.ink);
      if (mf.stroke > 0 && mf.strokeAlpha > 0.005) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, cy - strokeH, strokeW * mf.stroke, strokeH * 2);
        ctx.clip();
        ctx.globalAlpha = 0.9 * mf.strokeAlpha;
        if (bar) {
          ctx.drawImage(bar, x0, cy - strokeH / 2, strokeW, strokeH);
        } else {
          ctx.fillStyle = pal.ink;
          ctx.fillRect(x0, cy - strokeH * 0.28, strokeW, strokeH * 0.56);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // 등선(3-4): 발밑에서 무대 위 끝까지 세로 한 획이 420ms에 치솟고, 빛이 한지색에서 옥백으로 아래에서 위로 물든다
    if (mf.kind === 'ascend') {
      if (mf.cover > 0.005) {
        const frontier = Math.max(0, Math.min(1, 1 - mf.stroke));
        const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
        const topColor = mf.stroke >= 1 ? IMMORTAL_PALETTE.glareRgb : MORTAL_PALETTE.glareRgb;
        grad.addColorStop(0, `rgba(${topColor}, ${0.86 * mf.cover})`);
        if (mf.stroke > 0.02 && mf.stroke < 0.98) {
          grad.addColorStop(Math.max(0.01, frontier - 0.08), `rgba(${MORTAL_PALETTE.glareRgb}, ${0.84 * mf.cover})`);
          grad.addColorStop(Math.min(0.99, frontier + 0.08), `rgba(${IMMORTAL_PALETTE.glareRgb}, ${0.95 * mf.cover})`);
        }
        grad.addColorStop(1, `rgba(${IMMORTAL_PALETTE.glareRgb}, ${0.95 * mf.cover})`);
        ctx.fillStyle = grad;
        ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
      }
      const len = ground + 12;
      const thick = 56 * fit;
      // 아래에서 위로 그은 획을 받았다. 아직 오지 않았으면 전처럼 굵은 가로 획을 세워 쓴다
      const rise = this.ink('stroke-rise', IMMORTAL_PALETTE.ink);
      const bar = rise ? null : this.ink('stroke-bar', IMMORTAL_PALETTE.ink);
      if (rise && mf.stroke > 0 && mf.strokeAlpha > 0.005) {
        const box = riseBox(heroX, ground, len, rise.width / rise.height);
        const topY = ground - len * mf.stroke;
        ctx.save();
        ctx.beginPath();
        // 획이 기울어 있어 가리는 틀을 그림의 너비에 맞춘다
        ctx.rect(box.x - 2, topY, box.width + 4, len * mf.stroke + 6);
        ctx.clip();
        ctx.globalAlpha = 0.88 * mf.strokeAlpha;
        ctx.drawImage(rise, box.x, box.y, box.width, box.height);
        ctx.restore();
      } else if (mf.stroke > 0 && mf.strokeAlpha > 0.005) {
        const topY = ground - len * mf.stroke;
        ctx.save();
        ctx.beginPath();
        ctx.rect(heroX - thick, topY, thick * 2, len * mf.stroke + 6);
        ctx.clip();
        ctx.translate(heroX, ground);
        ctx.rotate(-Math.PI / 2);
        ctx.globalAlpha = 0.88 * mf.strokeAlpha;
        if (bar) {
          ctx.drawImage(bar, 0, -thick / 2, len, thick);
        } else {
          ctx.fillStyle = IMMORTAL_PALETTE.ink;
          ctx.fillRect(0, -thick * 0.28, len, thick * 0.56);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      return;
    }

    // 선계의 문(3-6): 문 가운데의 세로 빛 틈은 drawGate가 그리고, 여기서는 터지는 순간의 은은한 여광만 얹는다
    if (mf.kind === 'gate' && !this.calm && afterGather >= 0 && afterGather < 640) {
      const gp = afterGather / 640;
      const glare = ctx.createRadialGradient(w * GATE.x, HEIGHT * GATE.bottom - 50, 0, w * GATE.x, HEIGHT * GATE.bottom - 50, w * 0.65);
      glare.addColorStop(0, `rgba(${pal.glareRgb}, ${0.5 * (1 - gp)})`);
      glare.addColorStop(1, `rgba(${pal.glareRgb}, 0)`);
      ctx.fillStyle = glare;
      ctx.fillRect(-10, -10, w + 20, HEIGHT + 20);
    }
  }

  /** 발의 위치를 기준으로 그림을 그린다 */
  private drawSprite(
    image: CanvasImageSource,
    info: SpriteInfo,
    x: number,
    ground: number,
    scale: number,
    flip: boolean,
    alpha: number,
    unit = UNIT,
    scaleY = 1,
    lean = 0,
  ): void {
    const ctx = this.ctx;
    const baseH = info.sourceHeight * unit * scale;
    const w = (baseH * info.width) / info.height;
    const h = baseH * scaleY;
    ctx.save();
    ctx.translate(x, ground + 2);
    if (lean) ctx.rotate(lean);
    if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = alpha;
    ctx.drawImage(image, -w * info.anchorX, -h, w, h);
    ctx.restore();
  }

  /**
   * 배경 바로 위에 깔리는 하늘 연출. 햇살 줄기, 먼 학, 별밤 유성, 천겁 먹구름의 먼 번갯불,
   * 그리고 무협편 원경의 바람 갈필(2-4)이다. 안개와 전각보다 먼저 그려서 풍경 뒤쪽의 깊이감만 더한다.
   */
  private drawSkyAtmosphere(
    w: number,
    bgIndex: number,
    t: number,
    immortal: boolean,
    breath: boolean,
    heroX: number,
    heroY: number,
    pal: StagePalette,
  ): void {
    const ctx = this.ctx;
    const kind = atmosphereKind(bgIndex);
    if (kind === 'hill' || kind === 'glory') {
      const tint = kind === 'glory' ? '255, 234, 176' : '255, 248, 224';
      for (const beam of sunbeams(kind, t, w, this.calm)) {
        const grad = ctx.createLinearGradient(beam.xTop, 0, beam.xTop + beam.slant, HEIGHT * 0.92);
        grad.addColorStop(0, `rgba(${tint}, ${beam.alpha})`);
        grad.addColorStop(0.55, `rgba(${tint}, ${beam.alpha * 0.45})`);
        grad.addColorStop(1, `rgba(${tint}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(beam.xTop, 0);
        ctx.lineTo(beam.xTop + beam.widthTop, 0);
        ctx.lineTo(beam.xTop + beam.widthTop + beam.slant * 1.25, HEIGHT);
        ctx.lineTo(beam.xTop + beam.slant * 0.85, HEIGHT);
        ctx.closePath();
        ctx.fill();
      }
    } else if (kind === 'cloud' && !this.calm) {
      // 먼 하늘을 건너는 수묵 학. 받은 두 자세(날개 올림/내림)를 몸통 높이에 맞춰 번갈아 그린다
      const up = this.particles.get('fx-crane-0');
      const down = this.particles.get('fx-crane-1');
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const crane = craneAt(i, t, w, HEIGHT);
        if (!crane) continue;
        const s = crane.scale;
        if (up && down) {
          const raised = crane.wing >= 0;
          const img = raised ? up : down;
          const drawW = 36 * s;
          const drawH = (drawW * img.naturalHeight) / img.naturalWidth;
          // 날개 올린 그림은 몸통이 아래쪽(72%), 내린 그림은 위쪽(26%)에 있어 중심을 맞춰 몸이 흔들리지 않게 한다
          const anchorY = raised ? 0.72 : 0.26;
          const lift = -crane.wing * 1.4 * s;
          ctx.globalAlpha = Math.min(0.84, crane.alpha * 1.65);
          ctx.drawImage(img, crane.x - drawW / 2, crane.y - drawH * anchorY + lift, drawW, drawH);
          continue;
        }
        const flap = crane.wing * 4.2 * s;
        ctx.strokeStyle = `rgba(38, 36, 34, ${crane.alpha})`;
        ctx.lineWidth = 1.45 * s;
        ctx.beginPath();
        ctx.moveTo(crane.x - 9 * s, crane.y - flap);
        ctx.quadraticCurveTo(crane.x - 3 * s, crane.y - 2.6 * s - flap * 0.35, crane.x + 1 * s, crane.y);
        ctx.quadraticCurveTo(crane.x + 5 * s, crane.y - 2.8 * s - flap * 0.35, crane.x + 10 * s, crane.y - flap * 0.85);
        ctx.stroke();
        // 목과 꼬리
        ctx.lineWidth = 1.15 * s;
        ctx.beginPath();
        ctx.moveTo(crane.x - 5 * s, crane.y + 0.5 * s);
        ctx.lineTo(crane.x + 6 * s, crane.y - 0.6 * s);
        ctx.stroke();
      }
      ctx.restore();
    } else if (kind === 'night' && !this.calm) {
      const m = meteorAt(t, w, HEIGHT);
      if (m) {
        const grad = ctx.createLinearGradient(m.x, m.y, m.tailX, m.tailY);
        grad.addColorStop(0, `rgba(255, 250, 228, ${m.alpha})`);
        grad.addColorStop(0.35, `rgba(196, 224, 255, ${m.alpha * 0.45})`);
        grad.addColorStop(1, 'rgba(196, 224, 255, 0)');
        ctx.save();
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.tailX, m.tailY);
        ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 246, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (kind === 'storm') {
      const flash = stormFlashAlpha(t, this.calm);
      if (flash > 0.002) {
        const glow = ctx.createLinearGradient(0, 0, 0, HEIGHT * 0.68);
        glow.addColorStop(0, `rgba(218, 228, 248, ${flash})`);
        glow.addColorStop(1, 'rgba(218, 228, 248, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, HEIGHT * 0.68);
      }
    }

    // 2-4: 무협편(하계) 원경에 바람의 갈필(stroke-line) 두세 줄을 긋는다. 선계에서는 긋지 않는다
    if (!immortal && !this.calm) {
      const brush = this.ink('stroke-line', pal.ink);
      for (let i = 0; i < WIND_STROKE_COUNT; i++) {
        const ws = windStrokeAt(i, t, w, HEIGHT, breath, heroX, heroY);
        if (!ws || ws.alpha <= 0.002) continue;
        ctx.save();
        ctx.translate(ws.x, ws.y);
        ctx.rotate(ws.angle);
        ctx.globalAlpha = ws.alpha;
        if (brush) {
          const drawH = Math.max(7, (ws.length * brush.height) / brush.width);
          const reveal = Math.min(1, ws.progress * 1.45);
          ctx.beginPath();
          ctx.rect(-ws.length * 0.5, -drawH, ws.length * reveal, drawH * 2);
          ctx.clip();
          ctx.drawImage(brush, -ws.length * 0.5, -drawH * 0.5, ws.length, drawH);
        } else {
          ctx.strokeStyle = pal.ink;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-ws.length * 0.5, 0);
          ctx.lineTo(ws.length * 0.5, 0);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }

  /**
   * 전각과 안개 앞, 인물 뒤에 흐르는 자연 입자.
   * 움직임을 줄인 설정에서는 떠도는 입자와 빗줄기를 멈춰 차분하게 둔다.
   */
  private drawForegroundAtmosphere(w: number, bgIndex: number, t: number, immortal: boolean, pal: StagePalette): void {
    if (this.calm) return;
    const ctx = this.ctx;
    const kind = atmosphereKind(bgIndex);
    ctx.save();
    if (kind === 'hill') {
      const count = 12;
      const p0 = this.particles.get('fx-petal-0');
      const p1 = this.particles.get('fx-petal-1');
      const leaf = this.particles.get('fx-leaf-0');
      for (let i = 0; i < count; i++) {
        const p = petalAt(i, count, t, w, HEIGHT);
        if (p.alpha <= 0.01) continue;
        const img = p.tint === 1 ? leaf : i % 2 === 0 ? p0 : p1;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        if (img) {
          const drawW = (p.tint === 1 ? 13 : 9.5) * (0.75 + p.rx * 0.14);
          const drawH = (drawW * img.naturalHeight) / img.naturalWidth;
          ctx.globalAlpha = Math.min(0.76, p.alpha * 1.65);
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        } else {
          ctx.fillStyle = p.tint === 0 ? `rgba(214, 148, 140, ${p.alpha})` : `rgba(182, 166, 118, ${p.alpha})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    } else if (kind === 'cloud' || kind === 'glory') {
      // 2-5: 선협편의 영기와 금박. 늘 열넷이고, 그중 넷은 뒤집히며 반짝이는 금박 조각이다
      const count = SPIRIT_MOTE_COUNT;
      const tint = kind === 'glory' ? '255, 224, 148' : '226, 244, 246';
      for (let i = 0; i < count; i++) {
        const m = spiritMoteAt(i, count, t, w, HEIGHT);
        if (m.alpha <= 0.01) continue;
        if (immortal) {
          const color = m.goldLeaf || i % 3 === 1 ? pal.gold : pal.jade;
          const moteArt = this.ink(MOTES[i % MOTES.length], color);
          ctx.save();
          ctx.translate(m.x, m.y);
          if (m.goldLeaf) {
            ctx.rotate(t * 0.45 + i * 1.3);
            ctx.scale(m.flip, 1);
          }
          const alpha = m.goldLeaf ? Math.min(0.68, m.alpha * 0.85 + m.glint) : m.alpha * 0.92;
          ctx.globalAlpha = alpha;
          const size = (m.goldLeaf ? 5.6 : 4.2) + m.r * 1.4;
          if (moteArt) {
            const h = (size * moteArt.height) / moteArt.width;
            ctx.drawImage(moteArt, -size / 2, -h / 2, size, h);
          } else {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(0, 0, m.r * 1.25, 0, Math.PI * 2);
            ctx.fill();
          }
          // 금박이 뒤집히는 찰나 은은한 반짝임(세기 0.7 아래)
          if (m.goldLeaf && m.glint > 0.06) {
            ctx.globalAlpha = Math.min(0.65, m.glint);
            ctx.fillStyle = 'rgb(255, 248, 214)';
            ctx.beginPath();
            ctx.arc(0, 0, m.r * 0.95, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          ctx.fillStyle = `rgba(${tint}, ${m.alpha * 0.35})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255, 252, 242, ${m.alpha})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (kind === 'night') {
      const count = 14;
      for (let i = 0; i < count; i++) {
        const f = fireflyAt(i, count, t, w, HEIGHT);
        ctx.fillStyle = `rgba(240, 224, 138, ${f.alpha * 0.28})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 248, 198, ${f.alpha})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'storm') {
      // 어두운 겁운과 밝은 운무 양쪽에서 다 읽히도록 수묵 먹청빛 빗줄기로 긋는다
      const count = 36;
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const r = rainAt(i, count, t, w, HEIGHT);
        ctx.strokeStyle = `rgba(62, 74, 92, ${Math.min(0.42, r.alpha * 1.25)})`;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x + r.dx, r.y + r.dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }


  private drawBackground(w: number, ground: number, index: number, now: number, pal: StagePalette): void {
    const ctx = this.ctx;
    let file = stagePainting(index, w);
    this.wantBackground(file);
    // 새 배경을 아직 받지 못했으면 보이던 배경을 그대로 둔다
    if (!this.backgrounds.get(file) && this.backgroundFile) file = this.backgroundFile;
    // 문파가 자라 배경이 바뀌면 전의 배경 위로 새 배경이 천천히 겹쳐 든다
    if (file !== this.backgroundFile && this.backgrounds.get(file)) {
      this.backgroundBefore = this.backgroundFile;
      this.backgroundFile = file;
      this.backgroundSince = this.backgroundBefore ? now : -Infinity;
    }
    const paint = (bg: HTMLImageElement, alpha: number, which: string) => {
      // 무대를 꽉 채우게 잘라 그린다. 바닥이 보이도록 아래쪽을 남긴다
      const stageAspect = w / HEIGHT;
      const bgAspect = bg.naturalWidth / bg.naturalHeight;
      ctx.globalAlpha = alpha;
      if (stageAspect >= bgAspect) {
        const sh = bg.naturalWidth / stageAspect;
        ctx.drawImage(bg, 0, bg.naturalHeight - sh, bg.naturalWidth, sh, 0, 0, w, HEIGHT);
      } else {
        const sw = bg.naturalHeight * stageAspect;
        // 좁은 화면에서는 가로를 잘라 낸다. 선계의 누각은 넓어서 더 오른쪽을 보여 준다
        const sx = (bg.naturalWidth - sw) * (immortalPaintings.has(which) ? 0.42 : which === sprites.backgrounds[0].file ? 0.29 : 0.2);
        ctx.drawImage(bg, sx, 0, sw, bg.naturalHeight, 0, 0, w, HEIGHT);
      }
      ctx.globalAlpha = 1;
    };
    const bg = this.backgrounds.get(file);
    if (bg) {
      const fade = this.calm ? 1 : Math.min(1, (now - this.backgroundSince) / BACKGROUND_FADE_MS);
      const before = this.backgrounds.get(this.backgroundBefore);
      if (fade < 1 && before) {
        paint(before, 1, this.backgroundBefore);
        paint(bg, fade, file);
      } else {
        paint(bg, 1, file);
      }
      return;
    }

    // 그림이 없을 때의 배경. 먼 산, 초가 한 채, 땅
    ctx.fillStyle = pal.paper;
    ctx.fillRect(0, 0, w, HEIGHT);
    ctx.beginPath();
    const peaks = [0.0, 0.62, 0.12, 0.42, 0.24, 0.58, 0.38, 0.34, 0.52, 0.56, 0.66, 0.38, 0.8, 0.6, 0.92, 0.44, 1.0, 0.58];
    for (let i = 0; i < peaks.length; i += 2) {
      const x = peaks[i] * w;
      const y = peaks[i + 1] * (ground - 40) + 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pal.inkFaint;
    ctx.lineWidth = 2;
    ctx.stroke();

    const hx = w * 0.08;
    ctx.strokeStyle = pal.inkSoft;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hx - 26, ground - 34, 52, 34);
    ctx.beginPath();
    ctx.moveTo(hx - 38, ground - 34);
    ctx.lineTo(hx, ground - 58);
    ctx.lineTo(hx + 38, ground - 34);
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  /** 문파의 전각과 제자. 주인공 뒤쪽에 선다 */
  private drawSect(w: number, ground: number, s: G.GameState, now: number, pal: StagePalette): void {
    const ctx = this.ctx;
    // 좁은 화면에서는 전각과 제자를 줄인다
    const fit = Math.max(0.5, Math.min(1, w / 760));

    for (const spot of HALL_SPOTS) {
      if (!spot.open(s)) continue;
      const initial = sprites.hall[spot.key];
      const level = spot.id ? s.halls[spot.id] : 0;
      const upgraded = spot.id && level && this.entered ? hallSprite(spot.id, level) : null;
      const painting = upgraded && sceneImage(upgraded.file);
      const info = painting && upgraded ? upgraded : initial;
      const image = painting ?? this.props.get(initial.file);
      const x = w * spot.x;
      const base = ground - spot.lift * fit;
      const height = painting
        ? Math.min(w * 0.105, (73 + hallForm(level) * 9) * fit) * info.height / info.width
        : spot.height * fit;
      if (!image) {
        this.drawHouse(x, base, height, pal);
        continue;
      }
      // 막 선 전각은 아래에서 번지듯 올라온다
      const born = this.hallBorn.get(spot.key);
      const rise = born === undefined || this.calm ? 1 : Math.min(1, Math.max(0, (now - born) / HALL_RISE_MS));
      const eased = 1 - (1 - rise) ** 3;
      const width = (height * info.width) / info.height;
      ctx.globalAlpha = 0.92 * eased;
      if (rise < 1) {
        // 아래쪽부터 드러나게 위를 가린다
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - width, base - height * eased, width * 2, height * eased + 2);
        ctx.clip();
        ctx.drawImage(image, x - width * info.anchorX, base - height, width, height);
        ctx.restore();
      } else {
        ctx.drawImage(image, x - width * info.anchorX, base - height, width, height);
      }
      ctx.globalAlpha = 1;
    }

    if (G.weaponUnlocked(s)) this.drawSmoke(w, ground, fit, now);

    // 출정한 동안에는 마당의 제자가 그만큼 준다
    if (this.crowdPending && G.sectUnlocked(s)) this.loadCrowd();
    const disciples = G.totalDisciples(s);
    const crowd = crowdSize(disciples);
    const marchers = Math.min(MARCH_SIZE, Math.floor(crowd / 2));
    const away = s.warring || this.marches.length > 0;
    const busy = !this.entered || away || s.duel || this.finish;
    // 평소에는 약방 앞 대열과 별도로 표국·장경각 앞에서 합을 맞춘다. 비무·출정 자리는 비워 둔다.
    const panorama = !busy && w >= 620 && panoramaAt(disciples);
    if (panorama) formation(ctx, panorama, w * .68, ground - 10 * fit, w * .155, 17 * fit, now, this.calm);
    const residents = busy ? 0 : drawResidents(ctx, s.disciples, now, this.calm, w * 0.47, ground + 14 * fit, w * 0.42, 31 * fit);
    this.drawCrowd(w, ground, away ? crowd - marchers : crowd - residents, fit, now);
    this.drawMarch(w, ground, marchers, fit, now);
    if (G.warUnlocked(s)) this.drawRivalBanner(w, ground, s, fit, now);
  }

  /**
   * 공략하는 맞수의 깃발. 출정하면 무대 오른쪽 끝, 행렬이 나가는 쪽에 올라온다.
   * 맞수의 병력이 줄수록 깃발이 바깥으로 기울고, 복속시키면 땅으로 넘어가며 옅어진다.
   * 깃대의 밑동을 축으로 돈다. 그림의 아래 끝에서 잰 가운데(anchorX)가 깃대의 밑동이다
   */
  private drawRivalBanner(w: number, ground: number, s: G.GameState, fit: number, now: number): void {
    if (!this.entered) return;
    const fall = this.bannerFall;
    const falling = fall && now - fall.born < BANNER_FALL_MS ? fall : null;
    if (fall && !falling) this.bannerFall = null;
    const rival = falling ? falling.rival : s.warring ? s.rivals : -1;
    if (rival < 0) return;
    const flag = sprites.campaign.flags[rival];
    const silk = sceneImage(flag.file);
    const image = silk ?? sceneImage(sprites.banners[rival].file);
    const info = silk ? flag : sprites.banners[rival];
    if (!image || !info) return;
    const height = BANNER_HEIGHT * fit;
    const width = (height * info.width) / info.height;
    const x = w - BANNER_INSET * fit;
    let tilt: number;
    let alpha = 1;
    if (falling) {
      // 처음에는 천천히, 나중에는 빠르게 넘어간다. 반쯤 넘어간 뒤로 옅어진다
      const p = (now - falling.born) / BANNER_FALL_MS;
      tilt = falling.from + (Math.PI / 2 - falling.from) * p * p;
      alpha = p < 0.5 ? 1 : 1 - (p - 0.5) * 2;
    } else {
      const strength = B.RIVALS[rival]?.strength ?? 1;
      const worn = Math.min(1, Math.max(0, s.warProgress / strength));
      const sway = this.calm ? 0 : Math.sin(now / 900) * 0.025;
      tilt = worn * BANNER_LEAN + sway;
      this.bannerTilt = tilt;
      // 출정한 직후에는 땅에서 솟듯 올라온다
      const rise = Math.min(1, (now - this.bannerBorn) / BANNER_RISE_MS);
      alpha = rise;
    }
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = 0.95 * alpha;
    ctx.translate(x, ground);
    // 바깥(오른쪽)으로 기운다
    ctx.rotate(tilt);
    ctx.drawImage(image, -width * info.anchorX, -height, width, height);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /**
   * 등선의 문과 선계의 문.
   * 선방 1위를 꺾어 선계의 문이 열릴 때(3-6)는 문 가운데에서 세로 빛 틈이 위아래로 800ms에 걸쳐 벌어진다.
   */
  private drawGate(w: number, now: number, immortal: boolean, mf: MomentFrame | null): void {
    // 선계의 문은 그림이 아직 오지 않았으면 등선의 문으로 그린다
    const own = immortal && this.gateTrue !== null;
    const image = own ? this.gateTrue : this.gate;
    if (!image) return;
    const ctx = this.ctx;
    const baseFade = Math.min(1, Math.max(0, (now - this.gateBorn) / GATE_FADE_MS));
    const gateMoment = mf && mf.kind === 'gate' ? mf : null;
    const fade = gateMoment
      ? Math.max(baseFade, this.calm ? 1 : Math.min(1, 0.35 + gateMoment.gather * 0.45 + gateMoment.stroke * 0.2))
      : baseFade;
    if (fade <= 0) return;
    const fit = Math.max(0.6, Math.min(1, w / 760));
    const info = own ? sprites.gateTrue : sprites.gate;
    const height = (own ? GATE_TRUE.height : GATE.height) * fit;
    const width = (height * info.width) / info.height;
    const sway = this.calm ? 0 : Math.sin(now / 2600) * 1.6 * fit;
    const x = w * GATE.x - width / 2;
    const y = HEIGHT * GATE.bottom - height + sway;
    const breathe = this.calm ? 0.5 : 0.5 + 0.5 * Math.sin(now / 1900);

    // 문에서 번지는 빛. 문보다 먼저 그려서 기둥과 지붕 뒤로 퍼진다
    const cx = x + width / 2;
    const cy = y + height * (own ? GATE_TRUE.light : 0.42);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, height * 0.95);
    glow.addColorStop(0, `rgba(255, 244, 208, ${(0.5 + 0.2 * breathe) * fade})`);
    glow.addColorStop(0.45, `rgba(255, 240, 200, ${(0.16 + 0.08 * breathe) * fade})`);
    glow.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - height, cy - height, height * 2, height * 2);

    // 드러날 때는 아래에서 조금 떠오른다
    ctx.globalAlpha = fade;
    const base = y + height + (1 - fade) * 10 * fit;
    if (!immortal || !openedGate(ctx, cx, base, height)) {
      ctx.drawImage(image, x, base - height, width, height);
    }
    ctx.globalAlpha = 1;

    // 3-6: 선계의 문 가운데에서 세로 빛 틈이 위아래로 벌어진다(800ms)
    if (gateMoment && gateMoment.stroke > 0 && gateMoment.strokeAlpha > 0.005) {
      const halfH = height * 0.48 * gateMoment.stroke;
      const riftW = (4 + 12 * gateMoment.stroke) * fit;
      ctx.save();
      const outer = ctx.createLinearGradient(cx - riftW * 1.6, cy, cx + riftW * 1.6, cy);
      outer.addColorStop(0, 'rgba(244, 250, 246, 0)');
      outer.addColorStop(0.5, `rgba(244, 250, 246, ${0.85 * gateMoment.strokeAlpha})`);
      outer.addColorStop(1, 'rgba(244, 250, 246, 0)');
      ctx.fillStyle = outer;
      ctx.fillRect(cx - riftW * 1.6, cy - halfH, riftW * 3.2, halfH * 2);

      const core = ctx.createLinearGradient(cx, cy - halfH, cx, cy + halfH);
      core.addColorStop(0, 'rgba(255, 252, 238, 0)');
      core.addColorStop(0.18, `rgba(255, 253, 244, ${0.98 * gateMoment.strokeAlpha})`);
      core.addColorStop(0.82, `rgba(255, 253, 244, ${0.98 * gateMoment.strokeAlpha})`);
      core.addColorStop(1, 'rgba(255, 252, 238, 0)');
      ctx.fillStyle = core;
      ctx.fillRect(cx - riftW * 0.38, cy - halfH, riftW * 0.76, halfH * 2);

      const lightStroke = this.ink('stroke-bar', `rgb(${IMMORTAL_PALETTE.glareRgb})`);
      if (lightStroke && halfH > 4) {
        ctx.translate(cx, cy);
        ctx.rotate(-Math.PI / 2);
        ctx.globalAlpha = 0.72 * gateMoment.strokeAlpha;
        ctx.drawImage(lightStroke, -halfH, -riftW * 0.55, halfH * 2, riftW * 1.1);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }

  /** 선계의 무대에서 수련대의 바닥이 끝나는 높이. 배경은 무대를 채우게 아래쪽을 남기고 잘라 그린다 */
  private floorEdge(w: number): number {
    const info = sprites.backgrounds[BACKGROUND_IMMORTAL];
    const shown = Math.min(1, w / HEIGHT >= info.width / info.height ? info.width / (w / HEIGHT) / info.height : 1);
    return HEIGHT * (1 - (1 - IMMORTAL_FLOOR_EDGE) / shown);
  }

  /**
   * 연단로. 금단에 오르면 수련대의 뒤쪽 끝에 놓인다. 단약을 굽는 동안에는 배의 구멍으로 불빛이 숨 쉬고 뚜껑에서 김이 오른다.
   */
  private drawFurnace(w: number, s: G.GameState, now: number, pal: StagePalette): void {
    const image = sceneImage(sprites.atelier.fires[s.baking ? 1 : 0].file, 'item-furnace.webp');
    if (!image) return;
    const ctx = this.ctx;
    const fit = Math.max(0.6, Math.min(1, w / 760));
    const height = FURNACE.height * fit;
    const width = height * image.naturalWidth / image.naturalHeight;
    const x = w * FURNACE.x;
    const base = this.floorEdge(w) + FURNACE.drop * fit;
    ctx.fillStyle = `rgba(${pal.inkRgb}, 0.13)`;
    ctx.beginPath();
    ctx.ellipse(x, base - 1, width * 0.46, 3.2 * fit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(image, x - width / 2, base - height, width, height);
    if (!s.baking) return;
    // 불빛. 배의 가운데에서 번진다
    const breathe = this.calm ? 0.7 : 0.7 + 0.3 * Math.sin(now / 620);
    const cy = base - height * 0.4;
    const reach = height * 0.62;
    const glow = ctx.createRadialGradient(x, cy, 0, x, cy, reach);
    glow.addColorStop(0, `rgba(255, 150, 60, ${0.5 * breathe})`);
    glow.addColorStop(0.5, `rgba(240, 110, 40, ${0.16 * breathe})`);
    glow.addColorStop(1, 'rgba(240, 110, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - reach, cy - reach, reach * 2, reach * 2);
    if (this.calm) return;
    // 김. 향화의 연기와 같은 덩이를 짧게 올린다
    const top = base - height + 2 * fit;
    const time = now / 4200;
    for (let step = 0; step < FURNACE_STEAM_PUFFS; step++) {
      const t = ((step + 0.5) / FURNACE_STEAM_PUFFS) ** 1.5;
      const px = x + Math.sin(t * 4.2 - time * Math.PI * 2) * (0.6 + t * 5) * fit - t * t * 7 * fit;
      const size = (1.8 + t * t * 9) * fit;
      ctx.globalAlpha = 0.4 * Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * (1 - t) ** 1.4;
      ctx.drawImage(this.incense, px - size, top - t * FURNACE_STEAM * fit - size * 1.2, size * 2, size * 2.4);
    }
    ctx.globalAlpha = 1;
  }

  /** 원영. 금빛 테 안에 가부좌를 튼 작은 사람의 모습이다. 도형으로 그린다 */
  private drawNascent(x: number, y: number, fit: number): void {
    const ctx = this.ctx;
    // 받은 그림이 있으면 그 둘레를 감쌀 만큼 빛을 넓힌다
    const reach = (this.nascent ? 22 : 11) * fit;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, reach);
    glow.addColorStop(0, 'rgba(255, 232, 150, 0.85)');
    glow.addColorStop(0.55, 'rgba(244, 196, 80, 0.32)');
    glow.addColorStop(1, 'rgba(244, 196, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    // 받은 그림이 있으면 결가부좌한 작은 원영을 세운다. y는 원영의 가운데다
    if (this.nascent) {
      const height = NASCENT_SIZE * fit;
      const width = (height * this.nascent.width) / this.nascent.height;
      ctx.drawImage(this.nascent, x - width / 2, y - height * 0.55, width, height);
      return;
    }
    ctx.fillStyle = 'rgba(255, 250, 228, 0.96)';
    ctx.strokeStyle = 'rgba(150, 104, 24, 0.75)';
    ctx.lineWidth = 0.7 * fit;
    // 몸. 무릎이 넓게 벌어진 앉은 모습이다
    ctx.beginPath();
    ctx.moveTo(x - 4.6 * fit, y + 4.6 * fit);
    ctx.quadraticCurveTo(x - 3.2 * fit, y - 1.6 * fit, x, y - 1.8 * fit);
    ctx.quadraticCurveTo(x + 3.2 * fit, y - 1.6 * fit, x + 4.6 * fit, y + 4.6 * fit);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 머리
    ctx.beginPath();
    ctx.arc(x, y - 3.8 * fit, 2.3 * fit, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  /**
   * 주인공의 등 뒤에 뜬 법보. 벼린 만큼 보인다. 저마다 조금씩 어긋나게 오르내린다.
   * x와 foot은 주인공의 발이 놓인 자리다. 앉아 있을 때는 몸이 낮아서 모아 그린다.
   */
  private drawArtifacts(x: number, foot: number, seated: boolean, count: number, guard: boolean, dim: boolean, fit: number, now: number): void {
    const ctx = this.ctx;
    const cy = foot - (seated ? 66 : 92) * fit;
    const spread = (seated ? 0.84 : 1) * fit;
    const shown = Math.min(count, ARTIFACT_SPOTS.length);
    for (let i = 0; i < shown + (guard ? 1 : 0); i++) {
      const index = i < shown ? i : B.ARTIFACTS.length;
      const image = sceneImage(sprites.atelier.jewels[index].file, `item-artifact-${index}.webp`);
      if (!image) continue;
      const spot = i < shown ? ARTIFACT_SPOTS[i] : GUARD_SPOT;
      const angle = (spot.angle * Math.PI) / 180;
      const bob = this.calm ? 0 : Math.sin((now / ARTIFACT_BOB_MS) * Math.PI * 2 + i * 1.3) * ARTIFACT_BOB * fit;
      const px = x + Math.cos(angle) * spot.reach * spread;
      const py = cy - Math.sin(angle) * spot.reach * spread + bob;
      const height = spot.height * fit * (seated ? 0.86 : 1);
      const width = height * image.naturalWidth / image.naturalHeight;
      // 금제로 봉한 법보는 옅게 뜬다. 호심경은 봉하지 않는다
      ctx.globalAlpha = dim && i < shown ? 0.28 : 0.96;
      ctx.drawImage(image, px - width / 2, py - height / 2, width, height);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 향화의 연기. 하계의 문파가 올리는 향이 구름 너머에서 가는 줄기로 올라와 풀어진다.
   * 쌓이는 향화가 많을수록 줄기가 는다. 움직임을 줄인 기기에서는 멈춰 있다.
   */
  private drawIncense(w: number, s: G.GameState, now: number): void {
    const rate = G.incenseRate(s);
    if (rate <= 0) return;
    const ctx = this.ctx;
    const base = this.floorEdge(w);
    const fit = Math.max(0.6, Math.min(1, w / 760));
    // 초당 하나에서 한 줄기, 열 배가 될 때마다 한 줄기씩 는다
    const count = Math.min(INCENSE_SPOTS.length, 1 + Math.max(0, Math.floor(Math.log10(rate) + 1)));
    const time = this.calm ? 0 : now / INCENSE_MS;
    // 옅은 덩이를 촘촘히 겹쳐서 한 줄기로 보이게 한다. 아래는 가늘고 위로 갈수록 풀어진다
    for (let i = 0; i < count; i++) {
      const x0 = w * INCENSE_SPOTS[i];
      const rise = INCENSE_RISE * fit * (0.8 + 0.1 * ((i * 7) % 5));
      for (let step = 0; step < INCENSE_PUFFS; step++) {
        // 가는 아래쪽에 덩이를 더 촘촘히 놓아서 끊겨 보이지 않게 한다
        const t = ((step + 0.5) / INCENSE_PUFFS) ** 1.7;
        // 올라갈수록 크게 굽이치고 오른쪽으로 조금 밀린다
        const x = x0 + Math.sin(t * 4.6 - time * Math.PI * 2 + i * 1.9) * (1 + t * 10) * fit + t * t * 18 * fit;
        const y = base - t * rise;
        const size = (2.6 + t * t * 15) * fit;
        ctx.globalAlpha = 0.34 * Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * (1 - t) ** 1.5;
        ctx.drawImage(this.incense, x - size, y - size * 1.2, size * 2, size * 2.4);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** 산허리를 흐르는 안개. 움직임을 줄인 기기에서는 제자리에 멈춰 있다 */
  private drawMist(w: number, background: number, now: number): void {
    const ctx = this.ctx;
    const seconds = this.calm ? 0 : now / 1000;
    if (background >= BACKGROUND_IMMORTAL && this.drawCloudSea(w, background, seconds)) return;
    for (const m of background >= 3 ? MIST_CLOUDS : MIST) {
      // 별밤에는 높은 데를 지나는 구름을 그리지 않는다. 짙은 하늘에 흰 띠로 보인다. 구름바다 위의 것만 둔다
      if (background === BACKGROUND_NIGHT && m.y < MIST_NIGHT_FROM) continue;
      const lane = w + m.width;
      const x = ((m.seed * lane + seconds * m.speed) % lane) - m.width;
      const centre = (x + m.width / 2) / w;
      // 왼쪽의 건물 앞에서는 보이지 않다가 서서히 드러난다
      const reveal = Math.min(1, Math.max(0, (centre - MIST_FROM) / (MIST_FULL - MIST_FROM)));
      if (reveal <= 0) continue;
      ctx.globalAlpha = m.alpha * reveal;
      ctx.drawImage(this.mist, x, HEIGHT * m.y - m.height / 2, m.width, m.height);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 선계의 구름바다. 받은 구름 붓 자국을 두 층으로 흘린다. 그림이 다 오기 전에는 그리지 않고 false를 돌려줘 전의 안개가 보이게 한다.
   * 하계의 안개와 같은 규칙을 따른다. 별밤에는 높은 구름을 빼고, 왼쪽의 전각 앞에서는 보이지 않다가 서서히 드러난다
   */
  private drawCloudSea(w: number, background: number, seconds: number): boolean {
    const arts = [this.ink('fx-cloud-0', CLOUD_TINT), this.ink('fx-cloud-1', CLOUD_TINT), this.ink('fx-cloud-2', CLOUD_TINT)];
    const shades = [this.ink('fx-cloud-0', IMMORTAL_PALETTE.ink), this.ink('fx-cloud-1', IMMORTAL_PALETTE.ink), this.ink('fx-cloud-2', IMMORTAL_PALETTE.ink)];
    if (arts.some((art) => !art) || shades.some((art) => !art)) return false;
    const ctx = this.ctx;
    for (const c of CLOUD_SEA) {
      const height = seaCloudHeight(c);
      // 별밤에는 구름바다 위로 솟는 덩이를 그리지 않는다. 짙은 하늘에 흰 띠로 보인다. 하계의 안개와 달리 덩이가 커서 위 끝으로 가른다
      if (background === BACKGROUND_NIGHT && c.y - height / 2 / HEIGHT < MIST_NIGHT_FROM) continue;
      const x = driftX(c.seed, c.width, c.speed, w, seconds);
      const centre = (x + c.width / 2) / w;
      const reveal = Math.min(1, Math.max(0, (centre - MIST_FROM) / (MIST_FULL - MIST_FROM)));
      if (reveal <= 0) continue;
      const top = HEIGHT * c.y - height / 2;
      ctx.globalAlpha = c.alpha * reveal * CLOUD_SHADE;
      ctx.drawImage(shades[c.art]!, x, top + height * CLOUD_SHADE_DROP, c.width, height);
      ctx.globalAlpha = c.alpha * reveal;
      ctx.drawImage(arts[c.art]!, x, top, c.width, height);
    }
    ctx.globalAlpha = 1;
    return true;
  }

  /** 대장간 굴뚝의 연기. 작은 덩이가 차례로 올라가며 퍼지고 옅어진다 */
  private drawSmoke(w: number, ground: number, fit: number, now: number): void {
    if (this.calm) return;
    const spot = HALL_SPOTS.find((s) => s.key === 'hall-forge')!;
    const info = sprites.hall[spot.key];
    const born = this.hallBorn.get(spot.key);
    if (!this.props.get(info.file) || (born !== undefined && now - born < HALL_RISE_MS)) return;
    const ctx = this.ctx;
    const height = spot.height * fit;
    const width = (height * info.width) / info.height;
    const x = w * spot.x - width * info.anchorX + width * FORGE_CHIMNEY;
    const y = ground - spot.lift * fit - height + 2 * fit;
    for (let i = 0; i < SMOKE_PUFFS; i++) {
      const p = ((now / SMOKE_MS + i / SMOKE_PUFFS) % 1 + 1) % 1;
      const sway = Math.sin(p * 5 + i * 2.1) * 3 * fit - p * 7 * fit;
      const size = (4.5 + p * 10) * fit;
      // 막 나올 때와 사라질 때 옅다. 덩이가 옆으로 넓적해서 세로로 늘여 둥글게 그린다
      ctx.globalAlpha = 0.85 * Math.sin(Math.min(1, p * 5) * Math.PI * 0.5) * (1 - p) ** 1.3;
      ctx.drawImage(this.smoke, x + sway - size, y - p * 36 * fit - size * 1.2, size * 2, size * 2.4);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 문파 대전의 행렬. 출정하면 제자 몇이 깃발을 들고 마당에서 오른쪽 끝으로 걸어 나가고,
   * 복속시키면 오른쪽 끝에서 걸어 돌아온다.
   */
  private drawMarch(w: number, ground: number, count: number, fit: number, now: number): void {
    const march = this.marches[0];
    if (!march) return;
    if (march.born < 0) march.born = now;
    const p = (now - march.born) / MARCH_MS;
    if (p >= 1 || count <= 0 || this.calm) {
      this.marches.shift();
      return;
    }
    const art = this.crowd.get('disciple-train');
    const ctx = this.ctx;
    const height = CROWD_STAND * fit;
    const home = w * (CROWD_LEFT + CROWD_SPAN * 0.5);
    const gate = w + 30 * fit;
    const gap = 14 * fit;
    // 나갈 때는 마당에서 끝으로, 돌아올 때는 끝에서 마당으로. 처음과 끝은 천천히 걷는다
    const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    const head = march.out ? home + (gate + count * gap - home) * eased : gate + (home - count * gap - gate) * eased;
    const facing = march.out ? 1 : -1;
    const base = ground + 9 * fit;
    // 마당에서 떠날 때와 마당에 닿을 때는 무리에 섞이듯 옅어진다
    const fade = Math.min(1, (march.out ? p : 1 - p) * 8);
    for (let i = count - 1; i >= 0; i--) {
      const x = head - facing * i * gap;
      const y = base - i % 2 * 3 * fit;
      ctx.globalAlpha = 0.92 * fade;
      const leader = i === 0;
      if (drawMarcher(ctx, leader ? 'leader' : 'pupil', x, y, height * (leader ? 2.15 : 1.24), now + i * 96, !march.out)) continue;
      // 새 행렬을 아직 받지 못한 동안에는 원래 무리의 그림을 쓴다.
      if (!art) continue;
      const width = height * art.width / art.height;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing, 1);
      ctx.drawImage(art, -width * sprites.disciple['disciple-train'].anchorX, -height, width, height);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /**
   * 앞마당의 제자들. 전각 앞에 줄을 지어 서서 목검을 치켜들었다가 한 번씩 내리친다.
   * 줄마다 박자를 조금씩 늦추고 같은 줄 안에서도 사람마다 조금씩 어긋나게 해서, 다 같이 까딱이지 않고 저마다 수련하는 것처럼 보이게 한다.
   * 전에는 치켜든 그림 한 장을 줄 전체가 같은 박자에 발끝을 축으로 기울여서 종이 인형 줄처럼 보였다(사용자가 짚었다).
   * 뒷줄부터 그려서 앞줄이 뒷줄의 발을 가린다.
   */
  private drawCrowd(w: number, ground: number, shown: number, fit: number, now: number): void {
    if (shown <= 0) return;
    const ctx = this.ctx;
    const rows = Math.ceil(shown / CROWD_ROW);
    const left = w * CROWD_LEFT;
    const span = w * CROWD_SPAN;
    for (let r = rows - 1; r >= 0; r--) {
      const inRow = Math.min(CROWD_ROW, shown - r * CROWD_ROW);
      // 줄이 둘을 넘으면 맨 앞줄은 좌선한다
      const sit = r === 0 && rows > 1;
      const base = ground - (7 + r * 6.5) * fit;
      for (let i = 0; i < inRow; i++) {
        const x = left + ((i + 0.5 + (r % 2) * 0.5) / (CROWD_ROW + 0.5)) * span;
        // 사람마다 정해진 어긋남. 황금비로 흩어 이웃끼리 비슷하지 않게 한다
        const offset = (((r * 7 + i * 13) * 0.6180339) % 1) * CROWD_SPREAD;
        const beat = ((now / CROWD_BEAT_MS + r * 0.22 + offset) % 1 + 1) % 1;
        const key = crowdPose(sit, !this.calm && beat < CROWD_STRIKE, this.crowd.has('disciple-raise'));
        const art = this.crowd.get(key);
        // 그림은 모두 같은 높이로 줄여 두었다. 내리친 자세는 몸을 숙여 키가 작으니 받은 그림의 키에 맞춰 줄인다
        const height = sit ? CROWD_SIT * fit : CROWD_STAND * fit * (sprites.disciple[key].height / sprites.disciple[key === 'disciple-train' ? key : 'disciple-raise'].height);
        if (!art) {
          ctx.fillStyle = 'rgba(38, 35, 31, 0.35)';
          ctx.fillRect(x - 1.5 * fit, base - height, 3 * fit, height);
          continue;
        }
        const width = (height * art.width) / art.height;
        // 발이 닿는 자리를 맞춰 그림만 바꾼다
        const anchor = sprites.disciple[key].anchorX;
        ctx.globalAlpha = 0.92;
        ctx.drawImage(art, x - width * anchor, base - height, width, height);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** 그림을 읽지 못했을 때 전각 자리에 그리는 집 모양 */
  private drawHouse(x: number, base: number, height: number, pal: StagePalette): void {
    const ctx = this.ctx;
    const half = height * 0.45;
    const wall = height * 0.6;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = pal.inkSoft;
    ctx.fillStyle = `rgba(${pal.inkRgb}, 0.2)`;
    ctx.beginPath();
    ctx.rect(x - half, base - wall, half * 2, wall);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - half * 1.4, base - wall);
    ctx.lineTo(x, base - height);
    ctx.lineTo(x + half * 1.4, base - wall);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  /** 그림을 읽지 못했을 때 쓰는 도형 인물 */
  private drawFigure(
    x: number,
    ground: number,
    o: { color: string; seated: boolean; facing: 1 | -1; sword: boolean; weapon: number; build: 'hero' | FoeKind; flash: boolean },
    pal: StagePalette,
  ): void {
    const ctx = this.ctx;
    const scale = o.build === 'tough' ? 1.25 : o.build === 'heavy' ? 1.1 : 1;
    const half = (o.build === 'tough' ? 22 : o.build === 'fast' ? 11 : 15) * (o.seated ? 1.5 : 1);
    const height = (o.seated ? 34 : 56) * scale;
    const headR = 10 * scale;
    const top = ground - height;

    ctx.lineWidth = 2;
    ctx.strokeStyle = o.color;
    ctx.fillStyle = o.flash ? 'rgba(168, 67, 47, 0.35)' : pal.paper;

    ctx.beginPath();
    ctx.moveTo(x - half, ground);
    ctx.lineTo(x - half * 0.45, top);
    ctx.lineTo(x + half * 0.45, top);
    ctx.lineTo(x + half, ground);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, top - headR - 1, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (o.sword) {
      const len = (o.build === 'heavy' ? 46 : 34) + o.weapon * 5;
      ctx.lineWidth = (o.build === 'heavy' ? 4 : 2) + o.weapon;
      ctx.beginPath();
      if (o.seated) {
        ctx.moveTo(x - 20, ground - 8);
        ctx.lineTo(x + 20, ground - 8);
      } else {
        ctx.moveTo(x + o.facing * 6, top + 22);
        ctx.lineTo(x + o.facing * (6 + len), top + 4);
      }
      ctx.stroke();
    }
  }

  /**
   * 무대 왼쪽 위의 경지 낙관이 무대의 어디까지 덮는지 잰다. 대결 띠가 낙관과 겹치지 않게 오른쪽으로 비킨다.
   * 낙관은 화면 틀의 것이라 무대가 직접 재고, 겨루는 동안에도 0.5초에 한 번만 잰다.
   * 전에는 낙관 옆의 '다음 해금' 판도 쟀는데, 그 판은 돌파 줄로 옮겨 갔다
   */
  private reservedLeft(now: number): number {
    // 좁은 화면에서 첫 프레임 뒤에 낙관이 내려가면 곧바로 다시 잰다.
    const dueling = this.canvas.parentElement?.classList.contains('dueling') ?? false;
    if (dueling === this.reserved.dueling && now - this.reserved.at < 500) return this.reserved.left;
    this.reserved.dueling = dueling;
    this.reserved.at = now;
    const box = this.canvas.getBoundingClientRect();
    let left = 0;
    for (const panel of this.canvas.parentElement?.querySelectorAll<HTMLElement>('.stage-seal') ?? []) {
      if (panel.hidden || box.height <= 0) continue;
      const at = panel.getBoundingClientRect();
      const zoom = box.height / HEIGHT;
      // 무대의 위쪽 70픽셀 안에 걸쳐 있을 때만 비킨다
      if (at.width > 0 && at.bottom > box.top && (at.top - box.top) / zoom < 70) left = Math.max(left, (at.right - box.left) / zoom + 8);
    }
    this.reserved.left = left;
    return left;
  }

  /**
   * 비무 대결 띠. 바깥에서부터 초상, 체력 막대, 가운데의 청동 원판 순이고 상대 쪽은 좌우가 뒤집힌다.
   * 막대 아래 이름패에 주인공은 경지를, 상대는 이름을 적는다. 원판에는 남은 초를 크게 적고 둘레의 금빛 고리가 줄어든다.
   * 전에는 얇은 네모 막대 둘 사이의 하늘에 작은 글자로 '20초'만 적혀 눈에 들어오지 않았다
   */
  private drawDuelBand(s: G.GameState, w: number, heroX: number, foeX: number, heroRatio: number, foeRatio: number, left: number, aura: string, foeName: string, key: string, now: number, pal: StagePalette, finalStand?: boolean): void {
    // 맞은 자국. 상대가 바뀌면 처음부터 다시 잰다. 낙관의 끝도 그때 다시 잰다
    if (this.trail.key !== key) {
      this.trail = { key, hero: heroRatio, foe: foeRatio, at: now };
      this.reserved.at = -Infinity;
    }
    const step = Math.min(0.25, Math.max(0, (now - this.trail.at) / 1000));
    const at = bandLayout(w, heroX, foeX, this.reservedLeft(now));
    this.ctx.save();
    this.ctx.scale(at.scale, at.scale);
    const y = 32;
    this.trail.hero = trailAfter(this.trail.hero, heroRatio, step);
    this.trail.foe = trailAfter(this.trail.foe, foeRatio, step);
    this.trail.at = now;
    this.drawHudBar(at.heroBar[0], at.heroBar[1], y, heroRatio, this.trail.hero, aura, false, now, pal);
    this.drawHudBar(at.foeBar[0], at.foeBar[1], y, foeRatio, this.trail.foe, finalStand ? '#ff7628' : FOE_BAR, true, now, pal, finalStand);
    // 초상. 주인공은 지금 복장의 초상, 상대는 그 그림에서 얼굴을 잘라 온다. 상대는 무대에서처럼 왼쪽을 본다
    const portrait = this.portrait();
    if (portrait) {
      const side = portrait.naturalWidth * 0.64;
      this.drawRing(portrait, portrait.naturalWidth * 0.18, 0, side, at.heroRing, y, false, pal);
    } else this.drawRing(null, 0, 0, 0, at.heroRing, y, false, pal);
    const foe = this.duelFoeArt;
    if (foe) {
      const face = faceBox(foe.file, foe.image.naturalWidth, foe.image.naturalHeight);
      this.drawRing(foe.image, face.x, face.y, face.side, at.foeRing, y, true, pal);
    } else this.drawRing(null, 0, 0, 0, at.foeRing, y, true, pal);
    // 이름패는 막대 아래, 초상 쪽 끝에 붙인다
    // 이름패는 원래의 크기와 여백으로 둘 다 들어갈 때만 단다. 좁은 화면에서 글을 줄이거나 잘라 띠를 망가뜨리기보다 패를 뺀다(사용자가 골랐다).
    // 한쪽만 빠지면 띠가 기울어 보여서 둘 중 하나라도 넘치면 둘 다 뺀다
    const room = at.bar;
    const heroName = G.stageName(s.stage);
    const heroWidth = this.plateWidth(heroName);
    const foeWidth = this.plateWidth(foeName);
    if (heroWidth <= room && foeWidth <= room) {
      this.drawPlate(heroName, heroWidth, at.heroBar[0], y + 21, pal);
      this.drawPlate(foeName, foeWidth, at.foeBar[1] - foeWidth, y + 21, pal);
    }
    this.drawDial(at.cx, y, left, now, pal);
    this.ctx.restore();
  }

  /** 대결 띠의 막대. 청동 구름 틀 안을 수묵 붓결·칠기 음영·기운 광택으로 채운다 */
  private drawHudBar(x0: number, x1: number, y: number, ratio: number, trail: number, color: string, fromRight: boolean, now: number, pal: StagePalette, finalStand?: boolean): void {
    const ctx = this.ctx;
    const frame = this.hud.get('hud-bar');
    const info = sprites.hud['hud-bar'];
    const h = 18;
    const k = h / info.height;
    // 받은 틀에서 안쪽의 자리(픽셀). 끝의 구름무늬 장식은 늘이지 않는다
    const cap = 90 * k;
    const innerL = x0 + 87 * k;
    const innerR = x1 - (info.width - 757) * k;
    const innerT = y - h / 2 + 23 * k;
    const innerH = 40 * k;
    const span = innerR - innerL;
    const fill = (from: number, ratioOf: number) => {
      const len = span * Math.max(0, Math.min(1, ratioOf));
      return fromRight ? [innerR - len, len] : [from, len];
    };
    ctx.save();
    // 1) 음각 홈(빈 자리): 위쪽이 깊고 가운데가 은은히 비치는 먹칠 홈
    const trough = ctx.createLinearGradient(0, innerT, 0, innerT + innerH);
    trough.addColorStop(0, 'rgba(14, 13, 12, 0.9)');
    trough.addColorStop(0.45, 'rgba(34, 31, 27, 0.84)');
    trough.addColorStop(1, 'rgba(20, 18, 16, 0.9)');
    ctx.fillStyle = trough;
    ctx.fillRect(innerL, innerT, span, innerH);

    // 2) 맞은 피해 잔상: 고서 금박 빛깔로 서서히 줄어든다
    const [tx, tw] = fill(innerL, trail);
    if (tw > 0.5) {
      const trailGrad = ctx.createLinearGradient(0, innerT, 0, innerT + innerH);
      trailGrad.addColorStop(0, 'rgba(250, 236, 186, 0.92)');
      trailGrad.addColorStop(0.55, 'rgba(218, 178, 96, 0.88)');
      trailGrad.addColorStop(1, 'rgba(156, 114, 46, 0.9)');
      ctx.fillStyle = trailGrad;
      ctx.fillRect(tx, innerT, tw, innerH);
    }

    // 3) 체력 본체: 단색 대신 칠기·옥석 입체 음영 + 붓결 텍스처 + 흐르는 기운 광택
    const [fx, fw] = fill(innerL, ratio);
    if (fw > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx, innerT, fw, innerH);
      ctx.clip();

      ctx.fillStyle = color;
      ctx.fillRect(fx, innerT, fw, innerH);

      // 초상 쪽(뿌리)은 짙고 줄어드는 선단 쪽은 밝아지는 가로 명암
      const flow = ctx.createLinearGradient(fromRight ? innerR : innerL, 0, fromRight ? innerL : innerR, 0);
      flow.addColorStop(0, 'rgba(14, 10, 10, 0.28)');
      flow.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
      flow.addColorStop(1, 'rgba(255, 246, 214, 0.26)');
      ctx.fillStyle = flow;
      ctx.fillRect(fx, innerT, fw, innerH);

      // 수묵 붓 자국 결을 겹쳐 손으로 칠한 회화 질감을 입힌다
      const darkGrain = this.ink('stroke-bar', pal.ink);
      if (darkGrain) {
        ctx.globalAlpha = 0.24;
        ctx.drawImage(darkGrain, innerL - 4, innerT - 2, span + 8, innerH + 4);
      }
      const lightGrain = this.ink('stroke-bar', `rgb(${pal.glareRgb})`);
      if (lightGrain) {
        ctx.globalAlpha = 0.16;
        ctx.drawImage(lightGrain, innerL + 6, innerT - 3, span + 6, innerH + 3);
      }
      ctx.globalAlpha = 1;

      // 둥근 칠기·옥석의 상단 하이라이트와 하단 음영
      const gloss = ctx.createLinearGradient(0, innerT, 0, innerT + innerH);
      gloss.addColorStop(0, 'rgba(255, 250, 232, 0.45)');
      gloss.addColorStop(0.32, 'rgba(255, 246, 218, 0.12)');
      gloss.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      gloss.addColorStop(1, 'rgba(12, 8, 8, 0.46)');
      ctx.fillStyle = gloss;
      ctx.fillRect(fx, innerT, fw, innerH);

      // 평온 모드가 아닐 때는 초상 쪽에서 선단으로 은은한 비단빛이 흐른다
      if (!this.calm) {
        const phase = ((now / 3600) % 1);
        const bandW = Math.max(24, span * 0.24);
        const sweepX = fromRight
          ? innerR - (span + bandW) * phase
          : innerL - bandW + (span + bandW) * phase;
        const sheen = ctx.createLinearGradient(sweepX, innerT, sweepX + bandW, innerT + innerH);
        sheen.addColorStop(0, 'rgba(255, 248, 224, 0)');
        sheen.addColorStop(0.5, 'rgba(255, 248, 224, 0.22)');
        sheen.addColorStop(1, 'rgba(255, 248, 224, 0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(fx, innerT, fw, innerH);
      }

      // 줄어드는 선단의 금빛 테두리선
      if (ratio > 0.01 && ratio < 0.995) {
        const tipX = fromRight ? fx : fx + fw;
        const tipGlow = ctx.createLinearGradient(tipX - 5, 0, tipX + 5, 0);
        tipGlow.addColorStop(0, 'rgba(255, 246, 214, 0)');
        tipGlow.addColorStop(0.5, 'rgba(255, 248, 222, 0.85)');
        tipGlow.addColorStop(1, 'rgba(255, 246, 214, 0)');
        ctx.fillStyle = tipGlow;
        ctx.fillRect(tipX - 5, innerT, 10, innerH);
      }
      ctx.restore();
    }

    // 홈 위·아래의 미세한 음각 테두리
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(innerL, innerT, span, 1);
    ctx.fillStyle = 'rgba(232, 214, 170, 0.18)';
    ctx.fillRect(innerL, innerT + innerH - 1, span, 1);
    ctx.restore();
    if (frame) {
      const sw = info.width;
      const sh = info.height;
      const capSrc = 90;
      ctx.drawImage(frame, 0, 0, capSrc, sh, x0, y - h / 2, cap, h);
      ctx.drawImage(frame, capSrc, 0, sw - capSrc * 2, sh, x0 + cap, y - h / 2, x1 - x0 - cap * 2, h);
      ctx.drawImage(frame, sw - capSrc, 0, capSrc, sh, x1 - cap, y - h / 2, cap, h);
    }
    // 맞수의 남은 체력 삼 할을 가리키는 금니 표식.
    if (finalStand !== undefined) {
      ctx.save();
      ctx.translate(innerR - span * LAST_STAND, innerT - 4);
      ctx.rotate(Math.PI / 4);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#301810';
      ctx.fillStyle = finalStand ? '#f65c21' : '#ffe093';
      ctx.strokeRect(-3, -3, 6, 6);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }

  /** 초상 테. 테 안쪽 원에 그림의 한 정사각형을 넣는다 */
  private drawRing(image: CanvasImageSource | null, sx: number, sy: number, side: number, x: number, y: number, flip: boolean, pal: StagePalette): void {
    const ctx = this.ctx;
    const r = (RING_D * RING_INNER) / 2 + 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.paper;
    ctx.fill();
    if (image && side > 0) {
      ctx.clip();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(image, sx, sy, side, side, -r, -r, r * 2, r * 2);
    }
    ctx.restore();
    const ring = this.hud.get('hud-ring');
    if (ring) ctx.drawImage(ring, x - RING_D / 2, y - RING_D / 2, RING_D, RING_D);
  }

  /** 청동 원판. 음각 홈 안을 금니 광택 고리와 빛나는 선단 구슬이 따라 돌며 남은 초를 알린다 */
  private drawDial(x: number, y: number, left: number, now: number, pal: StagePalette): void {
    const ctx = this.ctx;
    const dial = this.hud.get('hud-dial');
    const info = sprites.hud['hud-dial'];
    const dh = (DIAL_D * info.height) / info.width;
    if (dial) ctx.drawImage(dial, x - DIAL_D / 2, y - dh / 2, DIAL_D, dh);
    const warn = left < 5;
    const ratio = Math.max(0, Math.min(1, left / B.DUEL_TIME_LIMIT));
    const r = DIAL_D * 0.345;
    const startA = -Math.PI / 2;
    const endA = startA + Math.PI * 2 * ratio;
    ctx.save();

    // 1) 청동판 안쪽 음각 홈(360도 트랙)
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.42)';
    ctx.stroke();

    if (ratio > 0.005) {
      // 2) 은은한 바깥 광채
      ctx.beginPath();
      ctx.arc(x, y, r, startA, endA);
      ctx.lineWidth = 5.6;
      ctx.lineCap = 'round';
      ctx.strokeStyle = warn ? 'rgba(218, 60, 34, 0.36)' : 'rgba(224, 176, 78, 0.28)';
      ctx.stroke();

      // 3) 금니·주홍 금속 그라데이션 호
      const arcGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      if (warn) {
        arcGrad.addColorStop(0, '#ff9868');
        arcGrad.addColorStop(0.5, '#d43a22');
        arcGrad.addColorStop(1, '#8c1c12');
      } else {
        arcGrad.addColorStop(0, '#fae7a8');
        arcGrad.addColorStop(0.5, '#cfa048');
        arcGrad.addColorStop(1, '#946822');
      }
      ctx.beginPath();
      ctx.arc(x, y, r, startA, endA);
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = arcGrad;
      ctx.stroke();

      // 4) 호 안쪽의 얇은 금빛 하이라이트 실선
      ctx.beginPath();
      ctx.arc(x, y, r - 0.65, startA, endA);
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.strokeStyle = warn ? 'rgba(255, 224, 200, 0.62)' : 'rgba(255, 250, 232, 0.68)';
      ctx.stroke();

      // 5) 남은 시간 끝머리에 맺히는 빛 구슬(불씨)
      const tipX = x + Math.cos(endA) * r;
      const tipY = y + Math.sin(endA) * r;
      const pulse = warn && !this.calm ? 0.75 + 0.25 * Math.sin(now * 0.016) : 1;
      const beadGlow = ctx.createRadialGradient(tipX, tipY, 0.4, tipX, tipY, 5.2 * pulse);
      beadGlow.addColorStop(0, warn ? 'rgba(255, 238, 210, 0.95)' : 'rgba(255, 250, 228, 0.95)');
      beadGlow.addColorStop(0.45, warn ? 'rgba(226, 68, 36, 0.65)' : 'rgba(232, 184, 82, 0.55)');
      beadGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = beadGlow;
      ctx.beginPath();
      ctx.arc(tipX, tipY, 5.2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tipX, tipY, 1.85, 0, Math.PI * 2);
      ctx.fillStyle = '#fff9e6';
      ctx.fill();
    }

    ctx.font = `700 21px ${PRINT_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(${pal.paperRgb}, 0.88)`;
    const text = String(Math.ceil(left));
    ctx.strokeText(text, x, y + 1);
    ctx.fillStyle = warn ? WARN : pal.ink;
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  /** 이름패의 너비. 글을 한지 판 안의 가운데에 양옆 여백을 두고 적는다 */
  private plateWidth(text: string): number {
    const ctx = this.ctx;
    const info = sprites.hud['hud-plate'];
    const k = PLATE_H / info.height;
    ctx.save();
    ctx.font = `600 11px ${LABEL_FONT}`;
    const width = ctx.measureText(text).width + PLATE_PAD * 2 + (PLATE_INNER_LEFT + PLATE_INNER_RIGHT) * k;
    ctx.restore();
    return Math.max(52 * k * 2 + 12, width);
  }

  /**
   * 이름패. 좌표와 너비 모두 축소하기 전의 대결 띠 기준이다.
   * 가운데를 늘이고 양 끝의 장식은 그대로 둔다.
   */
  private drawPlate(text: string, width: number, x0: number, y: number, pal: StagePalette): void {
    const ctx = this.ctx;
    const plate = this.hud.get('hud-plate');
    const info = sprites.hud['hud-plate'];
    const h = PLATE_H;
    const k = h / info.height;
    const capSrc = 52;
    const cap = capSrc * k;
    // 받은 그림에서 한지 판이 시작하고 끝나는 자리(양 끝의 구름무늬를 뺀 안쪽). 글은 이 안의 가운데에 적는다.
    // 전에는 글의 너비에 구름무늬만 더해서 글이 틀에 딱 붙어 보였다(사용자가 짚었다)
    const innerL = PLATE_INNER_LEFT * k;
    const innerR = PLATE_INNER_RIGHT * k;
    ctx.save();
    ctx.font = `600 11px ${LABEL_FONT}`;
    if (plate) {
      ctx.drawImage(plate, 0, 0, capSrc, info.height, x0, y - h / 2, cap, h);
      ctx.drawImage(plate, capSrc, 0, info.width - capSrc * 2, info.height, x0 + cap, y - h / 2, width - cap * 2, h);
      ctx.drawImage(plate, info.width - capSrc, 0, capSrc, info.height, x0 + width - cap, y - h / 2, cap, h);
    } else {
      ctx.fillStyle = `rgba(${pal.paperRgb}, 0.92)`;
      ctx.fillRect(x0, y - h / 2, width, h);
    }
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x0 + innerL + (width - innerL - innerR) / 2, y + 0.5);
    ctx.restore();
  }

  /** 주인공의 초상. 지금 복장의 것을 쓸 때 받는다 */
  private portrait(): HTMLImageElement | null {
    const index = this.costume;
    const have = this.portraits.get(index);
    if (have !== undefined) return have;
    this.portraits.set(index, null);
    const image = new Image();
    image.onload = () => {
      this.portraits.set(index, image);
    };
    image.src = assetUrl(sprites.portraits[index].file);
    return null;
  }

  /**
   * 수련할 때 주인공에게 모여드는 기운(2-1, 2-5).
   * 하계는 먹빛 기운을 땅에서 끌어모으고, 선계는 금니 기운이 주인공에게 모여든 뒤 위로 한 뼘 떠올랐다 사라진다.
   */
  private drawMotes(cx: number, cy: number, radius: number, t: number, s: G.GameState, pal: StagePalette): void {
    const ctx = this.ctx;
    const want = s.duel ? 0 : Math.min(26, 6 + s.stage * 2 + (G.breathActive(s) ? 8 : 0));
    while (this.motes.length < want) {
      this.motes.push({ angle: Math.random() * Math.PI * 2, dist: 0.4 + Math.random() * 0.6, speed: 0.25 + Math.random() * 0.35 });
    }
    if (this.motes.length > want) this.motes.length = want;
    ctx.fillStyle = pal.mote;
    // 받은 먹 방울을 세계 팔레트(하계 옅은 먹, 선계 금니)로 물들여 쓴다
    for (const [k, m] of this.motes.entries()) {
      let x: number;
      let y: number;
      let alpha: number;
      if (s.ascended) {
        const u = ((t * m.speed + m.dist) % 1 + 1) % 1;
        if (u < 0.65) {
          const g = 1 - u / 0.65;
          const r = radius * (0.28 + g * 1.45);
          x = cx + Math.cos(m.angle + t * 0.3) * r;
          y = cy + Math.sin(m.angle + t * 0.3) * r * 0.8;
          alpha = Math.min(1, (1 - g) * 2.2) * 0.82;
        } else {
          // 모여든 뒤 위로 한 뼘(58px) 떠올랐다 사라진다
          const up = (u - 0.65) / 0.35;
          const rEnd = radius * 0.28;
          x = cx + Math.cos(m.angle + t * 0.3) * rEnd * (1 - up * 0.45) + Math.sin(up * 4 + m.angle) * 4;
          y = cy + Math.sin(m.angle + t * 0.3) * rEnd * 0.8 - up * 58;
          alpha = (1 - up * up) * 0.82;
        }
      } else {
        const phase = (m.dist - ((t * m.speed) % 1) + 1) % 1;
        const r = radius * (0.4 + phase * 1.5);
        x = cx + Math.cos(m.angle + t * 0.3) * r;
        y = cy + Math.sin(m.angle + t * 0.3) * r * 0.8;
        alpha = Math.min(1, phase * 1.6) * 0.8;
      }
      ctx.globalAlpha = alpha;
      const drop = this.ink(MOTES[k % MOTES.length], pal.mote);
      if (drop) {
        const size = 4.6;
        ctx.drawImage(drop, x - size / 2, y - size / 2, size, (size * drop.height) / drop.width);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawRings(cx: number, cy: number, now: number, realm: number, pal: StagePalette): void {
    const ctx = this.ctx;
    this.rings = this.rings.filter((r) => now - r.born < (r.life ?? 1200));
    for (const r of this.rings) {
      const p = (now - r.born) / (r.life ?? 1200);
      if (p < 0) continue;
      const reach = r.reach ?? 250;
      ctx.beginPath();
      ctx.arc(cx, cy, reach * 0.12 + p * reach * 0.88, 0, Math.PI * 2);
      ctx.strokeStyle = r.aura ? `rgba(${auraOf(realm)}, ${0.7 * (1 - p)})` : `rgba(${pal.ringRgb}, ${pal.ringAlpha * (1 - p)})`;
      ctx.lineWidth = 3 * (1 - p) + 0.5;
      ctx.stroke();
    }
  }

  private drawFloaters(now: number, pal: StagePalette): void {
    const ctx = this.ctx;
    // 큰 글자(절초·초식)는 붓글씨로 오래, 작은 숫자(피해)는 인쇄체로 잠깐 뜬다
    const lifeOf = (f: Floater) => (f.size >= 40 ? 1100 : f.size >= 20 ? 900 : 620);
    this.floaters = this.floaters.filter((f) => now - f.born < lifeOf(f));
    for (const f of this.floaters) {
      const p = (now - f.born) / lifeOf(f);
      const big = f.size >= 40;
      ctx.globalAlpha = 1 - p * p;
      ctx.font = big ? `${f.size}px ${BRUSH_FONT}` : `700 ${f.size}px ${PRINT_FONT}`;
      ctx.textAlign = 'center';
      // 작은 숫자는 크게 떠올라서, 1초에 두 번 때릴 때 앞의 숫자가 사라지기 전에 뜬 다음 숫자와 겹치지 않는다.
      // 26픽셀이면 0.5초 뒤에 21픽셀만 올라 글자 높이(15)와 테두리를 합친 것보다 모자라 포개져 보였다
      const rise = p * (big ? 18 : 40);
      if (f.heavy) {
        const label = `강타 ${f.text}`;
        const y = f.y - rise;
        const base = this.immortal ? '#102337' : '#361c18';
        const bg = this.ink('stroke-bar', base);
        const width = Math.min(132, ctx.measureText(label).width + 32);
        if (bg) ctx.drawImage(bg, f.x - width / 2, y - 21, width, 29);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = base;
        ctx.strokeText(label, f.x, y, width - 24);
        ctx.fillStyle = '#ffe397';
        ctx.fillText(label, f.x, y, width - 24);
        continue;
      }
      if (!big) {
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = `rgba(${pal.paperRgb}, 0.85)`;
        ctx.strokeText(f.text, f.x, f.y - rise);
      }
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - rise);
    }
    ctx.globalAlpha = 1;
  }
}
