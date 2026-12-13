/**
 * 상태를 글자로 바꾸고 되돌린다. 브라우저 저장소에 넣는 일은 화면 쪽(src/storage.ts)에서 한다.
 * 정식 저장이다. 형식이 바뀌어도 이전 저장을 버리지 않고 차례로 옮긴다.
 */
import * as B from './balance';
import {
  achievementById,
  createState,
  fillAnnals,
  heroStats,
  meridianLimit,
  milestoneCount,
  qiRate,
  ALBUM_FOES,
  MASTER_FOES,
  STORY_FOES,
  syncAchievements,
  tick,
  type GameState,
} from './game';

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

/**
 * savedAt은 저장한 때의 시각(밀리초)이다. 다시 열었을 때 자리를 비운 시간을 셈하는 데 쓴다.
 * seq는 사본의 순서다. 어느 사본이 나중인지는 이것으로 가린다. 시각으로 가리면 기기의 시계를 되돌렸을 때
 * 앞서 적은 사본이 나중 것으로 보인다. 순서를 적기 전의 저장과 내보낸 글자에는 없다(0으로 본다)
 */
export function serialize(s: GameState, savedAt = 0, seq = 0, note: CopyNote = {}): string {
  return JSON.stringify({
    app: SAVE_APP,
    version: SAVE_VERSION,
    savedAt,
    ...(seq > 0 ? { seq } : {}),
    ...(note.unseen && Object.keys(note.unseen).length > 0 ? { unseen: note.unseen } : {}),
    ...(note.branch ? { branch: note.branch } : {}),
    state: s,
  });
}

/** 사본의 자리. 순서를 먼저 보고, 순서를 적기 전의 사본끼리는 저장한 때로 가린다 */
export interface CopyOrder {
  seq: number;
  savedAt: number;
}

/**
 * 이 사본을 적을 때 읽어 보지 못한 저장소와, 그 저장소에 대해 알던 마지막 사본의 자리. 저장소의 이름이 열쇠다.
 * 한 저장소를 읽지 못한 채 다른 저장소에 이어 적으면 그 사본에 새 순서가 붙는다. 창을 닫았다 열면
 * 읽지 못했던 쪽에 남아 있던 진행이 순서에서 밀려 덮였다. 무엇을 보지 못하고 적었는지를 사본에 적어 두어
 * 다시 열었을 때에도 그 저장소를 덮기 전에 들여다보게 한다. 읽어 본 뒤의 사본에는 적지 않는다
 */
export type Unseen = Record<string, CopyOrder>;

/**
 * 사본에 덧붙여 적는 것. unseen은 읽어 보지 못한 저장소, branch는 그 사본이 속한 갈래의 이름이다.
 * 어느 저장소를 읽지 못한 채 시작한 창은 새 갈래를 연다. 그 창이 적은 사본의 순서는 보지 못한 저장소의 사본과 견줄 수 없다.
 * 갈래가 같으면 한 줄기에서 이어 적은 것이라 순서로 앞뒤를 가릴 수 있다. 갈래는 그 뒤로 이어 적는 사본들이 물려받는다
 */
export interface CopyNote {
  unseen?: Unseen;
  branch?: string;
}

/** 사본이 속한 갈래의 이름. 적혀 있지 않으면 null */
export function branchOf(text: string | null): string | null {
  if (!text) return null;
  try {
    const data = JSON.parse(text) as { branch?: unknown };
    return typeof data.branch === 'string' && data.branch !== '' ? data.branch : null;
  } catch {
    return null;
  }
}

/** 사본에 적힌 '읽어 보지 못한 저장소'. 없거나 읽을 수 없으면 빈 것이다 */
export function unseenOf(text: string | null): Unseen {
  const out: Unseen = {};
  if (!text) return out;
  try {
    const data = (JSON.parse(text) as { unseen?: unknown }).unseen;
    if (typeof data !== 'object' || data === null) return out;
    for (const [store, value] of Object.entries(data as Record<string, { seq?: unknown; savedAt?: unknown } | null>)) {
      if (!value || !finite(value.seq) || !finite(value.savedAt)) continue;
      if (!Number.isSafeInteger(value.seq) || value.seq < 0 || value.savedAt < 0) continue;
      out[store] = { seq: value.seq, savedAt: value.savedAt };
    }
  } catch {
    // 읽을 수 없는 글자에는 적힌 것이 없다
  }
  return out;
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

/** 사본의 순서. 적혀 있지 않으면 0 */
export function seqOf(text: string | null): number {
  if (!text) return 0;
  try {
    const data = JSON.parse(text) as { seq?: unknown };
    return typeof data.seq === 'number' && Number.isSafeInteger(data.seq) && data.seq > 0 ? data.seq : 0;
  } catch {
    return 0;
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

/** 0 이상의 정수로 맞춘다. 표의 끝이 있으면 거기서 멈춘다 */
function count(value: number, max = Infinity): number {
  return Math.max(0, Math.min(max, Math.floor(value)));
}

/** 표의 길이가 끝인 진행 수. 표 밖의 번호는 다음 것을 찾을 때 없는 줄을 읽는다 */
const TABLE_COUNTS = {
  manuals: B.MANUALS.length,
  relics: B.RELICS.length,
  rivals: B.RIVALS.length,
  spiritVeins: B.SPIRIT_VEINS.length,
  artifacts: B.ARTIFACTS.length,
  artifactRefines: B.ARTIFACTS.length,
  branches: B.BRANCHES.length,
  lightningTempers: B.LIGHTNING_TEMPERS.length,
  seals: B.SEALS.length,
} as const;
/** 끝이 없는 횟수와 레벨 */
const OPEN_COUNTS = ['springs', 'pills', 'beast', 'rebirths', 'kalpas', 'fortunesTaken', 'tourWins', 'tourBest', 'root', 'rootGrown'] as const;
/** 음수가 될 수 없는 양과 시간. 음수가 들어오면 생산이 거꾸로 돌고 근골의 제곱근이 깨진다 */
const AMOUNTS = [
  'time', 'qi', 'fame', 'silver', 'incense', 'bone', 'sbone', 'lifeQi', 'pastQi', 'lifeTime',
  'rest', 'breath', 'elixir', 'autoUpgradeTimer', 'fortuneTimer', 'fortuneBoost', 'studyLeft', 'exploreLeft',
  'ultCooldown', 'tourCooldown', 'warProgress', 'bakeLeft', 'autoSectTimer', 'buildProgress',
  'summitAt', 'ascendedAt', 'trueAt',
] as const;

/**
 * 세계와 경지, 서열이 서로 맞는가. 맞지 않으면 고쳐 쓸 수 없다.
 * 등선했는지에 따라 내공이 영력이 되고 경지와 서열의 번호가 다른 표를 가리킨다.
 * 어긋난 것을 짐작으로 맞추면 겪은 적 없는 진행이 되므로, 읽지 않고 다음 사본에 자리를 넘긴다
 */
function worldFits(s: GameState): boolean {
  if (![s.stage, s.peak, s.rank].every(Number.isInteger)) return false;
  if (s.ascended) {
    return (
      s.stage >= B.IMMORTAL_STAGE &&
      s.peak <= B.IMMORTAL_STAGE_END &&
      s.rank >= B.IMMORTAL_FOE &&
      s.rank <= B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT
    );
  }
  return s.stage >= 0 && s.peak <= B.STAGE_LAST && s.rank >= 0 && s.rank <= B.FOE_COUNT;
}

/**
 * 겨루던 상대가 지금 세계의 표 안에 있고 서열과 맞는가. 무림대회는 강호 서열이 끝난 뒤로도 판이 이어진다.
 * 새 상대에게 도전하는 판의 상대는 늘 지금의 서열이다(꺾은 수가 곧 다음 상대의 번호다). 되풀이하는 판의 상대는 이미 꺾은 상대다.
 * 표 안에 있는지만 보았을 때는, 서열 99에서 상대 10과 겨루는 사본을 그대로 읽어서 이기는 순간 꺾은 수가 11로 돌아갔다.
 * 맞지 않으면 그 판만 거둔다. 서열은 그대로 둔다
 */
function duelFits(s: GameState): boolean {
  const d = s.duel!;
  if (!Number.isInteger(d.foe) || d.foe < 0 || d.elapsed < 0) return false;
  if (typeof d.repeat !== 'boolean' || (d.tour !== undefined && typeof d.tour !== 'boolean')) return false;
  if (d.tour) return !s.ascended;
  const listed = s.ascended ? d.foe >= B.IMMORTAL_FOE && d.foe < B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT : d.foe < B.FOE_COUNT;
  if (!listed) return false;
  return d.repeat ? d.foe < s.rank : d.foe === s.rank;
}

/**
 * 숫자이기는 하지만 규칙이 낼 수 없는 값을 바로잡는다. 강호 기록을 채우기 전에 부른다.
 * 전에는 유한한지만 보아서 음수와 소수, 표 밖의 번호가 그대로 들어왔다. 최고 경지가 터무니없이 크면
 * 기록을 채우다 화면이 멎고, 서열이나 비급의 번호가 어긋나면 상대나 다음 비급을 찾는 자리에서 멈췄다.
 * 세계와 경지가 어긋나 고칠 수 없으면 false를 돌려준다
 */
function settle(state: GameState): boolean {
  // 최고 경지를 따로 적기 전의 저장은 지금 경지를 최고 경지로 본다. 환골탈태한 뒤에는 최고 경지가 더 높다
  state.peak = Math.max(state.peak, state.stage);
  if (!worldFits(state)) return false;

  const numbers = state as unknown as Record<string, number>;
  for (const key of AMOUNTS) numbers[key] = Math.max(0, numbers[key]);
  for (const key of OPEN_COUNTS) numbers[key] = count(numbers[key]);
  for (const [key, max] of Object.entries(TABLE_COUNTS)) numbers[key] = count(numbers[key], max);
  // 연마한 법보의 수는 벼린 법보의 수를 넘지 못한다
  state.artifactRefines = Math.min(state.artifactRefines, state.artifacts);
  // 아홉째 자리인 생사현관은 생사경에 올라 본 뒤에만 뚫린다
  state.meridians = count(state.meridians, meridianLimit(state));
  state.fortuneSpot = Math.min(1, Math.max(0, state.fortuneSpot));
  for (const id of B.SKILL_ORDER) {
    state.skills[id] = count(state.skills[id]);
    state.forms[id] = count(state.forms[id], B.MILESTONES.length);
  }
  // 심법은 처음부터 열려 있다. 0이면 내공이 쌓이지 않고 다시 살 수도 없다
  state.skills.mentalArt = Math.max(1, state.skills.mentalArt);
  for (const id of Object.keys(state.halls) as (keyof GameState['halls'])[]) state.halls[id] = count(state.halls[id]);
  state.disciples = state.disciples.map((v) => count(v));
  state.avatarRecruits = state.ascended && state.peak >= B.STAGE_AVATAR
    ? count(state.avatarRecruits, state.disciples.reduce((sum, n) => sum + n, 0))
    : 0;

  // 다 읽은 장경각에서 해독이 끝나면 비급의 수가 표를 넘는다
  if (state.studying && state.manuals >= B.MANUALS.length) {
    state.studying = false;
    state.studyLeft = 0;
  }
  // 금제와 선계의 문은 선계의 것이다. 하계에 남아 있으면 등선하지도 않고 끝맺음이 뜬다
  if (!state.ascended) state.trueAt = 0;
  if (!state.ascended || state.seals >= B.SEALS.length) state.sealing = false;
  if (state.duel !== null && !duelFits(state)) state.duel = null;
  return true;
}

function allFinite(value: unknown): boolean {
  if (typeof value === 'number') return Number.isFinite(value);
  if (value !== null && typeof value === 'object') return Object.values(value).every(allFinite);
  return true;
}

/**
 * 첫 화면이 하는 셈과 첫 틱을 사본에 미리 해 본다. 멈추거나 숫자가 깨지면 쓸 수 없는 저장이다.
 * 끝이 없는 값(레벨, 제자 수, 연승)이 터무니없이 크면 배수가 무한이 된다. 그대로 들이면 10초 뒤에
 * 내공이 null로 적혀서, 다음에 열 때 읽을 수 없는 저장이 멀쩡한 사본을 덮고 있다
 */
function usable(state: GameState): boolean {
  try {
    const probe = JSON.parse(JSON.stringify(state)) as GameState;
    if (!allFinite(heroStats(probe)) || !Number.isFinite(qiRate(probe))) return false;
    tick(probe);
    return allFinite(probe);
  } catch {
    return false;
  }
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
    // 강호 기록은 최고 경지와 금제의 수만큼 채운다. 그 전에 범위를 본다
    if (!settle(state)) return null;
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
    // 옛 저장은 서열이나 정상 기록으로 확인할 수 있는 승리만 복원한다. 대회는 대면에 넣지 않는다.
    state.duelMemories = {};
    state.duelBests = {};
    // 예전에 맞수까지 갔던 기록이 남아 있으면 그 앞의 경지 고수까지는 꺾은 적이 있다.
    const reached = STORY_FOES.reduce((rank, id) => {
      const seen = saved.duelMemories?.[id];
      return seen === 'met' || seen === 'won' ? Math.max(rank, id) : rank;
    }, state.rank);
    for (const foe of ALBUM_FOES) {
      const remembered = saved.duelMemories?.[foe];
      const legacy = !saved.duelMemories || (saved.duelBests === undefined && MASTER_FOES.includes(foe));
      const passed = legacy && (reached > foe || (foe < B.FOE_COUNT ? state.summitAt > 0 : state.trueAt > 0));
      if (remembered === 'won' || passed) state.duelMemories[foe] = 'won';
      else if (remembered === 'met' || (state.duel?.foe === foe && !state.duel.tour && !state.duel.repeat)) state.duelMemories[foe] = 'met';
      const seconds = saved.duelBests?.[foe];
      if (state.duelMemories[foe] === 'won' && finite(seconds) && seconds > 0 && seconds <= B.DUEL_TIME_LIMIT + B.TICK) {
        state.duelBests[foe] = seconds;
      }
    }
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
              r.num >= 0 &&
              r.seconds >= 0 &&
              r.gained >= 0 &&
              // 회차 비교표가 이 번호로 경지의 이름을 찾는다
              Number.isInteger(r.stage) &&
              r.stage >= 0 &&
              r.stage <= B.IMMORTAL_STAGE_END,
          )
          .slice(-30)
          .map((r) => {
            // 부가 기록만 깨졌을 때도 원래의 회차 비교는 유지한다.
            const { keptDisciples, returnSeconds, ...run } = r;
            const reborn = r.kind === 'rebirth' && r.stage >= B.STAGE_REBIRTH && r.stage <= B.STAGE_LAST;
            return {
              ...run,
              ...(reborn && finite(keptDisciples) && Number.isSafeInteger(keptDisciples) && keptDisciples >= 0 ? { keptDisciples } : {}),
              ...(reborn && finite(returnSeconds) && returnSeconds >= 0 && returnSeconds <= state.time ? { returnSeconds } : {}),
            };
          })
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
    return usable(state) ? state : null;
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
  const checked = inspectSave(text);
  return 'state' in checked ? checked.state : null;
}

export type SavePreview = { state: GameState; version: number } | { problem: 'invalid' | 'version' | 'legacy' | 'foreign' };

/** 파일과 붙여넣기를 같은 규칙으로 판정한다. 실제 상태 검증과 이전은 deserialize 한 곳에서 한다. */
export function inspectSave(text: string): SavePreview {
  try {
    const trimmed = text.replace(/\s+/g, '');
    const raw = trimmed.startsWith(EXPORT_PREFIX) ? fromBase64(trimmed.slice(EXPORT_PREFIX.length)) : text.trim();
    const { app, version } = JSON.parse(raw) as { app?: unknown; version?: unknown };
    if (app !== undefined && app !== SAVE_APP) return { problem: 'foreign' };
    if (typeof version !== 'number' || !Number.isInteger(version)) return { problem: 'invalid' };
    if (version > SAVE_VERSION) return { problem: 'version' };
    if (version < SAVE_VERSION_MIN) return { problem: 'legacy' };
    const state = deserialize(raw);
    return state ? { state, version } : { problem: 'invalid' };
  } catch {
    return { problem: 'invalid' };
  }
}
