/**
 * 결정적 순간의 무대 연출 셈(3-0 ~ 3-6).
 * src/timing.ts의 시간표(MOMENT_TIMING, CALM_REVEAL_MS 등)를 그대로 읽어
 * 모은다 → 긋는다 → 찍는다 → 마른다의 진행도를 순수 함수로 돌려준다.
 */
import * as B from '../core/balance';
import type { GameEvent } from '../core/game';
import {
  CALM_REVEAL_MS,
  KALPA_MS,
  MOMENT_OF_EVENT,
  MOMENT_TIMING,
  type MomentKind,
} from '../timing';

/** 순간의 네 차례 가운데 무대가 그리는 세 구간(찍는 때는 stroke와 dry의 경계다) */
export type MomentPhase = 'gather' | 'stroke' | 'dry';

/** 천겁 번개 한 줄기가 보이는 시간(밀리초). stage.ts와 같은 값이다 */
export const KALPA_BOLT_MS = 240;

/** 환골탈태에서 위에서 아래로 씻어 내리는 붓 자국의 수와 사이의 틈(밀리초) */
export const REBIRTH_BAR_COUNT = 3;
export const REBIRTH_BAR_GAP_MS = 80;

/** 획이 끝난 뒤 무대에서 마르는 시간(밀리초). 무대만 아는 값이라 여기에 둔다 */
export const MOMENT_DRY_MS: Readonly<Record<MomentKind, number>> = {
  minor: 900,
  major: 900,
  rebirth: 1000,
  summit: 1100,
  ascend: 1100,
  kalpa: 900,
  gate: 1100,
};

export interface MomentFrame {
  readonly kind: MomentKind;
  readonly phase: MomentPhase;
  /** 기운이 모이는 진행도(0~1). calm에서는 0 */
  readonly gather: number;
  /** 무대가 어두워지는 몫(0~1). calm에서는 0 */
  readonly dim: number;
  /** 획이 그어진 몫(0~1). calm에서는 처음부터 1 */
  readonly stroke: number;
  /** 획의 짙기(0~1). calm에서는 CALM_REVEAL_MS에 걸쳐 올라갔다 마른다 */
  readonly strokeAlpha: number;
  /** 무대를 덮는 빛·종이의 짙기(0~1). 환골탈태·등선에서 쓴다 */
  readonly cover: number;
  /** 마르는 구간의 진행도(0~1) */
  readonly dry: number;
  /**
   * 마르면서 획이 번져 커지는 몫(0~1). 획의 크기에는 dry가 아니라 이 값을 곱한다.
   * 커지는 것은 움직임이라 calm에서는 늘 0이다. dry를 곱하면 calm에서도 일원상이 250에서 285로 자랐다
   */
  readonly spread: number;
  /** 천겁: 지금까지 떨어져 금니로 바뀐 점의 수(0~9) */
  readonly kalpaLit: number;
}

/** 기운이 터질 때 퍼져 나가는 고리의 수와 사이의 틈(밀리초) */
export const BURST_RING_COUNT = 3;
export const BURST_RING_GAP_MS = 140;

/**
 * 기운이 터지는 때부터 고리마다 퍼지기 시작하는 때(밀리초).
 * 퍼지는 고리는 움직임이라 calm에서는 하나도 없다. 그때는 그어진 획이 그 자리를 채운다
 */
export function burstRingDelays(calm: boolean): number[] {
  if (calm) return [];
  return Array.from({ length: BURST_RING_COUNT }, (_, i) => i * BURST_RING_GAP_MS);
}

/** 사건에서 순간의 갈래를 찾는다. 경지가 바뀌는 사건이 아니면 null */
export function momentKindOf(e: GameEvent): MomentKind | null {
  if (e.type === 'breakthrough') {
    return e.stage % B.SUBSTAGE_NAMES.length === 0 ? 'major' : 'minor';
  }
  if (e.type === 'rebirth' || e.type === 'summit' || e.type === 'ascend' || e.type === 'tribulation' || e.type === 'trueSummit') {
    return MOMENT_OF_EVENT[e.type];
  }
  return null;
}

/** 천겁의 j번째(0~8) 번개가 떨어지는 때(사건 시작부터 밀리초) */
export function kalpaBoltAt(index: number): number {
  if (B.KALPA_BOLTS <= 1) return 0;
  return (index * (KALPA_MS - KALPA_BOLT_MS)) / (B.KALPA_BOLTS - 1);
}

/** 천겁 시작 후 elapsedMs 시점에 이미 떨어져 금니로 바뀐 점의 수(0~9) */
export function kalpaLitCount(elapsedMs: number): number {
  if (elapsedMs < 0) return 0;
  let lit = 0;
  for (let j = 0; j < B.KALPA_BOLTS; j++) {
    if (elapsedMs >= kalpaBoltAt(j)) lit++;
  }
  return lit;
}

export interface WashBar {
  /** 위에서 아래로 내려온 몫(0~1) */
  readonly progress: number;
  /** 붓 자국의 짙기(0~1) */
  readonly alpha: number;
}

/**
 * 환골탈태(3-2)에서 80ms 틈으로 위에서 아래로 내려오는 가로 붓 자국 세 줄의 상태.
 * 셋째 줄이 내려끝나는 때가 strokeMs(600ms)와 딱 맞는다.
 */
export function rebirthWashBars(strokeElapsedMs: number, strokeMs = MOMENT_TIMING.rebirth.strokeMs): WashBar[] {
  const barDuration = Math.max(1, strokeMs - (REBIRTH_BAR_COUNT - 1) * REBIRTH_BAR_GAP_MS);
  const bars: WashBar[] = [];
  for (let i = 0; i < REBIRTH_BAR_COUNT; i++) {
    const raw = (strokeElapsedMs - i * REBIRTH_BAR_GAP_MS) / barDuration;
    if (raw <= 0) {
      bars.push({ progress: 0, alpha: 0 });
    } else if (raw >= 1) {
      bars.push({ progress: 1, alpha: 0 });
    } else {
      bars.push({ progress: raw, alpha: Math.sin(raw * Math.PI) * 0.86 });
    }
  }
  return bars;
}

/** 한 순간의 무대 연출이 다 끝나는 전체 길이(밀리초) */
export function momentDuration(kind: MomentKind, calm = false): number {
  const dryMs = MOMENT_DRY_MS[kind];
  return calm ? CALM_REVEAL_MS + dryMs : MOMENT_TIMING[kind].stampAt + dryMs;
}

/**
 * 순간의 갈래와 지난 시간(밀리초)을 받아 획의 진행과 덮임의 정도를 돌려준다.
 * 시작 전이거나 다 말랐으면 null.
 * calm이 켜지면 모음·흔들림·움직이는 획 없이 그어진 결과만 CALM_REVEAL_MS에 걸쳐 나타난다.
 */
export function momentFrame(kind: MomentKind, elapsedMs: number, calm = false): MomentFrame | null {
  if (elapsedMs < 0) return null;
  const timing = MOMENT_TIMING[kind];
  const dryMs = MOMENT_DRY_MS[kind];

  if (calm) {
    const total = CALM_REVEAL_MS + dryMs;
    if (elapsedMs >= total) return null;
    const reveal = Math.min(1, elapsedMs / CALM_REVEAL_MS);
    const dry = elapsedMs <= CALM_REVEAL_MS ? 0 : (elapsedMs - CALM_REVEAL_MS) / dryMs;
    const fade = reveal * (1 - dry * dry);
    const hasCover = kind === 'rebirth' || kind === 'ascend';
    return {
      kind,
      phase: elapsedMs < CALM_REVEAL_MS ? 'stroke' : 'dry',
      gather: 0,
      dim: 0,
      stroke: 1,
      strokeAlpha: fade,
      cover: hasCover ? fade * 0.68 : 0,
      dry,
      spread: 0,
      kalpaLit: kind === 'kalpa' ? B.KALPA_BOLTS : 0,
    };
  }

  const total = timing.stampAt + dryMs;
  if (elapsedMs >= total) return null;

  if (elapsedMs < timing.gatherMs) {
    const gather = timing.gatherMs > 0 ? elapsedMs / timing.gatherMs : 1;
    const dim =
      kind === 'kalpa'
        ? Math.min(1, elapsedMs / 220) * Math.min(1, (timing.gatherMs - elapsedMs) / 260)
        : gather;
    return {
      kind,
      phase: 'gather',
      gather,
      dim,
      stroke: 0,
      strokeAlpha: 0,
      cover: 0,
      dry: 0,
      spread: 0,
      kalpaLit: kind === 'kalpa' ? kalpaLitCount(elapsedMs) : 0,
    };
  }

  if (timing.strokeMs > 0 && elapsedMs < timing.stampAt) {
    const strokeElapsed = elapsedMs - timing.gatherMs;
    const stroke = Math.min(1, strokeElapsed / timing.strokeMs);
    const dim = Math.max(0, 1 - strokeElapsed / 400);
    const cover =
      kind === 'rebirth'
        ? stroke
        : kind === 'ascend'
          ? Math.min(1, 0.25 + stroke * 0.75)
          : 0;
    return {
      kind,
      phase: 'stroke',
      gather: 1,
      dim,
      stroke,
      strokeAlpha: 1,
      cover,
      dry: 0,
      spread: 0,
      kalpaLit: 0,
    };
  }

  const dryElapsed = elapsedMs - timing.stampAt;
  const dry = Math.min(1, dryElapsed / dryMs);
  const afterGather = elapsedMs - timing.gatherMs;
  const dim = kind === 'kalpa' ? 0 : Math.max(0, 1 - afterGather / 400);
  const cover = kind === 'rebirth' || kind === 'ascend' ? 1 - dry : 0;
  return {
    kind,
    phase: 'dry',
    gather: 1,
    dim,
    stroke: 1,
    strokeAlpha: 1 - dry * dry,
    cover,
    dry,
    spread: dry,
    kalpaLit: kind === 'kalpa' ? B.KALPA_BOLTS : 0,
  };
}

/** 치솟는 획 그림(stroke-rise)의 가로를 세로로 나눈 값. tools/art/textures.ts가 낸 크기(189×960)다 */
export const RISE_ASPECT = 189 / 960;
/** 붓이 시작한 자리(획의 아래 끝 한가운데)가 그림 너비의 어디에 있는가 */
export const RISE_FOOT = 0.44;
/** 획이 끝나는 자리(위 끝)가 그림 너비의 어디에 있는가. 받은 획이 위로 가며 오른쪽으로 기운다 */
export const RISE_TIP = 0.85;

export interface RiseBox {
  x: number;
  y: number;
  width: number;
  height: number;
  /** 획의 위 끝이 닿는 x. 금박이 여기서 흩날린다 */
  tipX: number;
}

/**
 * 등선의 치솟는 획(3-4)이 놓이는 자리. 붓이 시작한 자리를 주인공의 발밑(heroX, ground)에 맞추고 위로 length만큼 세운다.
 * 받은 획이 기울어 있어 그림의 한가운데를 주인공에 맞추면 붓이 주인공의 왼쪽에서 시작한 것으로 보인다
 */
export function riseBox(heroX: number, ground: number, length: number, aspect = RISE_ASPECT): RiseBox {
  const width = length * aspect;
  const x = heroX - width * RISE_FOOT;
  return { x, y: ground - length, width, height: length, tipX: x + width * RISE_TIP };
}
