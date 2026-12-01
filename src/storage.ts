/**
 * 저장을 브라우저에 넣고 꺼낸다.
 * 두 곳에 함께 적는다. localStorage는 탭을 닫는 순간에도 곧바로 적히고,
 * IndexedDB는 브라우저가 쉽게 지우지 않고 예비본을 둘 자리가 넉넉하다.
 * 읽을 때는 둘 가운데 더 나중에 저장한 것을 고르고, 둘 다 읽을 수 없으면 예비본을 쓴다.
 */
import { storageKey } from './storage-key';
import type { GameState } from './core/game';
import { deserialize, savedAtOf, serialize } from './core/save';

const LOCAL_KEY = storageKey('save');
const DB_NAME = storageKey();
const DB_STORE = 'saves';
const MAIN = 'main';
const BACKUP = 'backup';
/** 처음부터 시작하거나 저장을 가져오기 직전의 진행. 실수했을 때 되돌린다 */
const BEFORE = 'before';
/** 예비본을 새로 뜨는 간격(밀리초). 방금 저장한 것이 깨졌을 때 돌아갈 자리다 */
const BACKUP_EVERY = 10 * 60 * 1000;

export interface Loaded {
  state: GameState;
  /** 저장한 때의 시각(밀리초). 적혀 있지 않으면 null */
  savedAt: number | null;
  /** 어디서 읽었는가. 예비본에서 읽었으면 화면에 알린다 */
  from: 'local' | 'db' | 'backup';
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      // 사생활 보호 모드처럼 IndexedDB를 못 쓰는 환경이면 localStorage만으로 돈다
      resolve(null);
    }
  });
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
function db(): Promise<IDBDatabase | null> {
  dbPromise ??= openDb();
  return dbPromise;
}

async function dbGet(key: string): Promise<string | null> {
  const handle = await db();
  if (!handle) return null;
  return new Promise((resolve) => {
    try {
      const request = handle.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
      request.onsuccess = () => resolve(typeof request.result === 'string' ? request.result : null);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function dbPut(key: string, text: string): Promise<boolean> {
  const handle = await db();
  if (!handle) return false;
  return new Promise((resolve) => {
    try {
      const tx = handle.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(text, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function localGet(): string | null {
  try {
    return window.localStorage.getItem(LOCAL_KEY);
  } catch {
    return null;
  }
}

function localPut(text: string): boolean {
  try {
    window.localStorage.setItem(LOCAL_KEY, text);
    return true;
  } catch {
    return false;
  }
}

/** 저장을 읽는다. 읽을 수 있는 것이 없으면 null */
export async function load(): Promise<Loaded | null> {
  const candidates: { text: string | null; from: Loaded['from'] }[] = [
    { text: localGet(), from: 'local' },
    { text: await dbGet(MAIN), from: 'db' },
  ];
  // 더 나중에 저장한 것부터 읽어 본다
  candidates.sort((a, b) => (savedAtOf(b.text) ?? 0) - (savedAtOf(a.text) ?? 0));
  candidates.push({ text: await dbGet(BACKUP), from: 'backup' });
  for (const { text, from } of candidates) {
    const state = deserialize(text);
    if (state) return { state, savedAt: savedAtOf(text), from };
  }
  return null;
}

let lastBackup = 0;

/**
 * 저장한다. localStorage에는 곧바로 적히고 IndexedDB에는 조금 뒤에 적힌다.
 * 어느 한 곳에라도 실제로 적혔으면 true로 풀린다. localStorage에 적혔으면 곧바로 풀리고,
 * 못 적었으면(저장 공간이 가득 찼다) IndexedDB에 다 적힌 뒤에 그 결과로 풀린다.
 * 전에는 IndexedDB가 있기만 하면 적혔는지 보지 않고 true를 돌려줘서, 아무 데도 적히지 않았는데 '방금 저장했다'고 보일 수 있었다
 */
export function save(state: GameState, now = Date.now()): Promise<boolean> {
  const text = serialize(state, now);
  const local = localPut(text);
  const stored = dbPut(MAIN, text);
  if (now - lastBackup >= BACKUP_EVERY) {
    lastBackup = now;
    void dbPut(BACKUP, text);
  }
  return local ? Promise.resolve(true) : stored;
}

/** 지금의 진행을 따로 떠 둔다. 저장을 가져오거나 처음부터 시작하기 직전에 부른다 */
export async function keepBefore(state: GameState, now = Date.now()): Promise<void> {
  await dbPut(BEFORE, serialize(state, now));
}

/** 떠 둔 직전의 진행. 없으면 null */
export async function loadBefore(): Promise<{ state: GameState; savedAt: number | null } | null> {
  const text = await dbGet(BEFORE);
  const state = deserialize(text);
  return state ? { state, savedAt: savedAtOf(text) } : null;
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
