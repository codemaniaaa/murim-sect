/**
 * 기록 책갈피. 이 창에서 일어난 일을 시각과 함께 적어 둔다.
 * 전에는 서랍 아래에 늘 펼쳐진 칸이었는데, 1분에 0~2줄이 쌓일 뿐이면서 오른쪽 단의 5분의 1을 먹었다.
 * 창을 다시 열어도 남도록 브라우저에 따로 둔다. 진행의 저장과는 따로라서 저장의 버전과 상관없다
 */
import { storageKey } from '../storage-key';

/** 기록 한 줄. at은 적은 때(밀리초, Date.now())다 */
export interface LogLine {
  text: string;
  at: number;
}

/** 남겨 두는 줄 수. 책갈피 하나를 채우고 조금 굴릴 만큼이다 */
export const LOG_LIMIT = 40;

const STORE_KEY = storageKey('log');

/** 맨 앞에 한 줄을 더한다. 바로 앞의 줄과 같으면 더하지 않는다(기연이 나타났다 사라졌다를 거듭 적지 않게) */
export function pushLine(lines: readonly LogLine[], text: string, at: number, limit = LOG_LIMIT): LogLine[] {
  if (lines[0]?.text === text) return [...lines];
  return [{ text, at }, ...lines].slice(0, limit);
}

/** 얼마 전인지. 1분이 안 되면 '방금'이고, 분, 시간, 날로 올라간다 */
export function agoText(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return '방금';
  const minutes = Math.floor(s / 60);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  return `${Math.floor(hours / 24)}일 전`;
}

/**
 * 책갈피 한 줄에 놓는 수. 넷까지는 한 줄에 다 놓는다.
 * 다섯부터는 두 줄로 나누되 위아래의 수가 하나 넘게 다르지 않게 한다(다섯은 셋과 둘, 여덟은 넷과 넷).
 * 처음 시작하면 책갈피가 하나뿐이라 두 줄로 두면 빈 줄만 남는다
 */
export function tabColumns(count: number): number {
  if (count <= 4) return Math.max(1, count);
  return Math.ceil(count / 2);
}

/** 남겨 둔 기록을 읽는다. 없거나 읽을 수 없으면 빈 기록이다 */
export function loadLog(storage: Pick<Storage, 'getItem'> | null): LogLine[] {
  try {
    const raw = storage?.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((line): line is LogLine => typeof line?.text === 'string' && typeof line?.at === 'number')
      .slice(0, LOG_LIMIT);
  } catch {
    return [];
  }
}

export function saveLog(storage: Pick<Storage, 'setItem'> | null, lines: readonly LogLine[]): void {
  try {
    storage?.setItem(STORE_KEY, JSON.stringify(lines));
  } catch {
    // 남기지 못하면 이 창에서만 쓴다
  }
}
