/**
 * 무대의 타격감·호흡·절초 컷인 계산.
 * 코어 상태의 수치에는 전혀 손대지 않고, 화면에 그려지는 배율·진행도·초식 이름만 돌려준다.
 */
import * as B from '../core/balance';
import * as G from '../core/game';

/** 절초가 꽂히는 순간과 비무 승리 일격의 짧은 멈춤 시간(밀리초) */
export const HITSTOP_ULT_MS = 55;
export const HITSTOP_WIN_MS = 48;
/** 절초·승리 순간 무대가 살짝 당겨졌다 풀리는 시간(밀리초) */
export const ZOOM_ULT_MS = 340;
export const ZOOM_WIN_MS = 280;
/** 절초 먹물 컷인 띠가 지나가는 시간(밀리초) */
export const CUTIN_MS = 760;

/**
 * 타격 순간 카메라가 빠르게 당겨졌다가 부드럽게 돌아오는 배율.
 * 항상 1 이상이라 무대 가장자리에 빈 틈이 드러나지 않는다.
 */
export function zoomPunchAt(ageMs: number, durationMs: number, peak: number): number {
  if (ageMs <= 0 || ageMs >= durationMs || peak <= 1) return 1;
  const p = ageMs / durationMs;
  const attack = 0.16;
  const curve = p < attack ? 1 - (1 - p / attack) ** 2 : (1 - (p - attack) / (1 - attack)) ** 2.4;
  return 1 + (peak - 1) * curve;
}

export interface CutinFrame {
  /** 먹물 띠가 왼쪽에서 오른쪽으로 쓸려 나간 몫(0~1) */
  reveal: number;
  /** 띠와 붓글씨의 짙기(0~1) */
  alpha: number;
  /** 글자의 가로 미끄러짐(픽셀) */
  drift: number;
}

/** 절초 컷인 띠의 진행 상태. 끝났거나 시작 전이면 null */
export function cutinFrame(ageMs: number, durationMs = CUTIN_MS): CutinFrame | null {
  if (ageMs < 0 || ageMs >= durationMs) return null;
  const p = ageMs / durationMs;
  const reveal = p < 0.22 ? 1 - (1 - p / 0.22) ** 3 : 1;
  const alpha = p < 0.14 ? p / 0.14 : p < 0.72 ? 1 : 1 - ((p - 0.72) / 0.28) ** 1.6;
  const drift = -16 * (1 - reveal) + 8 * p;
  return { reveal, alpha, drift };
}

/**
 * 절초 컷인에 새길 초식 이름. 검법(선계는 검결)에서 가장 높게 깨친 초식을 쓰고,
 * 아직 검법 초식이 없으면 다른 무공의 가장 높은 초식을, 그마저 없으면 '절초'를 돌려준다.
 */
export function ultFormTitle(s: Pick<G.GameState, 'skills' | 'ascended'>): string {
  const swordCount = G.milestoneCount(s.skills.swordArt);
  if (swordCount > 0) {
    return G.formName('swordArt', Math.min(B.FORM_MILESTONES.length - 1, swordCount - 1), s.ascended);
  }
  let bestSkill: B.SkillId | null = null;
  let bestCount = 0;
  for (const id of B.SKILL_ORDER) {
    const c = G.milestoneCount(s.skills[id]);
    if (c > bestCount) {
      bestCount = c;
      bestSkill = id;
    }
  }
  if (bestSkill && bestCount > 0) {
    return G.formName(bestSkill, Math.min(B.FORM_MILESTONES.length - 1, bestCount - 1), s.ascended);
  }
  return '절초';
}

/** 숨 쉬는 인물의 세로 배율. 발이 바닥에 붙은 채로 아주 미세하게 오르내린다 */
export function breatheScale(nowMs: number, periodMs: number, amplitude: number, phase = 0, calm = false): number {
  if (calm) return 1;
  return 1 + Math.sin(nowMs / periodMs + phase) * amplitude;
}

// ---------------------------------------------------------------- 무협편 타격: 강약과 붓 떨림 (2-3)

/** 타격의 무게. 평타, 강타, 막타 셋으로 가른다 */
export type HitWeight = 'light' | 'heavy' | 'finisher';

export interface HitContext {
  /** 이번 한 방의 피해량 */
  damage: number;
  /** 맞기 직전(또는 현재) 상대의 남은 체력 */
  foeHp: number;
  /** 상대의 최대 체력 */
  foeMaxHp: number;
  /** 초식이 터진 타격(절초나 강타 박자)인가 */
  formBurst?: boolean;
  /** 비무를 끝내는 막타인가 */
  finishing?: boolean;
}

/** 상대의 남은 체력을 이 비율 이상 깎으면 강타로 본다 */
const HEAVY_REMAINING_RATIO = 0.28;

/**
 * 타격을 평타·강타·막타 셋으로 가른다.
 * 막타가 최우선이고, 상대의 남은 체력을 크게 깎았거나 초식이 터졌으면 강타다.
 */
export function hitWeight(ctx: HitContext): HitWeight {
  if (ctx.finishing || (ctx.foeMaxHp > 0 && ctx.foeHp <= ctx.damage)) return 'finisher';
  if (ctx.formBurst) return 'heavy';
  if (ctx.foeHp > 0 && ctx.damage / ctx.foeHp >= HEAVY_REMAINING_RATIO) return 'heavy';
  return 'light';
}

/** 흔들림의 최대 세기(픽셀). 지금의 5픽셀을 넘기지 않는다 */
export const SHAKE_MAX_PX = 5;
/** 막타의 짧은 떨림(픽셀, 밀리초) */
export const SHAKE_FINISHER_PX = 1.5;
export const SHAKE_FINISHER_MS = 90;

/**
 * 감쇠하는 붓 떨림. 세로 축이 큰 타원으로 흔들다 잦아드는 자리를 돌려준다.
 * 난수를 쓰지 않아 같은 입력이면 언제나 같은 값이다.
 */
export function shakeAt(elapsedMs: number, power: number, durationMs = 300): { x: number; y: number } {
  if (elapsedMs < 0 || elapsedMs >= durationMs || power <= 0 || durationMs <= 0) return { x: 0, y: 0 };
  const amp = Math.min(SHAKE_MAX_PX, power);
  const p = elapsedMs / durationMs;
  const decay = (1 - p) * (1 - p);
  const theta = elapsedMs * 0.085;
  return {
    x: Math.cos(theta) * amp * 0.55 * decay,
    y: Math.sin(theta) * amp * decay,
  };
}
