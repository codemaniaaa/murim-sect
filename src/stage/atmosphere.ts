/**
 * 무대의 자연 환경 연출. 배경마다 어울리는 빛과 입자를 시간과 번호만으로 계산한다.
 * 난수나 DOM을 쓰지 않아 테스트할 수 있고, 프레임마다 객체를 새로 쌓아 두지 않는다.
 */

export type AtmosphereKind = 'hill' | 'cloud' | 'night' | 'storm' | 'glory';

/** 배경 번호가 어느 환경에 속하는가. stage.ts의 배경 번호(0~8)와 짝을 이룬다 */
export function atmosphereKind(bgIndex: number): AtmosphereKind {
  if (bgIndex <= 2) return 'hill';
  if (bgIndex === 5) return 'storm';
  if (bgIndex === 6) return 'night';
  if (bgIndex === 7) return 'glory';
  return 'cloud';
}

/** 0 이상 1 미만의 결정적 몫. 입자마다 겹치지 않는 위상을 만드는 데 쓴다 */
function hash(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** 햇살 줄기 하나. 왼쪽 위에서 오른쪽 아래로 비스듬히 내려온다 */
export interface Sunbeam {
  xTop: number;
  widthTop: number;
  slant: number;
  alpha: number;
}

/** 산자락(hill)과 금빛 서광(glory)에서 비치는 대각선 빛줄기 */
export function sunbeams(kind: 'hill' | 'glory', timeSec: number, w: number, calm: boolean): Sunbeam[] {
  const base = kind === 'glory' ? 0.12 : 0.092;
  const specs = [
    { x: 0.14, width: 0.14, slant: 0.22, phase: 0.2, weight: 0.9 },
    { x: 0.38, width: 0.18, slant: 0.26, phase: 2.1, weight: 1.0 },
    { x: 0.64, width: 0.13, slant: 0.2, phase: 4.3, weight: 0.78 },
  ];
  return specs.map((s) => {
    const breathe = calm ? 0.8 : 0.72 + 0.28 * Math.sin(timeSec * 0.38 + s.phase);
    return {
      xTop: w * s.x,
      widthTop: w * s.width,
      slant: w * s.slant,
      alpha: base * s.weight * breathe,
    };
  });
}

/** 산자락에 흩날리는 꽃잎·낙엽 하나 */
export interface Petal {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  alpha: number;
  /** 0은 연분홍 매화잎, 1은 옅은 황금빛 대나무잎 */
  tint: 0 | 1;
}

export function petalAt(index: number, count: number, timeSec: number, w: number, h: number): Petal {
  const seed = index * 3.17 + 1.1;
  const cycle = 11 + hash(seed) * 7;
  const phase = ((timeSec / cycle) + hash(seed + 4.3)) % 1;
  const startX = ((index + 0.5) / count) * (w + 120) - 90;
  const driftX = phase * (110 + hash(seed + 8.1) * 70);
  const sway = Math.sin(timeSec * (1.2 + hash(seed + 2.7) * 0.8) + seed * 5) * (10 + hash(seed + 6.4) * 10);
  const x = ((startX + driftX + sway) % (w + 80) + (w + 80)) % (w + 80) - 40;
  const y = -12 + phase * (h * 0.94);
  const fade = Math.sin(Math.min(1, phase * 5) * Math.PI * 0.5) * Math.min(1, (1 - phase) * 4.5);
  return {
    x,
    y,
    rx: 2.4 + hash(seed + 1.9) * 1.4,
    ry: 1.1 + hash(seed + 3.4) * 0.6,
    angle: timeSec * (0.9 + hash(seed + 5.2) * 0.9) + seed,
    alpha: 0.42 * fade,
    tint: index % 3 === 0 ? 1 : 0,
  };
}

/** 먼 하늘을 가로지르는 수묵 학 한 마리 */
export interface Crane {
  x: number;
  y: number;
  scale: number;
  /** 날갯짓 위상(-1~1) */
  wing: number;
  alpha: number;
}

/**
 * 구름 문파와 맑은 선계 하늘을 천천히 미끄러지는 학.
 * 하늘이 붐비지 않게 긴 주기의 일부 구간에서만 나타나 왼쪽에서 오른쪽으로 건너간다.
 */
export function craneAt(index: number, timeSec: number, w: number, h: number): Crane | null {
  const cycle = index === 0 ? 32 : 43;
  const offset = index === 0 ? 6 : 24;
  const u = ((timeSec + offset) % cycle) / cycle;
  // 주기의 55% 동안만 하늘을 건너고 나머지는 구름 너머로 사라져 있다
  const span = 0.55;
  if (u > span) return null;
  const p = u / span;
  const x = -28 + p * (w + 56);
  const baseY = h * (index === 0 ? 0.19 : 0.27);
  const y = baseY + Math.sin(p * Math.PI * 2 + index * 1.7) * 7;
  const fade = Math.min(1, p * 7) * Math.min(1, (1 - p) * 7);
  return {
    x,
    y,
    scale: index === 0 ? 1 : 0.78,
    wing: Math.sin(timeSec * (2.6 + index * 0.35) + index * 2.1),
    alpha: (index === 0 ? 0.46 : 0.34) * fade,
  };
}

/** 무협편 원경을 가로지르는 바람의 갈필 수 */
export const WIND_STROKE_COUNT = 3;

/** 무협편 원경에 가로로 스치는 마른 붓 한 줄(2-4) */
export interface WindStroke {
  x: number;
  y: number;
  /** 붓 자국의 가로 길이(픽셀) */
  length: number;
  /** 기울기 각도(라디안). 호흡 가속 중에는 주인공 쪽으로 휘어 든다 */
  angle: number;
  /** 그어진 진행도(0~1) */
  progress: number;
  /** 짙기(0.08~0.14 사이 정점을 찍고 사라진다) */
  alpha: number;
}

/**
 * 무협편 원경의 바람 갈필. 시간과 번호만으로 자리와 때를 정한다.
 * 6~9초에 한 번, 0.08~0.14의 짙기로 지나간다. 호흡 가속 중에는 주인공 쪽으로 휘어 든다.
 */
export function windStrokeAt(
  index: number,
  timeSec: number,
  w: number,
  h: number,
  breath = false,
  heroX = w * 0.4,
  heroY = h * 0.72,
): WindStroke | null {
  const seed = index * 4.71 + 0.9;
  const cycle = 6 + hash(seed) * 3;
  const duration = 1.65 + hash(seed + 1.3) * 0.55;
  const offset = index * 2.35 + hash(seed + 2.1) * 1.4;
  const tShifted = timeSec + offset;
  const epoch = Math.floor(tShifted / cycle);
  const local = tShifted - epoch * cycle;
  if (local < 0 || local > duration) return null;

  const p = local / duration;
  const peak = 0.08 + hash(epoch * 5.7 + seed + 3.1) * 0.06;
  const alpha = peak * Math.sin(p * Math.PI);
  const length = w * (0.24 + hash(epoch * 3.1 + seed + 4.7) * 0.18);
  const startX = -length * 0.2 + hash(epoch * 2.9 + seed) * (w * 0.36);
  const x = startX + p * (w * 0.52);
  const baseY = h * (0.16 + hash(epoch * 4.3 + seed + 5.9) * 0.36);
  const baseAngle = -0.03 + (hash(epoch * 6.1 + seed) - 0.5) * 0.08;

  let y = baseY;
  let angle = baseAngle;
  if (breath) {
    const pull = Math.sin(p * Math.PI) * 0.3;
    y = baseY + (heroY - baseY) * pull;
    const dy = heroY - y;
    const bend = Math.atan2(dy * 0.55, Math.max(120, Math.abs(heroX - x) + 110)) * (x <= heroX ? 1 : -1);
    angle = baseAngle * 0.25 + bend * 0.75;
  }

  return { x, y, length, angle, progress: p, alpha };
}

/** 선협편 영기 입자의 수. 경지가 올라도 늘 열넷이다 */
export const SPIRIT_MOTE_COUNT = 14;
/** 열넷 가운데 금박 조각의 수 */
export const GOLD_LEAF_COUNT = 4;

/** 구름 너머로 천천히 떠오르는 영기 입자와 금박 조각(2-5) */
export interface SpiritMote {
  x: number;
  y: number;
  r: number;
  alpha: number;
  /** 열넷 가운데 넷은 금박 조각이다 */
  goldLeaf: boolean;
  /** 금박의 뒤집힘(가로 폭 배율, 0.16~1). 일반 영기 입자는 1 */
  flip: number;
  /** 뒤집힐 때 스치는 반짝임(0~0.7 미만). 일반 영기 입자는 0 */
  glint: number;
}

export function spiritMoteAt(index: number, count: number, timeSec: number, w: number, h: number): SpiritMote {
  const seed = index * 5.13 + 2.3;
  const cycle = 8 + hash(seed) * 6;
  const p = ((timeSec / cycle) + hash(seed + 1.7)) % 1;
  const baseX = ((index + 0.5) / count) * w;
  const x = baseX + Math.sin(timeSec * 0.7 + seed * 3) * 14;
  const y = h * (0.86 - p * 0.74);
  const fade = Math.sin(p * Math.PI);
  // 0, 4, 8, 12 — 열넷 가운데 정확히 넷이 금박 조각이다
  const goldLeaf = index % 4 === 0 && index < GOLD_LEAF_COUNT * 4;
  let flip = 1;
  let glint = 0;
  if (goldLeaf) {
    const flipPeriod = 2 + hash(seed + 7.3);
    const flipAngle = (timeSec / flipPeriod + hash(seed + 8.9)) * Math.PI;
    flip = 0.16 + 0.84 * Math.abs(Math.cos(flipAngle));
    const glintPeak = 0.48 + hash(seed + 9.4) * 0.18;
    glint = glintPeak * Math.pow(Math.abs(Math.sin(flipAngle)), 6) * fade;
  }
  return {
    x,
    y,
    r: 1.1 + hash(seed + 4.1) * 1.5,
    alpha: 0.48 * fade,
    goldLeaf,
    flip,
    glint,
  };
}

/** 별밤에 맴도는 반딧불 하나 */
export interface Firefly {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export function fireflyAt(index: number, count: number, timeSec: number, w: number, h: number): Firefly {
  const seed = index * 4.27 + 0.7;
  const baseX = ((index + 0.5) / count) * w;
  const baseY = h * (0.44 + hash(seed + 2.1) * 0.42);
  const x = baseX + Math.sin(timeSec * (0.35 + hash(seed) * 0.25) + seed * 4) * 26;
  const y = baseY + Math.cos(timeSec * (0.42 + hash(seed + 3.1) * 0.25) + seed * 2) * 14;
  const pulse = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(timeSec * (1.4 + hash(seed + 6.2) * 1.2) + seed * 7));
  return {
    x,
    y,
    r: 1.4 + hash(seed + 5.4) * 1.2,
    alpha: 0.72 * pulse,
  };
}

/** 별밤 하늘을 가르는 유성 하나 */
export interface Meteor {
  x: number;
  y: number;
  tailX: number;
  tailY: number;
  alpha: number;
}

/** 주기마다 한 번 오른쪽 위에서 왼쪽 아래로 짧게 떨어지는 유성 */
export function meteorAt(timeSec: number, w: number, h: number): Meteor | null {
  const cycle = 10.5;
  const duration = 0.68;
  const epoch = Math.floor(timeSec / cycle);
  const local = timeSec - epoch * cycle;
  if (local < 0 || local > duration) return null;
  const p = local / duration;
  const sx = w * (0.52 + hash(epoch * 3.7 + 1.2) * 0.4);
  const sy = h * (0.06 + hash(epoch * 5.1 + 2.4) * 0.14);
  const spanX = -w * 0.22;
  const spanY = h * 0.26;
  const ease = 1 - (1 - p) * (1 - p);
  const x = sx + spanX * ease;
  const y = sy + spanY * ease;
  const tail = 0.22 * (1 - p * 0.35);
  const alpha = Math.sin(p * Math.PI) * 0.85;
  return {
    x,
    y,
    tailX: x - spanX * tail,
    tailY: y - spanY * tail,
    alpha,
  };
}

/** 천겁 전야의 빗줄기 하나 */
export interface RainDrop {
  x: number;
  y: number;
  dx: number;
  dy: number;
  alpha: number;
}

export function rainAt(index: number, count: number, timeSec: number, w: number, h: number): RainDrop {
  const seed = index * 2.91 + 0.4;
  const cycle = 0.55 + hash(seed) * 0.28;
  const p = ((timeSec / cycle) + hash(seed + 3.8)) % 1;
  const slant = -42;
  const startX = ((index + hash(seed + 1.4)) / count) * (w + 60);
  const x = startX + p * slant;
  const y = -20 + p * (h + 40);
  const len = 14 + hash(seed + 6.7) * 10;
  return {
    x,
    y,
    dx: -len * 0.24,
    dy: len,
    alpha: 0.18 + hash(seed + 9.2) * 0.14,
  };
}

/** 먹구름 위를 스치는 먼 번갯불의 짙기. 움직임을 줄인 설정에서는 번쩍이지 않는다 */
export function stormFlashAlpha(timeSec: number, calm: boolean): number {
  if (calm) return 0;
  const cycle = 11.4;
  const local = ((timeSec % cycle) + cycle) % cycle;
  // 짧은 두 번의 잔광(0.0~0.16초, 0.22~0.42초)
  if (local < 0.16) return Math.sin((local / 0.16) * Math.PI) * 0.14;
  if (local >= 0.22 && local < 0.42) return Math.sin(((local - 0.22) / 0.2) * Math.PI) * 0.09;
  return 0;
}

/** 띠 하나가 흘러가는 자리(왼쪽 끝의 x). 오른쪽으로 다 나가면 왼쪽 밖에서 다시 들어온다. seed는 처음 자리(0~1)다 */
export function driftX(seed: number, width: number, speed: number, w: number, seconds: number): number {
  const lane = w + width;
  return ((seed * lane + seconds * speed) % lane) - width;
}

/**
 * 선계의 구름바다에 흐르는 구름 한 덩이. art는 받은 구름 그림의 번호(fx-cloud-0~2), y는 덩이 한가운데의 높이(무대 높이의 비율),
 * width는 픽셀, speed는 1초에 가는 픽셀, alpha는 짙기, seed는 처음 자리다. near는 가까운 층인가다
 */
export interface SeaCloud {
  art: 0 | 1 | 2;
  y: number;
  width: number;
  speed: number;
  alpha: number;
  seed: number;
  near: boolean;
}

/** 구름 그림의 가로를 세로로 나눈 값. tools/art/textures.ts가 낸 크기(1024×122, 1024×213, 1024×134)다 */
export const CLOUD_ASPECT = [1024 / 122, 1024 / 213, 1024 / 134] as const;

/** 구름 한 덩이의 키(픽셀). 그림의 비율을 지킨다 */
export function seaCloudHeight(c: SeaCloud): number {
  return c.width / CLOUD_ASPECT[c.art];
}

/**
 * 선계의 구름바다. 큰 덩이가 두 층으로 흐른다. 먼 층은 높고 느리고 옅다. 가까운 층은 낮게 깔려 빠르고 짙다.
 * 빠르기가 달라서 두 층이 서로 어긋나며 지나가 깊이가 생긴다. 먼 층부터 그리게 앞에 적는다.
 * 덩이의 아래는 배경의 바닥(무대 높이의 0.8)을 넘지 않는다. 넘으면 구름이 돌바닥 위에 얹힌 것으로 보인다
 */
export const CLOUD_SEA: readonly SeaCloud[] = [
  { art: 2, y: 0.36, width: 520, speed: 2.9, alpha: 0.5, seed: 0.83, near: false },
  { art: 0, y: 0.46, width: 600, speed: 2.3, alpha: 0.5, seed: 0.56, near: false },
  { art: 1, y: 0.55, width: 420, speed: 3.4, alpha: 0.55, seed: 0.09, near: false },
  { art: 2, y: 0.6, width: 560, speed: 7.4, alpha: 0.62, seed: 0.24, near: true },
  { art: 1, y: 0.62, width: 460, speed: 8.8, alpha: 0.72, seed: 0.43, near: true },
  { art: 0, y: 0.66, width: 720, speed: 10.6, alpha: 0.7, seed: 0.92, near: true },
];
