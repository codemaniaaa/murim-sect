/**
 * 저장을 브라우저에 넣고 꺼낸다.
 * 두 곳에 함께 적는다. localStorage는 탭을 닫는 순간에도 곧바로 적히고,
 * IndexedDB는 브라우저가 쉽게 지우지 않고 예비본을 둘 자리가 넉넉하다.
 * 읽을 때는 둘 가운데 더 나중에 적은 것을 고르고, 둘 다 읽을 수 없으면 예비본을 쓴다.
 * 한 곳을 읽지 못해도 다른 곳의 멀쩡한 사본으로 들어간다. 읽지 못한 곳은 다시 읽어 본 뒤에만 적는다.
 */
import type { GameState } from './core/game';
import { deserialize, newerSave, savedAtOf, seqOf, serialize } from './core/save';

const LOCAL_KEY = 'murim-sect-save';
const DB_NAME = 'murim-sect';
const DB_STORE = 'saves';
const MAIN = 'main';
const BACKUP = 'backup';
/** 처음부터 시작하거나 저장을 가져오기 직전의 진행. 실수했을 때 되돌린다 */
const BEFORE = 'before';
const LOCAL_BEFORE = 'murim-sect-before';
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

/** 사본의 자리. 순서를 먼저 보고, 순서를 적기 전의 사본끼리는 저장한 때로 가린다 */
type Order = { seq: number; savedAt: number };
type Read = { ok: true; text: string | null } | { ok: false };
type Candidate = { text: string | null; from: Loaded['from'] };

let dbPromise: Promise<IDBDatabase | null> | undefined;
/** 이 창이 마지막으로 쓴 사본의 순서. 읽어 들인 사본들보다 뒤에서 이어 센다 */
let seq = 0;
/** 이번에 읽어 들인 사본의 자리. 읽지 못했던 저장소에 이보다 나중의 사본이 있으면 이 창이 본 적 없는 진행이다 */
let base: Order = { seq: 0, savedAt: 0 };
/** 읽다가 실패한 저장소. 무엇이 들어 있는지 모르는 채로 덮지 않는다 */
const unread = { local: false, db: false };
/** 적기를 멈춘 까닭. 읽지 못한 진행이나 더 높은 판의 진행을 첫 게임이 덮지 않게 한다 */
let held: LoadProblem['problem'] | null = null;
/** 본 적 없는 진행을 직전 진행의 자리에 떠 두었고, 아직 화면에 알리지 않았다 */
let aside = false;

function db(): Promise<IDBDatabase | null> {
  dbPromise ??= new Promise<IDBDatabase | null>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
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
      request.onerror = () => request.error?.name === 'SecurityError' ? resolve(null) : reject(request.error);
      request.onblocked = () => { blocked = true; reject(new Error('저장소가 다른 창에서 열려 있다')); };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'SecurityError') resolve(null);
      else reject(error);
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

async function dbPut(key: string, text: string): Promise<boolean> {
  try {
    return await withDb(false, (handle) => new Promise<boolean>((resolve) => {
      const tx = handle.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(text, key);
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
    }));
  } catch {
    return false;
  }
}

function localGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'SecurityError') return null;
    throw error;
  }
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

function latest(candidates: Candidate[]): (Loaded & { order: Order }) | null {
  const sorted = candidates
    .map((candidate) => ({ ...candidate, order: orderOf(candidate.text) }))
    .sort((a, b) => (after(a.order, b.order) ? -1 : after(b.order, a.order) ? 1 : 0));
  for (const { text, from, order } of sorted) {
    const state = deserialize(text);
    if (state) return { state, savedAt: savedAtOf(text), from, order };
  }
  return null;
}

/**
 * 빈 저장소만 첫 시작이다. 읽지 못한 진행은 재시도할 수 있도록 그대로 둔다.
 * 문제를 돌려준 뒤에는 다시 읽기 전까지 아무것도 적지 않는다
 */
export async function load(): Promise<Loaded | LoadProblem | null> {
  held = null;
  aside = false;
  seq = 0;
  base = { seq: 0, savedAt: 0 };
  const stop = (problem: LoadProblem['problem']): LoadProblem => {
    held = problem;
    return { problem };
  };
  const local = readLocal(LOCAL_KEY);
  const main = await readDb(MAIN);
  unread.local = !local.ok;
  unread.db = !main.ok;
  const primary: Candidate[] = [];
  if (local.ok) primary.push({ text: local.text, from: 'local' });
  if (main.ok) primary.push({ text: main.text, from: 'db' });
  if (primary.some(({ text }) => newerSave(text))) return stop('version');
  let found = latest(primary);
  let spare: string | null = null;
  if (!found) {
    const backup = await readDb(BACKUP);
    if (!backup.ok) unread.db = true;
    else {
      spare = backup.text;
      if (newerSave(spare)) return stop('version');
      found = latest([{ text: spare, from: 'backup' }]);
    }
  }
  if (!found) {
    // 읽지 못한 저장소에 진행이 있을 수 있다. 빈 저장소로 보고 첫 게임을 시작하면 10초 뒤에 그 진행을 덮는다
    if (unread.local || unread.db) return stop('read');
    return primary.some(({ text }) => text !== null) || spare !== null ? stop('invalid') : null;
  }
  seq = Math.max(...primary.map(({ text }) => seqOf(text)), seqOf(spare));
  base = found.order;
  return { state: found.state, savedAt: found.savedAt, from: found.from };
}

/**
 * 읽지 못했던 저장소를 다시 읽은 것을 가린다.
 * 더 높은 판의 진행이면 적기를 멈춘다. 이번에 읽어 들인 것보다 나중의 진행이면 떠 둘 글자를 돌려준다.
 * 떠 두는 글자에는 새 순서를 붙인다. 직전 진행을 읽을 때 다른 저장소에 남은 옛것보다 앞서게 하려는 것이다
 */
function judge(text: string | null): 'clear' | 'held' | { keep: string } {
  if (newerSave(text)) {
    held = 'version';
    return 'held';
  }
  if (text === null || !after(orderOf(text), base)) return 'clear';
  const state = deserialize(text);
  return state ? { keep: serialize(state, savedAtOf(text) ?? 0, ++seq) } : 'clear';
}

/** 읽지 못했던 localStorage를 다시 읽어 본다. 적어도 되면 true. 본 적 없는 진행은 직전 진행의 자리에 떠 둔다 */
function verifyLocal(): boolean {
  if (!unread.local) return true;
  const again = readLocal(LOCAL_KEY);
  if (!again.ok) return false;
  const verdict = judge(again.text);
  if (verdict === 'held') return false;
  if (verdict !== 'clear') {
    // 떠 두지 못했으면 덮지 않는다
    if (!localPut(LOCAL_BEFORE, verdict.keep)) return false;
    aside = true;
  }
  unread.local = false;
  return true;
}

/** 읽지 못했던 IndexedDB를 다시 읽어 본다. 연결이 돌아온 뒤의 첫 쓰기 앞에서 부른다 */
async function verifyDb(): Promise<boolean> {
  if (!unread.db) return true;
  const again = await readDb(MAIN);
  if (!again.ok) return false;
  const verdict = judge(again.text);
  if (verdict === 'held') return false;
  if (verdict !== 'clear') {
    if (!(await dbPut(BEFORE, verdict.keep))) return false;
    aside = true;
  }
  unread.db = false;
  return true;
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
    if (!(await verifyDb())) return held ? 'held' : 'failed';
    return await withDb<SaveResult>('failed', (handle) => new Promise<SaveResult>((resolve) => {
      if (!owns()) return resolve('yielded');
      const tx = handle.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      const backup = store.get(BACKUP);
      let result: SaveResult = 'failed';
      backup.onsuccess = () => {
        if (!owns()) {
          result = 'yielded';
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
  const text = serialize(state, now, ++seq);
  const local = verifyLocal() && localPut(LOCAL_KEY, text);
  if (held) return Promise.resolve('held');
  const stored = writeDb(text, now, owns);
  return local ? Promise.resolve('saved') : stored;
}

/** 직전 진행과 새 진행이 함께 기록된 뒤에만 화면도 교체한다. */
export async function replace(previous: GameState, next: GameState, now: number, owns: () => boolean): Promise<boolean> {
  if (held || !owns()) return false;
  const localReady = verifyLocal();
  const dbReady = await verifyDb();
  // 방금 떠 둔 진행이 직전 진행의 자리에 있다. 알리기도 전에 그 자리를 덮지 않는다
  if (held || aside || !owns()) return false;
  const before = serialize(previous, now, ++seq);
  const text = serialize(next, now, ++seq);
  const written = dbReady && (await writeDb(text, now, owns, before)) === 'saved';
  if (!owns()) return false;
  if (written) {
    if (localReady) {
      localPut(LOCAL_BEFORE, before);
      localPut(LOCAL_KEY, text);
    }
    return true;
  }
  if (!localReady) return false;
  // IndexedDB가 없는 환경에서도 두 쓰기 사이에는 비동기 작업을 끼우지 않는다.
  try {
    const prior = localGet(LOCAL_BEFORE);
    if (!localPut(LOCAL_BEFORE, before)) return false;
    if (localPut(LOCAL_KEY, text)) return true;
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
