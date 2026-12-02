/**
 * 저장을 브라우저에 넣고 꺼낸다.
 * 두 곳에 함께 적는다. localStorage는 탭을 닫는 순간에도 곧바로 적히고,
 * IndexedDB는 브라우저가 쉽게 지우지 않고 예비본을 둘 자리가 넉넉하다.
 * 읽을 때는 둘 가운데 더 나중에 저장한 것을 고르고, 둘 다 읽을 수 없으면 예비본을 쓴다.
 */
import type { GameState } from './core/game';
import { deserialize, newerSave, savedAtOf, serialize } from './core/save';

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

let dbPromise: Promise<IDBDatabase | null> | undefined;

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

async function dbGet(key: string): Promise<string | null> {
  const handle = await db();
  if (!handle) return null;
  return new Promise((resolve, reject) => {
    const request = handle.transaction(DB_STORE).objectStore(DB_STORE).get(key);
    request.onsuccess = () => resolve(request.result === undefined ? null : String(request.result));
    request.onerror = () => reject(request.error);
  });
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

type Candidate = { text: string | null; from: Loaded['from'] };

function latest(candidates: Candidate[]): Loaded | null {
  candidates.sort((a, b) => (savedAtOf(b.text) ?? 0) - (savedAtOf(a.text) ?? 0));
  for (const { text, from } of candidates) {
    const state = deserialize(text);
    if (state) return { state, savedAt: savedAtOf(text), from };
  }
  return null;
}

/** 빈 저장소만 첫 시작이다. 읽지 못한 진행은 재시도할 수 있도록 그대로 둔다. */
export async function load(): Promise<Loaded | LoadProblem | null> {
  try {
    const primary: Candidate[] = [
      { text: localGet(LOCAL_KEY), from: 'local' },
      { text: await dbGet(MAIN), from: 'db' },
    ];
    if (primary.some(({ text }) => newerSave(text))) return { problem: 'version' };
    const main = latest(primary);
    if (main) return main;
    const backup = await dbGet(BACKUP);
    if (newerSave(backup)) return { problem: 'version' };
    return latest([{ text: backup, from: 'backup' }]) ??
      (primary.some(({ text }) => text !== null) || backup !== null ? { problem: 'invalid' } : null);
  } catch {
    return { problem: 'read' };
  }
}

/** 예비본의 시각을 읽고 같은 트랜잭션에서 쓴다. 실패하면 앞서 저장한 묶음이 그대로 남는다. */
async function writeDb(text: string, now: number, owns: () => boolean, before?: string): Promise<boolean> {
  try {
    const handle = await db();
    if (!handle || !owns()) return false;
    return await new Promise<boolean>((resolve) => {
      const tx = handle.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      const backup = store.get(BACKUP);
      backup.onsuccess = () => {
        if (!owns()) return tx.abort();
        if (before !== undefined) store.put(before, BEFORE);
        store.put(text, MAIN);
        const previous = savedAtOf(backup.result);
        if (previous === null || now - previous >= BACKUP_EVERY) store.put(text, BACKUP);
      };
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
    });
  } catch {
    return false;
  }
}

export function save(state: GameState, now = Date.now(), owns = () => true): Promise<boolean> {
  if (!owns()) return Promise.resolve(false);
  const text = serialize(state, now);
  const local = localPut(LOCAL_KEY, text);
  const stored = writeDb(text, now, owns);
  return local ? Promise.resolve(true) : stored;
}

/** 직전 진행과 새 진행이 함께 기록된 뒤에만 화면도 교체한다. */
export async function replace(previous: GameState, next: GameState, now: number, owns: () => boolean): Promise<boolean> {
  if (!owns()) return false;
  const before = serialize(previous, now);
  const text = serialize(next, now);
  const written = await writeDb(text, now, owns, before);
  if (!owns()) return false;
  if (written) {
    localPut(LOCAL_BEFORE, before);
    localPut(LOCAL_KEY, text);
    return true;
  }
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
  let local: string | null = null;
  try { local = localGet(LOCAL_BEFORE); } catch { /* IndexedDB 사본을 확인한다 */ }
  return latest([{ text: await dbGet(BEFORE).catch(() => null), from: 'db' }, { text: local, from: 'local' }]);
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
