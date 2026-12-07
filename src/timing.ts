/** 화면과 무대가 함께 맞추는 연출의 시간 */

import type { GameEvent } from './core/game';

/** 돌파할 때 기운이 모이는 시간(밀리초). 이 시간이 지나면 터지고, 그때 경지의 이름이 찍힌다 */
export const BREAK_GATHER_MS = 650;

/** 천겁의 번개 아홉 줄기가 다 떨어지는 시간(밀리초). 마지막 줄기에 맞춰 기운이 터지고 이름이 찍힌다 */
export const KALPA_MS = 1700;

// ---------------------------------------------------------------- 경지가 바뀌는 순간

/**
 * 경지가 바뀌는 순간의 갈래. 무대는 획을 긋고 화면은 낙관을 찍는데, 둘이 이 이름으로 같은 시간표를 읽어야 때가 맞는다.
 * minor는 숙련과 대성에 오르는 작은 돌파, major는 새 경지의 초입에 오르는 큰 돌파다.
 * 나머지 다섯은 큰 순간이다. 환골탈태, 천하제일, 등선, 천겁, 선계의 문.
 * 큰 순간의 그림(src/ui/moment.ts의 MomentId)과 겹치는 넷은 이름을 같게 두었다. 그 이름으로 시간표를 바로 찾는다
 */
export const MOMENT_KINDS = ['minor', 'major', 'rebirth', 'summit', 'ascend', 'kalpa', 'gate'] as const;
export type MomentKind = (typeof MOMENT_KINDS)[number];

/** 코어가 내는 사건 가운데 경지를 바꾸는 것 */
export type MomentEventType = Extract<GameEvent['type'], 'breakthrough' | 'rebirth' | 'summit' | 'ascend' | 'tribulation' | 'trueSummit'>;

/**
 * 사건의 이름에서 순간의 갈래로. 무대와 화면이 따로 옮겨 적으면 한쪽만 어긋날 수 있어 한곳에 둔다.
 * 돌파(breakthrough)는 여기에 없다. 이름만으로는 가를 수 없어서 오른 소단계를 본다.
 * 초입에 올랐으면(e.stage % B.SUBSTAGE_NAMES.length === 0) major, 아니면 minor다
 */
export const MOMENT_OF_EVENT: Readonly<Record<Exclude<MomentEventType, 'breakthrough'>, MomentKind>> = {
  rebirth: 'rebirth',
  summit: 'summit',
  ascend: 'ascend',
  tribulation: 'kalpa',
  trueSummit: 'gate',
};

/**
 * 한 순간의 시간표. 모은다, 긋는다, 찍는다의 차례이고 때는 모두 사건이 난 때부터 센 밀리초다.
 * 획이 마르는 시간은 무대만 아는 것이라 여기에 두지 않는다
 */
export interface MomentTiming {
  /** 모은다. 기운이 주인공에게 모이는 시간이다. 천겁은 번개가 다 떨어지는 시간이 그 자리를 채운다 */
  readonly gatherMs: number;
  /** 긋는다. 기운이 터진 뒤 붓이 한 획을 긋는 시간이다. 획이 없는 순간은 0이다 */
  readonly strokeMs: number;
  /** 찍는다. 획이 끝나는 때이고, 이때 낙관이 찍힌다 */
  readonly stampAt: number;
  /** 큰 순간의 그림이 뜨는 때. 선계의 문은 끝맺음 장면이 뜨는 때다. 그림이 없는 돌파는 null이다 */
  readonly pictureAt: number | null;
}

/** 찍는 때는 모으고 그은 시간의 합이다. 표에 따로 적으면 한쪽만 고쳤을 때 획이 끝나기 전에 낙관이 찍힌다 */
function momentTiming(gatherMs: number, strokeMs: number, pictureAt: number | null): MomentTiming {
  return { gatherMs, strokeMs, stampAt: gatherMs + strokeMs, pictureAt };
}

/**
 * 순간마다의 시간표. 값을 정한 까닭은 docs/visual-upgrade-plan.md의 3-0에 있다.
 * 그림이 뜨는 때는 이 연출을 넣기 전의 값 그대로다. 낙관이 다 찍힌 뒤(stampAt + STAMP_MS)여야 그림이 낙관을 덮지 않는다
 */
export const MOMENT_TIMING: Readonly<Record<MomentKind, MomentTiming>> = {
  // 획이 없다. 터지는 때에 경지의 낙관만 찍힌다
  minor: momentTiming(BREAK_GATHER_MS, 0, null),
  // 일원상이 한 바퀴 그어진다
  major: momentTiming(BREAK_GATHER_MS, 280, null),
  // 가로 붓 자국 세 줄이 위에서 아래로 씻어 내린다
  rebirth: momentTiming(BREAK_GATHER_MS, 600, 2600),
  // 가로 한 획이 무대를 가로지른다
  summit: momentTiming(BREAK_GATHER_MS, 320, 2800),
  // 세로 한 획이 발밑에서 위 끝까지 치솟는다. 화면 틀의 색도 이 획이 끝나는 때에 바뀐다
  ascend: momentTiming(BREAK_GATHER_MS, 420, 2400),
  // 획 대신 번개 아홉 줄기가 떨어진다. 마지막 줄기에 낙관이 찍힌다
  kalpa: momentTiming(KALPA_MS, 0, 3200),
  // 문의 가운데에서 빛의 틈이 위아래로 벌어진다
  gate: momentTiming(BREAK_GATHER_MS, 800, 3200),
};

/**
 * 낙관을 찍을 때까지 남은 시간(밀리초). 사건이 난 때(startedAt)부터 센다. 이미 지났으면 0이다.
 * 무대는 사건을 받은 그 자리에서 획을 긋기 시작하지만 화면은 사건을 다음 갱신에서야 푼다.
 * 그때부터 stampAt을 새로 세면 그사이에 흐른 만큼 낙관이 획의 끝보다 늦는다(손으로 등선했을 때 100ms쯤 늦었다)
 */
export function untilStamp(kind: MomentKind, startedAt: number, now: number): number {
  // 받은 때가 지금보다 뒤로 적혀 있으면 흐른 시간이 없는 것으로 본다. 그대로 빼면 stampAt보다 오래 기다린다
  const passed = Math.max(0, now - startedAt);
  return Math.max(0, MOMENT_TIMING[kind].stampAt - passed);
}

// ---------------------------------------------------------------- 낙관을 찍는 동작

/** 낙관이 종이에 내려앉는 시간(밀리초). 크게 떠 있다가 눌려 조금 작아진다 */
export const STAMP_PRESS_MS = 110;

/** 눌린 낙관이 제 크기로 돌아오는 시간(밀리초) */
export const STAMP_SETTLE_MS = 90;

/** 찍힌 둘레로 인주가 번지는 시간(밀리초). 종이에 닿은 때, 곧 내려앉은 때부터 번진다 */
export const STAMP_BLEED_MS = 280;

/** 낙관을 찍는 동작이 다 끝나는 시간(밀리초). 한 번 도는 연출의 이름을 이 시간 뒤에 뗀다 */
export const STAMP_MS = STAMP_PRESS_MS + Math.max(STAMP_SETTLE_MS, STAMP_BLEED_MS);

/** 연출을 줄였을 때 획과 낙관이 나타나는 시간(밀리초). 긋거나 찍는 움직임 없이, 그어지고 찍힌 채로 떠오른다 */
export const CALM_REVEAL_MS = 180;

// ---------------------------------------------------------------- 연출 줄이기

const CALM_KEY = 'murim-sect-calm';

function readCalm(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(CALM_KEY) === '1';
  } catch {
    return false;
  }
}

/** 설정에서 연출을 줄이기로 골랐는가 */
let calmChosen = readCalm();

/** 기기의 설정을 묻는 창구. 그릴 때마다 묻기 때문에 한 번만 만들어 둔다 */
const deviceMotion = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;

/** 기기가 움직임을 줄이도록 설정돼 있는가 */
export function deviceCalm(): boolean {
  return !!deviceMotion?.matches;
}

/** 설정에서 연출을 줄이기로 골랐는가. 기기의 설정과는 따로 적는다 */
export function calmChoice(): boolean {
  return calmChosen;
}

/** 연출을 줄일지 고른다. 스타일도 같이 따라오게 뿌리에 표시를 단다 */
export function setCalmChoice(on: boolean): void {
  calmChosen = on;
  try {
    window.localStorage.setItem(CALM_KEY, on ? '1' : '0');
  } catch {
    // 저장소를 쓸 수 없으면 이번에만 적용된다
  }
  applyCalm();
}

/** 뿌리에 표시를 단다. 스타일의 움직임이 이 표시를 보고 멈춘다 */
export function applyCalm(): void {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('calm', calmChosen);
}

/** 연출을 줄여야 하는가. 기기가 그렇게 설정돼 있거나 설정에서 골랐으면 흔들림과 번쩍임을 뺀다 */
export function prefersCalm(): boolean {
  return calmChosen || deviceCalm();
}
