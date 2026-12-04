/**
 * 게임 화면의 키보드 단축키 해석.
 * 한글 입력 상태에서도 동작하도록 물리 키 코드(code)를 기준으로 해석하고,
 * 입력창에 초점이 있거나 설정·복귀 창이 열려 있을 때는 차단한다.
 */
import type { SkillId } from '../core/balance';

export type ShortcutAction =
  | { type: 'skill'; id: SkillId }
  | { type: 'breath' }
  | { type: 'challenge' }
  | { type: 'ult' }
  | { type: 'break' }
  | { type: 'tab'; dir: -1 | 1 }
  | { type: 'annals' };

export interface ShortcutKey {
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  repeat?: boolean;
}

export interface ShortcutContext {
  /** 설정창·복귀 족자·타이틀 등 다른 모달이 열려 있는가 */
  blocked: boolean;
  /** 강호 기록 모달이 열려 있는가 (R 키로 닫기 허용) */
  annalsOpen: boolean;
  /** textarea·input 등 글자 입력 요소에 초점이 있는가 */
  inputFocused: boolean;
  /** 버튼·체크박스 등 스페이스바로 조작하는 요소에 초점이 있는가 */
  controlFocused: boolean;
}

const SKILL_KEYS: Record<string, SkillId> = {
  Digit1: 'mentalArt',
  Digit2: 'swordArt',
  Digit3: 'footwork',
  Digit4: 'bodyGuard',
};

/** 단축키 일람. 설정창의 도움말 탭에 그대로 적는다 */
export const SHORTCUT_LIST: readonly [string, string][] = [
  ['1 ~ 4', '심법 · 검법 · 신법 · 호체공 강화'],
  ['Space', '호흡 가속'],
  ['D', '비무 도전'],
  ['F', '절초 발동'],
  ['B', '경지 돌파'],
  ['Q / E', '서랍 책갈피 좌우 이동'],
  ['R', '강호 기록 열기 · 닫기'],
  ['Esc', '열린 창 · 초식 목록 닫기'],
];

/** 눌린 키가 실행할 단축키 행동으로 이어지면 돌려주고, 아니면 null */
export function resolveShortcut(key: ShortcutKey, ctx: ShortcutContext): ShortcutAction | null {
  if (key.ctrlKey || key.metaKey || key.altKey || ctx.inputFocused) return null;
  if (ctx.blocked) return null;
  if (ctx.annalsOpen) return key.code === 'KeyR' && !key.repeat ? { type: 'annals' } : null;

  const skill = SKILL_KEYS[key.code];
  if (skill) return { type: 'skill', id: skill };
  if (key.repeat) return null;
  if (key.code === 'Space') return ctx.controlFocused ? null : { type: 'breath' };
  if (key.code === 'KeyD') return { type: 'challenge' };
  if (key.code === 'KeyF') return { type: 'ult' };
  if (key.code === 'KeyB') return { type: 'break' };
  if (key.code === 'KeyQ') return { type: 'tab', dir: -1 };
  if (key.code === 'KeyE') return { type: 'tab', dir: 1 };
  if (key.code === 'KeyR') return { type: 'annals' };
  return null;
}

/** 열린 탭 목록에서 좌우로 다음 탭을 고른다 */
export function stepTab<T extends string>(tabs: readonly T[], current: T, dir: -1 | 1): T {
  if (tabs.length === 0) return current;
  const idx = tabs.indexOf(current);
  if (idx < 0) return tabs[0];
  return tabs[(idx + dir + tabs.length) % tabs.length];
}
