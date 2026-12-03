/**
 * 상태를 글자로 바꾸고 되돌린다. 브라우저 저장소에 넣는 일은 화면 쪽(src/storage.ts)에서 한다.
 * 정식 저장이다. 형식이 바뀌어도 이전 저장을 버리지 않고 차례로 옮긴다.
 */
import * as B from './balance';
import { achievementById, createState, fillAnnals, milestoneCount, syncAchievements, type GameState } from './game';

/** 저장 형식의 버전. 상태의 모양이 호환되지 않게 바뀌면 올리고, 옮기는 함수를 MIGRATIONS에 더한다 */
export const SAVE_VERSION = 3;
/** 읽을 수 있는 가장 오래된 버전. 이보다 앞선 것은 프로토타입 때의 임시 저장이라 옮기지 않는다 */
export const SAVE_VERSION_MIN = 2;
/** 저장이 이 게임의 것인지 알아보는 표시 */
export const SAVE_APP = 'murim-sect';
/** 내보낸 글자의 머리말. 붙여 넣은 것이 저장인지 알아보는 데 쓴다 */
export const EXPORT_PREFIX = 'MURIM-';

type RawState = Record<string, unknown>;

/**
 * 버전을 하나씩 올리는 함수. 열쇠가 옮기기 전의 버전이다.
 * 새 값이 생기기만 한 변화는 여기에 적지 않는다. 읽을 때 새 상태 위에 덮어써서 기본값으로 채워진다.
 * 이름이 바뀌었거나 뜻이 달라진 값만 여기서 옮긴다.
 */
const MIGRATIONS: Record<number, (state: RawState) => RawState> = {
  // 2 → 3: 상태의 모양은 같다. 이때부터 저장에 게임의 표시를 붙이고, 형식이 바뀌어도 옮긴다
  2: (state) => state,
};

/** savedAt은 저장한 때의 시각(밀리초)이다. 다시 열었을 때 자리를 비운 시간을 셈하는 데 쓴다 */
export function serialize(s: GameState, savedAt = 0): string {
  return JSON.stringify({ app: SAVE_APP, version: SAVE_VERSION, savedAt, state: s });
}

/** 저장한 때의 시각. 적혀 있지 않으면 null */
export function savedAtOf(text: string | null): number | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { savedAt?: unknown };
    return finite(data.savedAt) && data.savedAt > 0 ? data.savedAt : null;
  } catch {
    return null;
  }
}

/** 더 높은 판에서 남긴 진행은 이전 판이 덮어쓰지 않는다. */
export function newerSave(text: string | null): boolean {
  if (!text) return false;
  try {
    const data = JSON.parse(text);
    return data?.app === SAVE_APP && Number.isInteger(data.version) && data.version > SAVE_VERSION;
  } catch {
    return false;
  }
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 깨진 값을 처음 값으로 되돌린다. 처음 값이 숫자인 자리에 숫자가 아닌 것(null, 글자)이나 무한이 있으면,
 * 참거짓인 자리에 참거짓이 아닌 것이 있으면 처음 값을 쓴다. 무공, 전각, 초식, 제자 수도 같다.
 * JSON은 NaN과 무한을 null로 적고, 손으로 고친 글자에는 글자가 섞일 수 있다.
 * 전에는 내공과 시간만 보아서 깨진 값이 그대로 들어와 규칙 곳곳에 번지고, 10초 뒤에 멀쩡한 저장을 덮었다
 */
function repair(state: GameState, fresh: GameState): void {
  const target = state as unknown as Record<string, unknown>;
  for (const [key, value] of Object.entries(fresh)) {
    if (typeof value === 'number' && !finite(target[key])) target[key] = value;
    else if (typeof value === 'boolean' && typeof target[key] !== 'boolean') target[key] = value;
  }
  for (const group of ['skills', 'halls', 'forms'] as const) {
    const now = state[group] as Record<string, unknown>;
    const base = fresh[group] as Record<string, number>;
    for (const key of Object.keys(base)) if (!finite(now[key])) now[key] = base[key];
  }
  if (!Number.isInteger(state.weapon) || !B.WEAPONS[state.weapon]) state.weapon = fresh.weapon;
  state.disciples = state.disciples.map((v) => (finite(v) ? v : 0));
  // 겨루던 판이 깨졌으면 겨루지 않던 것으로 본다
  const d = state.duel as Record<string, unknown> | null;
  if (d !== null && (typeof d !== 'object' || !['foe', 'heroHp', 'foeHp', 'elapsed'].every((key) => finite(d[key])))) state.duel = null;
}

/** 저장된 글자를 상태로 되돌린다. 읽을 수 없거나 옮길 수 없는 버전이면 null */
export function deserialize(text: string | null): GameState | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { app?: unknown; version?: unknown; state?: unknown };
    const version = data.version;
    if (typeof version !== 'number' || !Number.isInteger(version)) return null;
    if (version < SAVE_VERSION_MIN || version > SAVE_VERSION) return null;
    if (data.app !== undefined && data.app !== SAVE_APP) return null;
    if (!data.state || typeof data.state !== 'object' || Array.isArray(data.state)) return null;
    let raw = data.state as RawState;
    for (let v = version; v < SAVE_VERSION; v++) raw = MIGRATIONS[v](raw);

    if (!finite(raw.qi) || !finite(raw.time)) return null;
    // 새로 생긴 값이 빠져 있어도 기본값으로 채워지게 새 상태 위에 덮어쓴다
    const fresh = createState();
    const saved = raw as Partial<GameState>;
    const state: GameState = { ...fresh, ...saved };
    state.skills = { ...fresh.skills, ...saved.skills };
    state.halls = { ...fresh.halls, ...saved.halls };
    state.disciples = fresh.disciples.map((v, i) => saved.disciples?.[i] ?? v);
    state.forms = { ...fresh.forms, ...saved.forms };
    repair(state, fresh);
    // 최고 경지를 따로 적기 전의 저장은 지금 경지를 최고 경지로 본다
    state.peak = Math.max(state.peak, state.stage);
    // 깨친 초식을 적기 전의 저장은 지금 레벨로 셈한다. 환골탈태한 적이 있으면 올라 본 경지의 기준 레벨로 본다
    if (saved.forms === undefined) {
      const reached = state.rebirths > 0 ? B.REFERENCE_LEVELS[Math.min(state.peak, B.REFERENCE_LEVELS.length - 1)].swordArt : 0;
      for (const id of B.SKILL_ORDER) state.forms[id] = milestoneCount(Math.max(state.skills[id], reached));
    }
    // 이번 생에 쌓은 내공을 적기 전의 저장은 가진 내공부터 센다
    if (saved.lifeQi === undefined) state.lifeQi = state.qi;
    // 영수가 생기기 전의 저장이 이미 원영에 올라 있으면 영수가 1레벨로 곁에 온다
    if (state.ascended && state.peak >= B.STAGE_BEAST && state.beast <= 0) state.beast = 1;
    // 강호 기록이 생기기 전의 저장은 이미 이룬 일을 채운다. 때를 모르는 것은 그렇게 적힌다
    state.annals = {};
    for (const [key, at] of Object.entries(saved.annals ?? {})) if (finite(at)) state.annals[key] = at;
    fillAnnals(state);
    // 환골탈태·천겁 회차 기록이 없는 이전 저장은 빈 배열로 시작하고, 깨진 항목은 거른다
    state.runs = Array.isArray(saved.runs)
      ? saved.runs
          .filter(
            (r): r is GameState['runs'][number] =>
              Boolean(r) &&
              typeof r === 'object' &&
              (r.kind === 'rebirth' || r.kind === 'kalpa') &&
              finite(r.num) &&
              finite(r.seconds) &&
              finite(r.gained) &&
              finite(r.stage),
          )
          .slice(-30)
      : [];
    // 업적·화첩 보상·칭호: 업적 필드가 없던 구버전 저장에서만 이미 달성한 업적을 소급 판정으로 채운다
    state.achievements = Array.isArray(saved.achievements)
      ? Array.from(new Set(saved.achievements.filter((id): id is string => typeof id === 'string' && Boolean(achievementById(id)))))
      : [];
    if (saved.achievements === undefined) syncAchievements(state);
    state.claimedAchievements = Array.isArray(saved.claimedAchievements)
      ? Array.from(new Set(saved.claimedAchievements.filter((id): id is string => typeof id === 'string' && state.achievements.includes(id))))
      : [];
    state.codexClaimed = Math.max(0, Math.min(B.CODEX_TIERS.length, Math.floor(state.codexClaimed)));
    state.title = typeof saved.title === 'string' && state.achievements.includes(saved.title) ? saved.title : '';
    return state;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- 내보내기와 가져오기

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(encoded: string): string {
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * 저장을 다른 곳으로 옮길 수 있는 글자 한 줄로 만든다.
 * 머리말 뒤에 저장한 글자를 그대로 base64로 적는다. 숨기려는 것이 아니라 복사하다 깨지지 않게 하려는 것이다.
 */
export function exportSave(s: GameState, savedAt = 0): string {
  return EXPORT_PREFIX + toBase64(serialize(s, savedAt));
}

/**
 * 내보낸 글자를 상태로 되돌린다. 앞뒤의 빈칸과 줄바꿈은 무시한다.
 * 머리말이 없는 저장 글자(JSON)도 받는다. 읽을 수 없으면 null
 */
export function importSave(text: string): GameState | null {
  const trimmed = text.replace(/\s+/g, '');
  if (!trimmed) return null;
  if (trimmed.startsWith(EXPORT_PREFIX)) {
    try {
      return deserialize(fromBase64(trimmed.slice(EXPORT_PREFIX.length)));
    } catch {
      return null;
    }
  }
  return deserialize(text.trim());
}
