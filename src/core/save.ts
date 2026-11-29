/**
 * 상태를 글자로 바꾸고 되돌린다. 브라우저 저장소에 넣는 일은 화면 쪽에서 한다.
 * 임시 저장이다. 형식이 바뀌면 이전 저장을 옮기지 않고 버린다.
 */
import { createState, type GameState } from './game';

/** 저장 형식의 버전. 상태의 모양이 호환되지 않게 바뀌면 올린다 */
export const SAVE_VERSION = 2;

/** savedAt은 저장한 때의 시각(밀리초)이다. 다시 열었을 때 자리를 비운 시간을 셈하는 데 쓴다 */
export function serialize(s: GameState, savedAt = 0): string {
  return JSON.stringify({ version: SAVE_VERSION, savedAt, state: s });
}

/** 저장한 때의 시각. 적혀 있지 않으면 null */
export function savedAtOf(text: string | null): number | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { savedAt?: unknown };
    return typeof data.savedAt === 'number' && data.savedAt > 0 ? data.savedAt : null;
  } catch {
    return null;
  }
}

/** 저장된 글자를 상태로 되돌린다. 읽을 수 없거나 버전이 다르면 null */
export function deserialize(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { version?: number; state?: Partial<GameState> };
    if (data.version !== SAVE_VERSION || !data.state || typeof data.state !== 'object') return null;
    // 새로 생긴 값이 빠져 있어도 기본값으로 채워지게 새 상태 위에 덮어쓴다
    const fresh = createState();
    const saved = data.state;
    const state: GameState = { ...fresh, ...saved };
    state.skills = { ...fresh.skills, ...saved.skills };
    state.halls = { ...fresh.halls, ...saved.halls };
    state.disciples = fresh.disciples.map((v, i) => saved.disciples?.[i] ?? v);
    // 최고 경지를 따로 적기 전의 저장은 지금 경지를 최고 경지로 본다
    state.peak = Math.max(state.peak, state.stage);
    // 이번 생에 쌓은 내공을 적기 전의 저장은 가진 내공부터 센다
    if (saved.lifeQi === undefined) state.lifeQi = state.qi;
    if (!Number.isFinite(state.qi) || !Number.isFinite(state.time)) return null;
    return state;
  } catch {
    return null;
  }
}
