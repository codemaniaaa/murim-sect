/**
 * 상태를 글자로 바꾸고 되돌린다. 브라우저 저장소에 넣는 일은 화면 쪽에서 한다.
 * 임시 저장이다. 형식이 바뀌면 이전 저장을 옮기지 않고 버린다.
 */
import { createState, type GameState } from './game';

/** 저장 형식의 버전. 상태의 모양이 호환되지 않게 바뀌면 올린다 */
export const SAVE_VERSION = 2;

export function serialize(s: GameState): string {
  return JSON.stringify({ version: SAVE_VERSION, state: s });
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
    if (!Number.isFinite(state.qi) || !Number.isFinite(state.time)) return null;
    return state;
  } catch {
    return null;
  }
}
