/**
 * 비무 대결 띠. 무대 위쪽에 초상, 체력 막대, 가운데의 청동 원판 시계, 체력 막대, 초상을 한 줄로 놓는다.
 * 그림은 스물넷째 묶음(duel-hud-sheet)이다. 여기에는 자리의 셈과 상대 얼굴의 자리만 둔다
 */

import challengers from './challengers.json';

/** 초상 테의 지름. 테 안쪽(초상이 들어가는 원)은 지름의 150/208이다 */
export const RING_D = 56;
/** 받은 테 그림에서 안쪽 원의 지름이 차지하는 몫 */
export const RING_INNER = 150 / 208;
/** 청동 원판의 지름 */
export const DIAL_D = 58;
/** 원판과 막대 사이 */
const DIAL_GAP = 4;
/** 무대 가장자리에서 띄우는 거리 */
const EDGE = 8;
/** 띠가 가장 넓을 때. 넓은 창에서 막대가 끝없이 길어지지 않게 한다 */
const BAND_MAX = 560;
/** 막대가 이보다 짧아지면 체력의 차이가 읽히지 않는다. 양 끝의 구름무늬가 40쯤을 먹는다 */
const BAR_MIN = 96;
const BAND_MIN = 2 * (RING_D + BAR_MIN + DIAL_GAP) + DIAL_D;

export interface BandLayout {
  /** 이 배율로 캔버스를 줄인 뒤 아래 좌표에 띠를 그린다 */
  scale: number;
  /** 원판의 가운데 */
  cx: number;
  /** 막대 하나의 길이 */
  bar: number;
  /** 주인공 막대의 왼쪽 끝과 오른쪽 끝 */
  heroBar: [number, number];
  /** 상대 막대의 왼쪽 끝과 오른쪽 끝 */
  foeBar: [number, number];
  /** 주인공과 상대 초상의 가운데 */
  heroRing: number;
  foeRing: number;
}

/**
 * 띠의 자리. 두 사람의 가운데에 원판을 두되, 무대 왼쪽 위의 경지 낙관(left까지)과 겹치지 않게 오른쪽으로 민다.
 * 막대와 초상이 다 들어가지 않으면 띠 전체를 남은 너비에 맞춘다.
 */
export function bandLayout(width: number, heroX: number, foeX: number, left: number): BandLayout {
  const from = Math.max(left, EDGE);
  const to = width - EDGE;
  const available = Math.max(1, to - from);
  const scale = Math.min(1, available / BAND_MIN);
  const room = Math.min(available / scale, BAND_MAX);
  const bar = Math.max(BAR_MIN, (room - 2 * RING_D - DIAL_D - 2 * DIAL_GAP) / 2);
  const span = 2 * RING_D + DIAL_D + 2 * DIAL_GAP + 2 * bar;
  const half = span / 2;
  const mid = (heroX + foeX) / (2 * scale);
  const cx = Math.min(to / scale - half, Math.max(from / scale + half, mid));
  const inner = DIAL_D / 2 + DIAL_GAP;
  return {
    scale,
    cx,
    bar,
    heroBar: [cx - inner - bar, cx - inner],
    foeBar: [cx + inner, cx + inner + bar],
    heroRing: cx - inner - bar - RING_D / 2,
    foeRing: cx + inner + bar + RING_D / 2,
  };
}

/**
 * 상대 그림마다 얼굴의 자리. [가운데 x, 가운데 y, 한 변]을 그림의 너비와 높이에 대한 몫으로 적는다(한 변은 높이에 대한 몫).
 * 사람은 그림의 위쪽에서 몸이 가장 몰린 자리를 찾아 셈했고, 낫·꼬리·뿔이 머리보다 위로 솟은 선계의 상대와 몇은 눈으로 맞췄다.
 * 상대 그림을 새로 받으면 여기도 맞춘다. 없는 그림은 위쪽 가운데를 쓴다
 */
type Face = [number, number, number];
export const FOE_FACES: Record<string, Face> = {
  ...Object.fromEntries(challengers.map(({ file, face: [x, y, size] }) => [file, [x, y, size] as Face])),
  'foe-2-fast.webp': [0.635, 0.109, 0.258],
  'foe-2-heavy.webp': [0.438, 0.179, 0.259],
  'foe-2-tough.webp': [0.469, 0.109, 0.258],
  'foe-3-fast.webp': [0.354, 0.109, 0.257],
  'foe-3-heavy.webp': [0.375, 0.115, 0.259],
  'foe-3-tough.webp': [0.5, 0.109, 0.258],
  'foe-fast.webp': [0.6, 0.22, 0.17],
  'foe-final-0.webp': [0.427, 0.109, 0.259],
  'foe-final-1.webp': [0.6, 0.2, 0.17],
  'foe-final-2.webp': [0.479, 0.109, 0.258],
  'foe-final-3.webp': [0.406, 0.114, 0.259],
  'foe-final-4.webp': [0.49, 0.113, 0.258],
  'foe-heavy.webp': [0.5, 0.17, 0.17],
  'foe-immortal-2-fast.webp': [0.75, 0.3, 0.17],
  'foe-immortal-2-heavy.webp': [0.52, 0.19, 0.15],
  'foe-immortal-2-tough.webp': [0.61, 0.11, 0.18],
  'foe-immortal-3-fast.webp': [0.78, 0.3, 0.17],
  'foe-immortal-3-heavy.webp': [0.52, 0.19, 0.15],
  'foe-immortal-3-tough.webp': [0.5, 0.14, 0.18],
  'foe-immortal-fast.webp': [0.68, 0.2, 0.2],
  'foe-immortal-heavy.webp': [0.52, 0.19, 0.15],
  'foe-immortal-tough.webp': [0.62, 0.1, 0.18],
  'foe-tough.webp': [0.448, 0.124, 0.258],
};

/** 상대 그림에서 얼굴을 잘라 올 정사각형. 그림의 픽셀로 돌려준다 */
export function faceBox(file: string, width: number, height: number): { x: number; y: number; side: number } {
  const [cx, cy, size] = FOE_FACES[file] ?? [0.5, 0.15, 0.22];
  const side = size * height;
  return { x: cx * width - side / 2, y: cy * height - side / 2, side };
}

/**
 * 막대가 줄어든 뒤 잠깐 남는 옅은 자국. 맞은 만큼이 한 박자 늦게 따라 줄어서 얼마나 맞았는지 보인다.
 * 늘어날 때는 곧바로 따라간다
 */
export function trailAfter(trail: number, now: number, seconds: number): number {
  if (now >= trail) return now;
  return Math.max(now, trail - seconds * TRAIL_SPEED);
}

/** 자국이 줄어드는 빠르기(초당 막대의 몫) */
const TRAIL_SPEED = 0.6;
