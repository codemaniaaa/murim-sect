/**
 * 저장을 브라우저에 넣고 꺼낸다.
 * 두 곳에 함께 적는다. localStorage는 탭을 닫는 순간에도 곧바로 적히고,
 * IndexedDB는 브라우저가 쉽게 지우지 않고 예비본을 둘 자리가 넉넉하다.
 * 읽을 때는 둘 가운데 더 나중에 적은 것을 고르고, 둘 다 읽을 수 없으면 예비본을 쓴다.
 * 한 곳을 읽지 못해도 다른 곳의 멀쩡한 사본으로 들어간다. 읽지 못한 곳은 다시 읽어 본 뒤에만 적는다.
 * 저장소가 없는 것(지원하지 않는 브라우저)과 읽지 못한 것(접근 거부, 오류)은 다르다. 없는 곳은 비어 있다고 보고, 읽지 못한 곳은 진행이 있을 수 있다고 본다.
 */
import type { GameState } from './core/game';
import { branchOf, deserialize, newerSave, savedAtOf, seqOf, serialize, unseenOf, type CopyNote, type CopyOrder, type Unseen } from './core/save';

const LOCAL_KEY = 'murim-sect-save';
const DB_NAME = 'murim-sect';
const DB_STORE = 'saves';
const MAIN = 'main';
const BACKUP = 'backup';
/** 처음부터 시작하거나 저장을 가져오기 직전의 진행. 실수했을 때 되돌린다 */
const BEFORE = 'before';
const LOCAL_BEFORE = 'murim-sect-before';
const DAMAGED = 'damaged';
const LOCAL_DAMAGED = 'murim-sect-damaged';
/** 예비본을 새로 뜨는 간격(밀리초). 방금 저장한 것이 깨졌을 때 돌아갈 자리다 */
const BACKUP_EVERY = 10 * 60 * 1000;

export interface Loaded {
  state: GameState;
  /** 저장한 때의 시각(밀리초). 적혀 있지 않으면 null */
  savedAt: number | null;
  /** 어디서 읽었는가. 예비본에서 읽었으면 화면에 알린다 */
  from: 'local' | 'db' | 'backup';
}

export type LoadProblem = { problem: 'read' | 'version' | 'invalid' };

/**
 * 저장의 결과. saved는 한 곳에라도 적힌 것, failed는 두 곳 모두 적지 못한 것,
 * yielded는 다른 창이 진행을 맡아서 적지 않은 것, held는 덮으면 안 되는 사본이 있어서 적기를 멈춘 것이다
 */
export type SaveResult = 'saved' | 'failed' | 'yielded' | 'held';

type Order = CopyOrder;
type StoreName = 'local' | 'db';
type Read = { ok: true; text: string | null } | { ok: false };
type Candidate = { text: string | null; from: Loaded['from'] };
/** 읽지 못했던 저장소를 다시 읽어 본 결과. clear면 적어도 된다 */
type Verified = 'clear' | 'failed' | 'held' | 'yielded';

let dbPromise: Promise<IDBDatabase | null> | undefined;
/** 이 창이 마지막으로 쓴 사본의 순서. 읽어 들인 사본들보다 뒤에서 이어 센다 */
let seq = 0;
/**
 * 읽어 보지 못한 저장소와, 그 저장소에 대해 알던 마지막 사본의 자리. 읽어 본 저장소는 null이다.
 * 무엇이 들어 있는지 모르는 채로 덮지 않는다. 다시 읽었을 때 이 자리보다 나중의 사본이 있으면 본 적 없는 진행이다.
 * 읽지 못한 채 적은 사본에는 이것을 함께 적는다(Unseen). 창을 닫았다 열어도 이어서 기억하려는 것이다
 */
const unseen: Record<StoreName, Order | null> = { local: null, db: null };
/**
 * 이 창이 적는 사본의 갈래. 어느 저장소를 읽지 못한 채 시작하면 새로 연다. 둘 다 읽었으면 읽어 들인 사본의 것을 물려받는다.
 * 읽지 못한 채 적은 사본의 순서는 보지 못한 저장소의 사본과 견줄 수 없다. 다시 열었을 때 그쪽 사본이 같은 갈래면
 * 한 줄기에서 이어 적은 것이라 순서로 가리고, 다른 갈래면 본 적 없이 갈라진 진행으로 본다
 */
let branch: string | null = null;
/** 이 창이 localStorage에 마지막으로 적은 진행의 글자. 표식을 비운 글자로 바꿔 적을 때 그사이에 더 나중의 것을 적지 않았는지 본다 */
let localText: string | null = null;
/** 적기를 멈춘 까닭. 읽지 못한 진행이나 더 높은 판의 진행을 첫 게임이 덮지 않게 한다 */
let held: LoadProblem['problem'] | null = null;
/** 세 칸을 모두 읽었으나 유효한 진행이 하나도 없을 때만 남긴다. */
let damaged: { local: string | null; main: string | null; backup: string | null } | null = null;
/** 본 적 없는 진행을 직전 진행의 자리에 떠 두었고, 아직 화면에 알리지 않았다 */
let aside = false;

function db(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise<IDBDatabase | null>((resolve, reject) => {
    // 없는 것만 없다고 본다. 접근이 막힌 것(SecurityError)은 읽지 못한 것이다. 전에는 막힌 저장소도 빈 저장소로 보아서,
    // 두 곳이 모두 막혔을 때 다시 읽으라는 화면을 건너뛰고 첫 게임을 시작했다
    if (typeof indexedDB === 'undefined' || indexedDB === null) return resolve(null);
    let blocked = false;
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE);
      };
      request.onsuccess = () => {
        const handle = request.result;
        if (blocked) return handle.close();
        handle.onversionchange = () => { handle.close(); dbPromise = undefined; };
        // 브라우저가 연결을 끊었다(저장소 정리, 절전). 닫힌 연결을 쥐고 있으면 그 뒤의 쓰기가 모두 소리 없이 실패한다
        handle.onclose = () => { dbPromise = undefined; };
        resolve(handle);
      };
      request.onerror = () => reject(request.error);
      request.onblocked = () => { blocked = true; reject(new Error('저장소가 다른 창에서 열려 있다')); };
    } catch (error) {
      reject(error);
    }
  }).catch((error: unknown) => { dbPromise = undefined; throw error; });
  return dbPromise;
}

/**
 * 연결을 얻어 일을 한다. IndexedDB가 없으면 absent를 돌려준다.
 * 끊겼다는 알림 없이 닫힌 연결은 트랜잭션을 열 때에야 드러난다(InvalidStateError). 그때는 버리고 한 번만 다시 연다
 */
async function withDb<T>(absent: T, work: (handle: IDBDatabase) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const handle = await db();
    if (!handle) return absent;
    try {
      return await work(handle);
    } catch (error) {
      if (attempt > 0 || (error as { name?: unknown } | null)?.name !== 'InvalidStateError') throw error;
      dbPromise = undefined;
    }
  }
}

function dbGet(key: string): Promise<string | null> {
  return withDb<string | null>(null, (handle) => new Promise((resolve, reject) => {
    const tx = handle.transaction(DB_STORE);
    const request = tx.objectStore(DB_STORE).get(key);
    request.onsuccess = () => resolve(request.result === undefined ? null : String(request.result));
    request.onerror = () => reject(request.error);
    tx.onabort = () => reject(tx.error);
  }));
}

/**
 * 한 칸을 적는다. 연결을 기다리는 사이에 다른 창이 진행을 맡았으면 적지 않는다.
 * 전에는 맡았는지를 보지 않아서, 물러난 창이 뒤늦게 떠 두는 진행이 맡은 창의 직전 진행을 덮었다
 */
async function dbPut(key: string, text: string, owns: () => boolean): Promise<'saved' | 'failed' | 'yielded'> {
  try {
    return await withDb<'saved' | 'failed' | 'yielded'>('failed', (handle) => new Promise((resolve) => {
      if (!owns()) return resolve('yielded');
      const tx = handle.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(text, key);
      tx.oncomplete = () => resolve('saved');
      tx.onabort = () => resolve('failed');
    }));
  } catch {
    return 'failed';
  }
}

/** localStorage가 없는 환경에서는 비어 있다고 본다. 접근이 막혀서 던지는 오류는 그대로 올린다. 읽지 못한 것이다 */
function localGet(key: string): string | null {
  const store = window.localStorage as Storage | undefined | null;
  return store ? store.getItem(key) : null;
}

function localPut(key: string, text: string): boolean {
  try {
    window.localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

/** 저장소 하나를 읽는다. 실패는 그 저장소의 일로 남긴다. 한 곳의 실패가 다른 곳의 멀쩡한 사본까지 가리지 않게 한다 */
function readLocal(key: string): Read {
  try {
    return { ok: true, text: localGet(key) };
  } catch {
    return { ok: false };
  }
}

async function readDb(key: string): Promise<Read> {
  try {
    return { ok: true, text: await dbGet(key) };
  } catch {
    return { ok: false };
  }
}

function orderOf(text: string | null): Order {
  return { seq: seqOf(text), savedAt: savedAtOf(text) ?? 0 };
}

/**
 * a가 b보다 나중의 사본인가.
 * 저장한 때만으로 가리면 기기의 시계를 되돌린 뒤에 적은 사본이 앞의 것에 밀리고,
 * 플레이 시간으로 가리면 처음부터 다시 시작한 진행이 버린 진행에 밀린다
 */
function after(a: Order, b: Order): boolean {
  return a.seq !== b.seq ? a.seq > b.seq : a.savedAt > b.savedAt;
}

/** 어떤 사본이든 이보다 나중이다. 그 저장소의 사본을 통째로 본 적 없는 것으로 칠 때 쓴다 */
const NEVER_SEEN: Order = { seq: 0, savedAt: 0 };

function storeOf(from: Loaded['from']): StoreName {
  return from === 'local' ? 'local' : 'db';
}

type Copy = Candidate & { order: Order; unseen: Unseen; branch: string | null };

/**
 * a가 b의 저장소를 보지 못한 채 갈라져 나온 사본인가.
 * 그렇다면 a를 적은 창은 b를 알지 못했다. b가 그 뒤의 창에서 적힌 것이라면 그 창은 a를 읽고 a의 갈래를 이었을 것이다.
 * 갈래가 다르니 b는 a보다 앞선 창의 것이고, 순서가 더 뒤여도 a가 나중의 진행이다
 */
function forked(a: Copy, b: Copy): boolean {
  const store = storeOf(b.from);
  return storeOf(a.from) !== store && a.unseen[store] !== undefined && a.branch !== b.branch;
}

/**
 * a가 b보다 나중의 진행인가. 한쪽만 갈라져 나왔으면 그쪽이 나중이다.
 * 전에는 순서만 보아서, IndexedDB를 읽지 못한 채 처음부터 다시 시작한 사본(순서 6)이
 * 다시 열었을 때 그 전부터 IndexedDB에 있던 사본(순서 30)에 밀려 초기화가 되돌아갔다.
 * 서로를 보지 못한 채 갈라졌으면 순서를 견줄 수 없어서 저장한 때로 가린다. 밀린 쪽은 덮기 전에 떠 둔다
 */
function newer(a: Copy, b: Copy): boolean {
  const ahead = forked(a, b);
  if (ahead !== forked(b, a)) return ahead;
  if (ahead && a.order.savedAt !== b.order.savedAt) return a.order.savedAt > b.order.savedAt;
  return after(a.order, b.order);
}

function latest(candidates: Candidate[]): (Loaded & { order: Order; text: string | null }) | null {
  const sorted = candidates
    .map((candidate): Copy => ({
      ...candidate,
      order: orderOf(candidate.text),
      unseen: unseenOf(candidate.text),
      branch: branchOf(candidate.text),
    }))
    .sort((a, b) => (newer(a, b) ? -1 : newer(b, a) ? 1 : 0));
  for (const { text, from, order } of sorted) {
    const state = deserialize(text);
    if (state) return { state, savedAt: savedAtOf(text), from, order, text };
  }
  return null;
}

/** 이 창이 적는 사본에 덧붙이는 것. 아직 읽어 보지 못한 저장소와 갈래다 */
function note(): CopyNote {
  const blind: Unseen = {};
  if (unseen.local) blind.local = unseen.local;
  if (unseen.db) blind.db = unseen.db;
  return { unseen: blind, ...(branch ? { branch } : {}) };
}

/**
 * 빈 저장소만 첫 시작이다. 읽지 못한 진행은 재시도할 수 있도록 그대로 둔다.
 * 문제를 돌려준 뒤에는 다시 읽기 전까지 아무것도 적지 않는다
 */
export async function load(): Promise<Loaded | LoadProblem | null> {
  held = null;
  damaged = null;
  aside = false;
  seq = 0;
  unseen.local = null;
  unseen.db = null;
  branch = null;
  localText = null;
  const stop = (problem: LoadProblem['problem']): LoadProblem => {
    held = problem;
    return { problem };
  };
  const local = readLocal(LOCAL_KEY);
  const main = await readDb(MAIN);
  const primary: Candidate[] = [];
  if (local.ok) primary.push({ text: local.text, from: 'local' });
  if (main.ok) primary.push({ text: main.text, from: 'db' });
  if (primary.some(({ text }) => newerSave(text))) return stop('version');
  // 주 사본으로 들어가더라도 10분 뒤 예비본을 덮는다. 예비본의 판부터 확인한다.
  const backup = await readDb(BACKUP);
  const dbRead = main.ok && backup.ok;
  const spare = backup.ok ? backup.text : null;
  if (newerSave(spare)) return stop('version');
  const found = latest(primary) ?? latest([{ text: spare, from: 'backup' }]);
  if (!found) {
    // 읽지 못한 저장소에 진행이 있을 수 있다. 빈 저장소로 보고 첫 게임을 시작하면 10초 뒤에 그 진행을 덮는다
    if (!local.ok || !dbRead) return stop('read');
    if (!primary.some(({ text }) => text !== null) && spare === null) return null;
    damaged = { local: local.text, main: main.text, backup: spare };
    return stop('invalid');
  }
  seq = Math.max(...primary.map(({ text }) => seqOf(text)), seqOf(spare));
  const chosen = found;
  const own: StoreName = chosen.from === 'local' ? 'local' : 'db';
  const carried = unseenOf(chosen.text);
  /**
   * 그 저장소를 읽어 본 것으로 쳐도 되는가. 아니면 그 저장소에 대해 알던 마지막 사본의 자리를 돌려준다.
   * 고른 사본이 그 저장소를 보지 못한 채 적은 것이면, 지금 읽혔더라도 들어 있는 것은 본 적 없는 진행일 수 있다.
   * 고른 사본과 같은 사본이 들어 있으면 그사이에 읽어 보고 적은 것이다
   */
  const known = (store: StoreName, ok: boolean, text: string | null): Order | null => {
    const before = store === own ? undefined : carried[store];
    if (!ok) return before ?? chosen.order;
    // 그쪽 사본도 이쪽 저장소를 보지 못한 채 다른 갈래에서 적은 것이면, 순서가 어떻든 이 진행이 본 적 없는 것이다
    if (store !== own && unseenOf(text)[own] !== undefined && branchOf(text) !== branchOf(chosen.text)) return NEVER_SEEN;
    if (!before) return null;
    const there = orderOf(text);
    return there.seq === chosen.order.seq && there.savedAt === chosen.order.savedAt ? null : before;
  };
  unseen.local = known('local', local.ok, local.ok ? local.text : null);
  unseen.db = known('db', dbRead, main.ok ? main.text : null);
  // 읽지 못한 저장소가 있는 채로 시작하면 새 갈래다. 이름은 다시 나올 일이 없으면 된다.
  // 둘 다 읽었으면 고른 사본의 갈래를 잇는다. 여기서 새로 열면, 한쪽에만 적지 못해 남은 옛 사본이
  // 다음에 열 때 '갈라져 나온 나중의 진행'으로 보여서 그 뒤에 이어 적은 사본을 밀어낸다
  branch = !local.ok || !dbRead ? Date.now().toString(36) + Math.random().toString(36).slice(2, 10) : branchOf(chosen.text);
  return { state: chosen.state, savedAt: chosen.savedAt, from: chosen.from };
}

/**
 * 읽지 못했던 저장소를 다시 읽은 것을 가린다. base는 그 저장소에 대해 알던 마지막 사본의 자리다.
 * 더 높은 판의 진행이면 적기를 멈춘다(held). 비었거나 읽을 수 없는 글자면 지킬 것이 없다(empty).
 * 알던 것보다 나중의 진행이면 떠 둘 글자를 돌려주고, 아니면 이미 본 것이다(seen).
 * 떠 두는 글자에는 새 순서를 붙인다. 직전 진행을 읽을 때 다른 저장소에 남은 옛것보다 앞서게 하려는 것이다
 */
function judge(text: string | null, base: Order): 'held' | 'empty' | 'seen' | { keep: string } {
  if (newerSave(text)) {
    held = 'version';
    return 'held';
  }
  const state = deserialize(text);
  if (!state) return 'empty';
  if (!after(orderOf(text), base)) return 'seen';
  return { keep: serialize(state, savedAtOf(text) ?? 0, ++seq) };
}

/** 읽지 못했던 localStorage를 다시 읽어 본다. 적어도 되면 true. 본 적 없는 진행은 직전 진행의 자리에 떠 둔다 */
function verifyLocal(): boolean {
  const base = unseen.local;
  if (!base) return true;
  const again = readLocal(LOCAL_KEY);
  if (!again.ok) return false;
  const verdict = judge(again.text, base);
  if (verdict === 'held') return false;
  if (typeof verdict === 'object') {
    // 떠 두지 못했으면 덮지 않는다
    if (!localPut(LOCAL_BEFORE, verdict.keep)) return false;
    aside = true;
  }
  unseen.local = null;
  return true;
}

/**
 * 읽지 못했던 IndexedDB를 다시 읽어 본다. 연결이 돌아온 뒤의 첫 쓰기 앞에서 부른다.
 * 주 사본이 비었거나 깨졌으면 예비본까지 본다. 그 저장소에 남은 하나뿐인 진행일 수 있다.
 * 전에는 주 사본만 보아서, 예비본에만 남아 있던 더 나중의 진행이 예비본을 새로 뜰 때 덮였다
 */
async function verifyDb(owns: () => boolean): Promise<Verified> {
  const base = unseen.db;
  if (!base) return 'clear';
  const main = await readDb(MAIN);
  if (!main.ok) return 'failed';
  const backup = await readDb(BACKUP);
  if (!backup.ok) return 'failed';
  if (newerSave(backup.text)) {
    held = 'version';
    return 'held';
  }
  let verdict = judge(main.text, base);
  if (verdict === 'empty') verdict = judge(backup.text, base);
  if (verdict === 'held') return 'held';
  if (typeof verdict === 'object') {
    const put = await dbPut(BEFORE, verdict.keep, owns);
    if (put !== 'saved') return put;
    aside = true;
  }
  unseen.db = null;
  return 'clear';
}

/**
 * 읽지 못했던 저장소에서 본 적 없는 진행을 찾아 직전 진행의 자리에 떠 두었는가. 물으면 지워져서 한 번만 알린다.
 * 그 진행은 설정의 '직전 진행으로 되돌리기'로 되찾는다
 */
export function tookAside(): boolean {
  const was = aside;
  aside = false;
  return was;
}

/** 예비본의 시각을 읽고 같은 트랜잭션에서 쓴다. 실패하면 앞서 저장한 묶음이 그대로 남는다. */
async function writeDb(text: string, now: number, owns: () => boolean, before?: string): Promise<SaveResult> {
  try {
    const verified = await verifyDb(owns);
    if (verified !== 'clear') return verified;
    return await withDb<SaveResult>('failed', (handle) => new Promise<SaveResult>((resolve) => {
      if (!owns()) return resolve('yielded');
      if (held) return resolve('held');
      const tx = handle.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      const backup = store.get(BACKUP);
      let result: SaveResult = 'failed';
      backup.onsuccess = () => {
        if (!owns()) {
          result = 'yielded';
          return tx.abort();
        }
        if (held || newerSave(backup.result as string | null)) {
          held = 'version';
          result = 'held';
          return tx.abort();
        }
        if (before !== undefined) store.put(before, BEFORE);
        store.put(text, MAIN);
        const previous = savedAtOf(backup.result as string | null);
        // 예비본이 지금보다 나중에 적혔다고 되어 있으면 기기의 시계를 되돌린 것이다.
        // 그 시각에서 10분이 지나기를 기다리면 되돌린 만큼 예비본이 낡는다. 바로 새로 뜬다
        if (previous === null || now < previous || now - previous >= BACKUP_EVERY) store.put(text, BACKUP);
        result = 'saved';
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => resolve(result === 'saved' ? 'failed' : result);
    }));
  } catch {
    return 'failed';
  }
}

/** now는 저장하는 때의 벽시계다. 자리를 비운 시간과 예비본의 간격을 재는 데만 쓰고, 사본의 앞뒤는 순서로 가린다 */
export function save(state: GameState, now = Date.now(), owns = () => true): Promise<SaveResult> {
  if (held) return Promise.resolve('held');
  if (!owns()) return Promise.resolve('yielded');
  const localReady = verifyLocal();
  if (held) return Promise.resolve('held');
  // 아직 읽어 보지 못한 저장소가 있으면 그것과 갈래를 사본에 적어 둔다. 다시 열었을 때 그 저장소를 덮기 전에 들여다본다
  const order = ++seq;
  const marks = note();
  const text = serialize(state, now, order, marks);
  /**
   * IndexedDB를 다시 읽어 본 뒤에 적을 글자. 'IndexedDB를 보지 못했다'는 표식만 뺀 같은 사본이다.
   * localStorage에는 읽어 보기 전에 먼저 적어야 해서 표식이 붙는다. 전에는 그 글자를 IndexedDB에도 그대로 적어서,
   * 두 저장소에 다 적힌 사본에 낡은 표식이 남았다. 다음에 localStorage가 막힌 채 초기화하고 나서 다시 열면,
   * localStorage에 남은 그 사본이 갈라져 나온 진행으로 보여서 초기화를 밀어내거나 쓸데없이 떠 두어졌다.
   * 지금의 진행으로 다시 만들지 않고 여기서 함께 만들어 둔다. 기다리는 사이에 진행이 달라진다
   */
  const seen = marks.unseen?.db
    ? serialize(state, now, order, { ...marks, unseen: marks.unseen.local ? { local: marks.unseen.local } : {} })
    : text;
  const local = localReady && localPut(LOCAL_KEY, text);
  if (local) localText = text;
  const stored = writeDb(seen, now, owns);
  if (seen !== text) {
    void stored.then((result) => {
      // 두 저장소에 다 적혔다. localStorage의 사본에서도 표식을 비운다. 그사이에 더 나중의 것을 적었으면 두지 않는다
      if (result === 'saved' && localText === text && owns() && localPut(LOCAL_KEY, seen)) localText = seen;
    });
  }
  return local ? Promise.resolve('saved') : stored;
}

/** 직전 진행과 새 진행이 함께 기록된 뒤에만 화면도 교체한다. */
export async function replace(previous: GameState, next: GameState, now: number, owns: () => boolean): Promise<boolean> {
  if (held || !owns()) return false;
  const localReady = verifyLocal();
  const dbReady = (await verifyDb(owns)) === 'clear';
  // 방금 떠 둔 진행이 직전 진행의 자리에 있다. 알리기도 전에 그 자리를 덮지 않는다
  if (held || aside || !owns()) return false;
  // 직전 진행의 자리에는 덧붙이지 않는다. 그 자리의 사본끼리는 늘 순서로 가린다
  const before = serialize(previous, now, ++seq);
  const text = serialize(next, now, ++seq, note());
  const written = dbReady && (await writeDb(text, now, owns, before)) === 'saved';
  if (held || !owns()) return false;
  if (written) {
    if (localReady) {
      localPut(LOCAL_BEFORE, before);
      if (localPut(LOCAL_KEY, text)) localText = text;
    }
    return true;
  }
  if (!localReady) return false;
  // IndexedDB가 없는 환경에서도 두 쓰기 사이에는 비동기 작업을 끼우지 않는다.
  try {
    const prior = localGet(LOCAL_BEFORE);
    if (!localPut(LOCAL_BEFORE, before)) return false;
    if (localPut(LOCAL_KEY, text)) {
      localText = text;
      return true;
    }
    if (prior === null) window.localStorage.removeItem(LOCAL_BEFORE);
    else localPut(LOCAL_BEFORE, prior);
  } catch {
    // 기존 주 저장본은 새 진행을 쓰기 전까지 보존한다.
  }
  return false;
}

export async function loadBefore(): Promise<Loaded | null> {
  const stored = await readDb(BEFORE);
  const local = readLocal(LOCAL_BEFORE);
  const found = latest([
    { text: stored.ok ? stored.text : null, from: 'db' },
    { text: local.ok ? local.text : null, from: 'local' },
  ]);
  return found && { state: found.state, savedAt: found.savedAt, from: found.from };
}

/**
 * 손상 안내에서 고른 사본을 명시적으로 확인한 경우에만 쓴다. 다른 창이 고쳤거나
 * 저장소가 막혔으면 원본을 건드리지 않는다. 성공해도 다시 읽기 전에는 자동 저장이 멈춰 있다.
 */
export async function recoverDamaged(next: GameState, now: number, owns: () => boolean): Promise<boolean> {
  const original = damaged;
  if (held !== 'invalid' || !original || !owns()) return false;
  const archive = JSON.stringify(original);
  const text = serialize(next, now, 1);
  if (!deserialize(text)) return false;
  const unchanged = () => {
    const local = readLocal(LOCAL_KEY);
    return damaged === original && local.ok && local.text === original.local && owns();
  };
  try {
    const written = await withDb<boolean | null>(null, (handle) => new Promise<boolean>((resolve) => {
      const tx = handle.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      const main = store.get(MAIN);
      const backup = store.get(BACKUP);
      const prior = store.get(DAMAGED);
      // 한 트랜잭션의 요청은 넣은 순서대로 끝난다. 보관함은 한 칸이고 다른 원본을 덮지 않는다.
      prior.onsuccess = () => {
        if (!unchanged() || (main.result ?? null) !== original.main || (backup.result ?? null) !== original.backup
          || (prior.result !== undefined && prior.result !== archive)) return tx.abort();
        store.put(archive, DAMAGED);
        store.put(text, MAIN);
        store.put(text, BACKUP);
      };
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
    }));
    if (written !== null) return written;
    // IndexedDB 자체가 없을 때만 동기 저장소를 쓴다. 원본 보관에 실패하면 진행도 쓰지 않는다.
    if (original.main !== null || original.backup !== null || !unchanged()) return false;
    const prior = localGet(LOCAL_DAMAGED);
    if (prior !== null && prior !== archive) return false;
    return localPut(LOCAL_DAMAGED, archive) && localPut(LOCAL_KEY, text);
  } catch {
    return false;
  }
}

/**
 * 브라우저에게 이 저장을 함부로 지우지 말아 달라고 청한다.
 * 저장 공간이 모자랄 때 먼저 지워지는 대상에서 빠진다. 들어주지 않는 브라우저도 있다.
 */
export async function askToKeep(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
