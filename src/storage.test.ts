import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createState, type GameState } from './core/game';
import { branchOf, savedAtOf, seqOf, serialize, unseenOf } from './core/save';
import { FakeIdb } from './idb-double';

const key = 'murim-sect-save';
const before = 'murim-sect-before';
const rows = new Map<string, string>();
const local = {
  getItem: (name: string) => rows.get(name) ?? null,
  setItem: (name: string, text: string) => { rows.set(name, text); },
  removeItem: (name: string) => { rows.delete(name); },
};
const previous = { ...createState(), time: 200 };
const next = createState();
/** 플레이 시간으로 어느 사본인지 알아본다 */
const at = (time: number): GameState => ({ ...createState(), time });
const timeOf = (text: string | undefined) => (JSON.parse(text ?? 'null') as { state: { time: number } } | null)?.state.time;
const MINUTE = 60_000;

// 저장소는 읽어 들인 사본의 순서와 읽지 못한 저장소를 기억한다. 시험마다 새로 불러서 앞 시험의 기억을 버린다
let Store: typeof import('./storage');
let idb: FakeIdb;

beforeEach(async () => {
  rows.clear();
  idb = new FakeIdb();
  vi.stubGlobal('window', { localStorage: local });
  vi.stubGlobal('indexedDB', undefined);
  vi.resetModules();
  Store = await import('./storage');
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** IndexedDB가 있는 브라우저로 바꾼다 */
function withIdb(): void {
  vi.stubGlobal('indexedDB', idb.factory);
}

/** 창을 닫았다가 다시 연 것처럼 저장소의 기억을 버린다. 저장된 것은 그대로다 */
async function reopen(): Promise<void> {
  vi.resetModules();
  Store = await import('./storage');
}

/** 늦게 끝나는 IndexedDB 쓰기까지 기다린다 */
async function settle(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

describe('localStorage만 있는 브라우저', () => {
  it('빈 저장소, 일시 읽기 오류, 다른 판, 손상된 사본을 구별한다', async () => {
    expect(await Store.load()).toBeNull();
    vi.spyOn(local, 'getItem').mockImplementationOnce(() => { throw Error('읽기 실패'); });
    expect(await Store.load()).toEqual({ problem: 'read' });
    rows.set(key, JSON.stringify({ app: 'murim-sect', version: 4 }));
    expect(await Store.load()).toEqual({ problem: 'version' });
    rows.set(key, JSON.stringify({ version: 3, state: {} }));
    expect(await Store.load()).toEqual({ problem: 'invalid' });
  });

  it('초기화한 뒤 직전 진행을 읽는다', async () => {
    expect(await Store.save(previous, 10)).toBe('saved');
    expect(await Store.replace(previous, next, 20, () => true)).toBe(true);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 200 }, savedAt: 20 });
    expect(await Store.load()).toMatchObject({ state: { time: 0 }, savedAt: 20 });
  });

  it.each([before, key])('%s 쓰기가 실패하면 기존 두 사본이 남는다', async (failed) => {
    rows.set(key, serialize(previous, 10));
    rows.set(before, serialize(next, 5));
    const original = new Map(rows);
    vi.spyOn(local, 'setItem').mockImplementation((name, text) => {
      if (name === failed) throw Error('용량 부족');
      rows.set(name, text);
    });
    expect(await Store.replace(previous, next, 20, () => true)).toBe(false);
    expect(rows).toEqual(original);
  });

  it('비동기 저장을 기다리는 사이 다른 탭이 맡으면 어느 사본도 쓰지 않는다', async () => {
    let owner = true;
    const writing = Store.replace(previous, next, 20, () => owner);
    owner = false;
    expect(await writing).toBe(false);
    expect(rows.size).toBe(0);
  });

  it('범위가 어긋나 거부한 사본은 손상으로 알리고, 그 뒤의 저장이 원본을 덮지 않는다', async () => {
    // 등선하지 않았는데 경지가 선계의 것이다. 고쳐 읽으면 겪은 적 없는 진행이 원본을 덮는다
    const rejected = JSON.stringify({ app: 'murim-sect', version: 3, savedAt: 30, state: { ...previous, stage: 30, peak: 30 } });
    rows.set(key, rejected);
    expect(await Store.load()).toEqual({ problem: 'invalid' });
    expect(await Store.save(createState(), 40)).toBe('held');
    expect(await Store.replace(createState(), createState(), 40, () => true)).toBe(false);
    expect(rows.get(key)).toBe(rejected);
  });
});

describe('손상된 진행의 명시적 복구', () => {
  it('IndexedDB가 없으면 손상 원문을 먼저 보관하고 다시 읽을 때까지 잠근다', async () => {
    rows.set(key, '{');
    expect(await Store.load()).toEqual({ problem: 'invalid' });
    expect(await Store.recoverDamaged(at(120), 2000, () => true)).toBe(true);
    expect(JSON.parse(rows.get('murim-sect-damaged')!)).toEqual({ local: '{', main: null, backup: null });
    expect(await Store.save(at(0))).toBe('held');
    expect(await Store.load()).toMatchObject({ state: { time: 120 } });
  });

  it('정상·빈 저장소, 읽기 실패, 미래 판에서는 수동 복구로도 쓰지 않는다', async () => {
    withIdb();
    for (const original of [null, serialize(at(100)), JSON.stringify({ app: 'murim-sect', version: 4 }), 'unreadable']) {
      if (original) rows.set(key, original);
      idb.failGet = original === 'unreadable' ? 'UnknownError' : null;
      await Store.load();
      expect(await Store.recoverDamaged(at(120), 2000, () => true)).toBe(false);
      expect(rows.get(key) ?? null).toBe(original);
      expect(idb.rows.size).toBe(0);
    }
  });

  it('세 원본과 직전 진행을 보존한다. 보관 도중 실패하면 둘 다 쓰지 않는다', async () => {
    withIdb();
    rows.set(key, 'a');
    idb.rows.set('main', 'b');
    idb.rows.set('backup', 'c');
    idb.rows.set('before', serialize(at(90), 500));
    expect(await Store.load()).toEqual({ problem: 'invalid' });
    idb.failWrite = true;
    expect(await Store.recoverDamaged(at(120), 2000, () => true)).toBe(false);
    expect(idb.rows.get('main')).toBe('b');
    expect(idb.rows.has('damaged')).toBe(false);
    idb.failWrite = false;
    expect(await Store.recoverDamaged(at(120), 2000, () => true)).toBe(true);
    expect(JSON.parse(idb.rows.get('damaged')!)).toEqual({ local: 'a', main: 'b', backup: 'c' });
    expect(timeOf(idb.rows.get('backup'))).toBe(120);
    expect(await Store.load()).toMatchObject({ state: { time: 120 }, savedAt: 2000 });
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 90 } });
  });

  it.each(['main', 'backup', 'damaged', 'local', 'owner'])('확인 중 %s 변경을 감지하면 그 자리를 덮지 않는다', async (slot) => {
    withIdb();
    rows.set(key, 'a');
    idb.rows.set('main', 'b');
    expect(await Store.load()).toEqual({ problem: 'invalid' });
    let own = true;
    const writing = Store.recoverDamaged(at(120), 2000, () => own);
    if (slot === 'local') rows.set(key, serialize(at(999)));
    else if (slot === 'owner') own = false;
    else idb.rows.set(slot, serialize(at(999)));
    const snapshot = Array.from(idb.rows);
    expect(await writing).toBe(false);
    expect(Array.from(idb.rows)).toEqual(snapshot);
    expect(timeOf(rows.get(key) === 'a' ? undefined : rows.get(key))).toBe(slot === 'local' ? 999 : undefined);
  });
});

describe('저장소별 읽기 판정', () => {
  beforeEach(withIdb);

  it('IndexedDB를 열지 못해도 멀쩡한 localStorage 사본으로 들어간다', async () => {
    rows.set(key, serialize(at(123), 1_000, 4));
    idb.failOpen = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 123 }, savedAt: 1_000, from: 'local' });
  });

  it('IndexedDB의 읽기만 실패해도 localStorage 사본으로 들어간다', async () => {
    rows.set(key, serialize(at(123), 1_000, 4));
    idb.rows.set('main', serialize(at(123), 1_000, 4));
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 123 }, from: 'local' });
  });

  it('localStorage를 읽지 못해도 멀쩡한 IndexedDB 사본으로 들어간다', async () => {
    idb.rows.set('main', serialize(at(456), 2_000, 7));
    vi.spyOn(local, 'getItem').mockImplementation(() => { throw Error('읽기 실패'); });
    expect(await Store.load()).toMatchObject({ state: { time: 456 }, savedAt: 2_000, from: 'db' });
  });

  it('두 주 사본 가운데 나중에 적은 것을 고른다. 저장한 때가 앞서도 순서가 뒤면 나중 것이다', async () => {
    rows.set(key, serialize(at(100), 9_000, 4));
    idb.rows.set('main', serialize(at(200), 1_000, 5));
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, savedAt: 1_000, from: 'db' });
    rows.set(key, serialize(at(300), 500, 6));
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 300 }, from: 'local' });
  });

  it('순서를 적기 전의 사본끼리는 저장한 때로 가린다', async () => {
    rows.set(key, serialize(at(100), 1_000));
    idb.rows.set('main', serialize(at(200), 2_000));
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, from: 'db' });
  });

  it('나중 사본이 범위가 어긋나 거부되면 다음 사본에 자리를 넘긴다', async () => {
    rows.set(key, JSON.stringify({ app: 'murim-sect', version: 3, savedAt: 9_000, seq: 9, state: { ...at(999), rank: -5 } }));
    idb.rows.set('main', serialize(at(200), 1_000, 5));
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, from: 'db' });
  });

  it('두 주 사본이 모두 깨졌으면 예비본에서 이어 간다', async () => {
    rows.set(key, '{"version":');
    idb.rows.set('main', JSON.stringify({ app: 'murim-sect', version: 3, savedAt: 9_000, seq: 9, state: {} }));
    idb.rows.set('backup', serialize(at(77), 500, 3));
    expect(await Store.load()).toMatchObject({ state: { time: 77 }, savedAt: 500, from: 'backup' });
    // 이어서 적는 사본은 깨진 사본들보다도 뒤다. 다음에 열 때 깨진 것이 앞서지 않는다
    expect(await Store.save(at(78), 600)).toBe('saved');
    expect(seqOf(rows.get(key)!)).toBe(10);
  });

  it('읽지 못한 저장소가 있고 쓸 사본이 없으면 재시도를 청하고, 첫 게임을 저장하지 않는다', async () => {
    const kept = serialize(at(2300), 1_000, 8);
    idb.rows.set('main', kept);
    idb.rows.set('backup', kept);
    idb.failGet = 'UnknownError';
    // localStorage는 비어 있다. 빈 저장소로 보고 첫 게임을 시작하면 10초 뒤에 IndexedDB의 진행을 덮는다
    expect(await Store.load()).toEqual({ problem: 'read' });
    expect(await Store.save(createState(), 2_000)).toBe('held');
    await settle();
    expect(rows.size).toBe(0);
    expect(idb.rows.get('main')).toBe(kept);
    // 읽기가 돌아오면 다시 읽어서 그 진행으로 들어간다
    idb.failGet = null;
    expect(await Store.load()).toMatchObject({ state: { time: 2300 }, from: 'db' });
    expect(await Store.save(at(2301), 3_000)).toBe('saved');
  });

  it('localStorage의 사본이 깨져 있고 IndexedDB를 읽지 못하면 손상이 아니라 읽기 문제다', async () => {
    rows.set(key, '{"version":');
    idb.failOpen = 'UnknownError';
    expect(await Store.load()).toEqual({ problem: 'read' });
  });

  it('더 높은 판의 사본을 찾으면 적기를 멈춘다', async () => {
    const newer = JSON.stringify({ app: 'murim-sect', version: 4, savedAt: 5_000, state: {} });
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', newer);
    expect(await Store.load()).toEqual({ problem: 'version' });
    expect(await Store.save(at(101), 6_000)).toBe('held');
    await settle();
    expect(timeOf(rows.get(key))).toBe(100);
    expect(idb.rows.get('main')).toBe(newer);
  });

  it('예비본만 더 높은 판이어도 적기를 멈춘다', async () => {
    idb.rows.set('backup', JSON.stringify({ app: 'murim-sect', version: 4 }));
    expect(await Store.load()).toEqual({ problem: 'version' });
    expect(await Store.save(createState(), 6_000)).toBe('held');
  });

  it('주 사본이 모두 멀쩡해도 더 높은 판의 예비본을 덮지 않는다', async () => {
    const same = serialize(at(120), 1_000, 5);
    rows.set(key, same);
    idb.rows.set('main', same);
    const newer = JSON.stringify({ app: 'murim-sect', version: 4 });
    idb.rows.set('backup', newer);
    expect(await Store.load()).toEqual({ problem: 'version' });
    expect(await Store.replace(previous, next, 1_000_000, () => true)).toBe(false);
    expect(await Store.save(at(130), 1_000_000)).toBe('held');
    expect(rows.get(key)).toBe(same);
    expect(idb.rows.get('backup')).toBe(newer);
  });

  it('연 뒤에 바뀐 예비본은 교체 트랜잭션 안에서도 확인한다', async () => {
    const same = serialize(at(120), 1_000, 5);
    rows.set(key, same);
    idb.rows.set('main', same);
    await Store.load();
    const newer = JSON.stringify({ app: 'murim-sect', version: 4 });
    idb.rows.set('backup', newer);
    expect(await Store.replace(previous, next, 1_000_000, () => true)).toBe(false);
    expect(idb.rows.get('backup')).toBe(newer);
    expect(idb.rows.get('main')).toBe(same);
    expect(rows.get(key)).toBe(same);
    expect(idb.rows.has('before')).toBe(false);
  });
});

describe('읽지 못했던 저장소가 돌아온 뒤', () => {
  beforeEach(withIdb);

  it('같은 사본이 들어 있으면 그대로 이어서 적는다', async () => {
    const same = serialize(at(100), 1_000, 4);
    rows.set(key, same);
    idb.rows.set('main', same);
    idb.failOpen = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    // 여는 데 계속 실패하는 동안에는 localStorage에만 적힌다
    expect(await Store.save(at(110), 2_000)).toBe('saved');
    await settle();
    expect(idb.rows.get('main')).toBe(same);
    idb.failOpen = null;
    expect(await Store.save(at(120), 3_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(idb.rows.has('before')).toBe(false);
    expect(Store.tookAside()).toBe(false);
  });

  it('더 높은 판의 사본이 들어 있으면 덮지 않고 그 뒤의 저장을 멈춘다', async () => {
    const newer = JSON.stringify({ app: 'murim-sect', version: 4, savedAt: 5_000, state: {} });
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', newer);
    idb.failOpen = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    idb.failOpen = null;
    // 읽어 들인 localStorage에는 적힌다. IndexedDB는 다시 읽어 보고서야 높은 판인 줄 안다
    expect(await Store.save(at(110), 2_000)).toBe('saved');
    await settle();
    expect(idb.rows.get('main')).toBe(newer);
    expect(await Store.save(at(120), 3_000)).toBe('held');
    await settle();
    expect(timeOf(rows.get(key))).toBe(110);
    expect(idb.rows.get('main')).toBe(newer);
    expect(await Store.replace(at(120), createState(), 4_000, () => true)).toBe(false);
  });

  it('더 나중의 진행이 들어 있으면 직전 진행의 자리에 떠 두고 한 번 알린다', async () => {
    // localStorage에 적지 못하던 동안 IndexedDB에만 진행이 쌓였다
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failOpen = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    idb.failOpen = null;
    expect(await Store.save(at(110), 9_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(timeOf(idb.rows.get('main'))).toBe(110);
    expect(Store.tookAside()).toBe(true);
    expect(Store.tookAside()).toBe(false);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 900 } });
    // 이어서 적는 사본은 떠 둔 진행보다 뒤다
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 } });
  });

  it('떠 둔 진행을 알리기 전에는 진행을 통째로 바꾸지 않는다', async () => {
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failOpen = 'UnknownError';
    await Store.load();
    idb.failOpen = null;
    // 처음부터 시작하면 직전 진행의 자리를 지금 진행이 덮는다. 방금 떠 둔 것을 알리기도 전에 잃는다
    expect(await Store.replace(at(100), createState(), 9_000, () => true)).toBe(false);
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(timeOf(rows.get(key))).toBe(100);
    expect(Store.tookAside()).toBe(true);
    expect(await Store.replace(at(100), createState(), 9_500, () => true)).toBe(true);
    expect(timeOf(idb.rows.get('before'))).toBe(100);
  });

  it('localStorage가 돌아왔을 때에도 더 나중의 진행을 떠 두고 적는다', async () => {
    rows.set(key, serialize(at(900), 8_000, 30));
    idb.rows.set('main', serialize(at(100), 1_000, 4));
    const reading = vi.spyOn(local, 'getItem').mockImplementation(() => { throw Error('읽기 실패'); });
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'db' });
    // 아직 읽지 못하는 동안에는 localStorage를 덮지 않는다
    expect(await Store.save(at(105), 8_500)).toBe('saved');
    expect(timeOf(rows.get(key))).toBe(900);
    reading.mockRestore();
    expect(await Store.save(at(110), 9_000)).toBe('saved');
    expect(timeOf(rows.get(before))).toBe(900);
    expect(timeOf(rows.get(key))).toBe(110);
    expect(Store.tookAside()).toBe(true);
  });
});

describe('끊긴 IndexedDB 연결', () => {
  beforeEach(withIdb);

  it('브라우저가 연결을 끊었다고 알리면 다음 저장에서 다시 연다', async () => {
    expect(await Store.load()).toBeNull();
    expect(idb.opens).toBe(1);
    idb.drop(true);
    expect(await Store.save(at(50), 1_000)).toBe('saved');
    await settle();
    expect(idb.opens).toBe(2);
    expect(timeOf(idb.rows.get('main'))).toBe(50);
  });

  it('알림 없이 닫힌 연결은 버리고 한 번 다시 열어서 적는다', async () => {
    expect(await Store.load()).toBeNull();
    idb.drop(false);
    // localStorage에 적지 못해도 다시 연 IndexedDB에 적힌다
    vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    expect(await Store.save(at(60), 1_000)).toBe('saved');
    expect(idb.opens).toBe(2);
    expect(timeOf(idb.rows.get('main'))).toBe(60);
  });

  it('알림 없이 닫힌 연결에서도 읽는다', async () => {
    await Store.load();
    idb.rows.set('before', serialize(at(70), 1_000, 2));
    idb.drop(false);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 70 }, from: 'db' });
    expect(idb.opens).toBe(2);
  });
});

describe('저장한 때와 사본의 순서', () => {
  beforeEach(withIdb);

  it('사본마다 순서를 하나씩 올려 적고, 다시 열어도 이어서 센다', async () => {
    await Store.load();
    await Store.save(at(1), 1_000);
    await Store.save(at(2), 2_000);
    await settle();
    expect([seqOf(rows.get(key)!), seqOf(idb.rows.get('main')!)]).toEqual([2, 2]);
    await reopen();
    await Store.load();
    await Store.save(at(3), 3_000);
    expect(seqOf(rows.get(key)!)).toBe(3);
  });

  it('시계를 되돌린 뒤에 적은 사본이 앞선 시각의 사본보다 나중이다', async () => {
    const future = 1_800_086_400_000;
    const real = 1_800_000_000_000;
    await Store.load();
    // 기기의 시계가 하루 앞서 있을 때 저장했다
    await Store.save(at(100), future);
    await settle();
    // 시계가 돌아왔다. 이번에는 localStorage에만 적혔다
    idb.failWrite = true;
    expect(await Store.save(at(200), real)).toBe('saved');
    await settle();
    expect(savedAtOf(idb.rows.get('main')!)).toBe(future);
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, savedAt: real, from: 'local' });
  });

  it('순서를 적기 전의 사본이 앞선 시각을 달고 있어도 새로 적은 사본이 나중이다', async () => {
    // 이 판으로 올라오기 전의 3판 사본이다. 시계가 앞서 있을 때 적혔고 순서가 없다
    const legacy = serialize(at(100), 1_800_086_400_000);
    rows.set(key, legacy);
    idb.rows.set('main', legacy);
    expect(await Store.load()).toMatchObject({ state: { time: 100 } });
    // 시계가 돌아온 뒤 IndexedDB에만 적혔다. localStorage에는 옛 사본이 남았다
    vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    expect(await Store.save(at(200), 1_800_000_000_000)).toBe('saved');
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, savedAt: 1_800_000_000_000, from: 'db' });
  });

  it('순서를 적기 전의 사본이 이른 시각을 달고 있을 때에도 새로 적은 사본이 나중이다', async () => {
    rows.set(key, serialize(at(100), 1_799_000_000_000));
    await Store.load();
    vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    expect(await Store.save(at(200), 1_800_000_000_000)).toBe('saved');
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, from: 'db' });
  });

  it('시계가 앞서 있던 구간에 처음부터 다시 시작하면 새 진행이 나중이다', async () => {
    const future = 1_800_086_400_000;
    const real = 1_800_000_000_000;
    await Store.load();
    await Store.save(at(5_000), future);
    await settle();
    // 시계가 돌아온 뒤에 처음부터 시작했다. localStorage에는 적지 못해서 버린 진행이 남았다
    vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    expect(await Store.replace(at(5_000), createState(), real, () => true)).toBe(true);
    expect(timeOf(rows.get(key))).toBe(5_000);
    await reopen();
    // 저장한 때로 가리면 버린 진행(앞선 시각)이, 플레이 시간으로 가려도 버린 진행(5000초)이 돌아온다
    expect(await Store.load()).toMatchObject({ state: { time: 0 }, savedAt: real, from: 'db' });
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 5_000 } });
  });
});

describe('예비본의 간격', () => {
  beforeEach(withIdb);
  const backupAt = () => savedAtOf(idb.rows.get('backup') ?? null);

  it('10분이 차야 새로 뜬다', async () => {
    const start = 1_800_000_000_000;
    await Store.load();
    await Store.save(at(1), start);
    await settle();
    expect(backupAt()).toBe(start);
    await Store.save(at(2), start + 10 * MINUTE - 1);
    await settle();
    expect(backupAt()).toBe(start);
    await Store.save(at(3), start + 10 * MINUTE);
    await settle();
    expect(backupAt()).toBe(start + 10 * MINUTE);
    expect(timeOf(idb.rows.get('backup'))).toBe(3);
  });

  it('예비본이 지금보다 나중에 적혔다고 되어 있으면 기다리지 않고 새로 뜬다', async () => {
    const real = 1_800_000_000_000;
    // 시계가 하루 앞서 있을 때 뜬 예비본이다. 전에는 시계가 그 시각에서 10분을 지날 때까지 새로 뜨지 않았다
    idb.rows.set('backup', serialize(at(1), real + 1440 * MINUTE, 1));
    idb.rows.set('main', serialize(at(1), real + 1440 * MINUTE, 1));
    await Store.load();
    await Store.save(at(2), real);
    await settle();
    expect(backupAt()).toBe(real);
    // 그 뒤로는 다시 10분 간격이다
    await Store.save(at(3), real + 5 * MINUTE);
    await settle();
    expect(backupAt()).toBe(real);
  });
});

describe('읽지 못한 채 적은 사본을 다시 열었을 때', () => {
  beforeEach(withIdb);

  /** 순서를 적기 전(3판)의 사본. 저장한 때로만 앞뒤를 가린다 */
  const legacy = (time: number) => serialize(at(time), time * 1_000);

  /** IndexedDB를 읽지 못하는 동안 localStorage에만 한 번 이어 적고 창을 닫는다 */
  async function playBlindToDb(): Promise<void> {
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    expect(await Store.save(at(110), 110_000)).toBe('saved');
    await settle();
  }

  it('보지 못한 저장소와 그때 알던 사본의 자리를 사본에 적는다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('main', legacy(900));
    await playBlindToDb();
    expect(seqOf(rows.get(key)!)).toBe(1);
    expect(unseenOf(rows.get(key)!)).toEqual({ db: { seq: 0, savedAt: 100_000 } });
    // 읽지 못하는 동안에는 IndexedDB를 덮지 않는다
    expect(timeOf(idb.rows.get('main'))).toBe(900);
  });

  it('IndexedDB가 돌아온 뒤에 다시 열면, 그쪽에 남아 있던 더 나중의 3판 사본을 덮지 않고 떠 둔다', async () => {
    // 전에는 새 순서가 붙은 localStorage의 사본이 순서 없는 IndexedDB의 사본을 이겨서, 900초의 진행이 덮이고 직전 진행도 비었다
    rows.set(key, legacy(100));
    idb.rows.set('main', legacy(900));
    await playBlindToDb();

    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 }, from: 'local' });
    // 다시 연 것만으로는 아무것도 적지 않는다
    expect(timeOf(idb.rows.get('main'))).toBe(900);
    expect(idb.rows.has('before')).toBe(false);

    expect(await Store.save(at(120), 120_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(Store.tookAside()).toBe(true);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 900 } });

    // 읽어 본 뒤의 사본에는 더 적지 않는다. 다시 열어도 또 떠 두지 않는다
    expect(await Store.save(at(130), 130_000)).toBe('saved');
    await settle();
    expect(unseenOf(rows.get(key)!)).toEqual({});
    expect(unseenOf(idb.rows.get('main')!)).toEqual({});
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 130 } });
    expect(await Store.save(at(140), 140_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(Store.tookAside()).toBe(false);
  });

  it('여러 번 여닫는 동안 계속 읽지 못했어도 처음 알던 자리를 이어서 기억한다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('main', legacy(900));
    await playBlindToDb();

    // 두 번째로 열었을 때에도 IndexedDB를 읽지 못한다
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 }, from: 'local' });
    expect(await Store.save(at(115), 115_000)).toBe('saved');
    await settle();
    expect(unseenOf(rows.get(key)!)).toEqual({ db: { seq: 0, savedAt: 100_000 } });

    // 같은 창에서 돌아와도, 세 번째로 열어서 돌아와도 900초의 진행을 떠 둔다
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 115 } });
    expect(await Store.save(at(120), 120_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(timeOf(idb.rows.get('main'))).toBe(120);
  });

  it('localStorage를 읽지 못한 채 IndexedDB에만 적었을 때에도 같다', async () => {
    rows.set(key, legacy(900));
    idb.rows.set('main', legacy(100));
    const reading = vi.spyOn(local, 'getItem').mockImplementation(() => { throw Error('읽기 실패'); });
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'db' });
    expect(await Store.save(at(110), 110_000)).toBe('saved');
    await settle();
    expect(timeOf(rows.get(key))).toBe(900);
    expect(unseenOf(idb.rows.get('main')!)).toEqual({ local: { seq: 0, savedAt: 100_000 } });

    reading.mockRestore();
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 }, from: 'db' });
    expect(await Store.save(at(120), 120_000)).toBe('saved');
    expect(timeOf(rows.get(before))).toBe(900);
    expect(timeOf(rows.get(key))).toBe(120);
    expect(Store.tookAside()).toBe(true);
  });

  it('보지 못한 저장소에 알던 것보다 나중의 사본이 없으면 떠 두지 않고 이어서 적는다', async () => {
    // 두 곳에 같은 3판 사본이 있었다. 보지 못한 쪽에 본 적 없는 진행은 없다
    rows.set(key, legacy(100));
    idb.rows.set('main', legacy(100));
    await playBlindToDb();
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 } });
    expect(await Store.save(at(120), 120_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(idb.rows.has('before')).toBe(false);
    expect(Store.tookAside()).toBe(false);
  });

  it('같은 창에서 읽어 보고 두 곳에 적은 사본은 다시 열어도 직전 진행을 건드리지 않는다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('main', legacy(100));
    idb.rows.set('before', legacy(50));
    idb.failGet = 'UnknownError';
    await Store.load();
    idb.failGet = null;
    // localStorage에 먼저 적히는 글자에는 아직 보지 못했다고 적혀 있다. 곧바로 읽어 보고 같은 글자를 IndexedDB에도 적는다
    expect(await Store.save(at(110), 110_000)).toBe('saved');
    await settle();
    expect(idb.rows.get('main')).toBe(rows.get(key));
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 } });
    expect(await Store.save(at(120), 120_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(50);
    expect(Store.tookAside()).toBe(false);
  });
});

describe('돌아온 IndexedDB에 예비본만 남아 있을 때', () => {
  beforeEach(withIdb);

  const legacy = (time: number) => serialize(at(time), time * 1_000);

  it.each([
    ['비어 있고', undefined],
    ['깨져 있고', '{깨진 글자'],
    ['범위가 어긋나 읽을 수 없고', JSON.stringify({ app: 'murim-sect', version: 3, savedAt: 950_000, state: { ...createState(), stage: 30, peak: 30 } })],
  ])('주 사본이 %s 예비본에 더 나중의 진행이 있으면 떠 둔 뒤에 적는다', async (_label, broken) => {
    // 전에는 주 사본만 보아서, 예비본을 새로 뜰 때 하나뿐인 900초의 진행이 덮이고 직전 진행도 비었다
    rows.set(key, legacy(100));
    if (broken !== undefined) idb.rows.set('main', broken);
    idb.rows.set('backup', legacy(900));
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    idb.failGet = null;
    expect(await Store.save(at(110), 1_000_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(Store.tookAside()).toBe(true);

    // 예비본을 새로 뜰 때가 지나 주 사본과 예비본이 모두 바뀌어도 그 진행은 남아 있다
    expect(await Store.save(at(120), 1_000_000 + 11 * MINUTE)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(timeOf(idb.rows.get('backup'))).toBe(120);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 900 } });
  });

  it('예비본이 더 높은 판이면 덮지 않고 그 뒤의 저장을 멈춘다', async () => {
    const newer = JSON.stringify({ app: 'murim-sect', version: 4, savedAt: 900_000, state: {} });
    rows.set(key, legacy(100));
    idb.rows.set('backup', newer);
    idb.failGet = 'UnknownError';
    await Store.load();
    idb.failGet = null;
    expect(await Store.save(at(110), 1_000_000)).toBe('saved');
    await settle();
    expect(idb.rows.has('main')).toBe(false);
    expect(await Store.save(at(120), 1_000_000 + 11 * MINUTE)).toBe('held');
    await settle();
    expect(idb.rows.get('backup')).toBe(newer);
    expect(idb.rows.has('main')).toBe(false);
  });

  it('예비본이 알던 것보다 나중이 아니면 떠 두지 않는다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('backup', legacy(60));
    idb.failGet = 'UnknownError';
    await Store.load();
    idb.failGet = null;
    expect(await Store.save(at(110), 1_000_000)).toBe('saved');
    await settle();
    expect(idb.rows.has('before')).toBe(false);
    expect(timeOf(idb.rows.get('main'))).toBe(110);
    expect(Store.tookAside()).toBe(false);
  });

  it('예비본을 읽지 못하면 아직 적지 않는다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('backup', legacy(900));
    idb.failGet = 'UnknownError';
    await Store.load();
    // 주 사본은 읽히고(비어 있다) 예비본을 읽을 때만 실패한다
    idb.failGet = null;
    idb.failGetKey = 'backup';
    expect(await Store.save(at(110), 1_000_000)).toBe('saved');
    await settle();
    expect(idb.rows.has('main')).toBe(false);
    expect(timeOf(idb.rows.get('backup'))).toBe(900);
  });

  it('읽지 못한 채 적고 창을 닫았다 열어도 예비본에만 남은 진행을 떠 둔다', async () => {
    rows.set(key, legacy(100));
    idb.rows.set('backup', legacy(900));
    idb.failGet = 'UnknownError';
    await Store.load();
    expect(await Store.save(at(110), 110_000)).toBe('saved');
    await settle();
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 110 }, from: 'local' });
    expect(await Store.save(at(120), 1_000_000 + 11 * MINUTE)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('backup'))).toBe(120);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 900 } });
  });
});

describe('접근이 막힌 저장소', () => {
  /** 저장소에 손대는 순간 브라우저가 막는다(쿠키 차단, 막힌 iframe) */
  const denied = () => new DOMException('접근이 막혔다', 'SecurityError');
  function denyLocal(): void {
    vi.stubGlobal('window', { get localStorage(): Storage { throw denied(); } });
  }

  it('두 곳이 모두 막혔으면 빈 저장소가 아니라 읽지 못한 것이다. 첫 게임을 시작하지 않는다', async () => {
    // 전에는 막힌 저장소를 빈 저장소로 보아서 다시 읽으라는 화면을 건너뛰고 새 게임을 시작했다
    denyLocal();
    withIdb();
    idb.failOpen = 'SecurityError';
    expect(await Store.load()).toEqual({ problem: 'read' });
    expect(await Store.save(createState(), 10)).toBe('held');
    expect(await Store.replace(createState(), createState(), 20, () => true)).toBe(false);
    await settle();
    expect(idb.rows.size).toBe(0);
  });

  it('읽는 순간에 막혀도, 여는 순간에 던져도 읽지 못한 것이다', async () => {
    vi.spyOn(local, 'getItem').mockImplementation(() => { throw denied(); });
    vi.stubGlobal('indexedDB', { open: () => { throw denied(); } });
    expect(await Store.load()).toEqual({ problem: 'read' });
    expect(await Store.save(createState(), 10)).toBe('held');
  });

  it('막힌 것이 풀리면 다시 읽어서 진행을 찾는다', async () => {
    rows.set(key, serialize(at(300), 5_000, 7));
    withIdb();
    idb.failOpen = 'SecurityError';
    const reading = vi.spyOn(local, 'getItem').mockImplementation(() => { throw denied(); });
    expect(await Store.load()).toEqual({ problem: 'read' });
    reading.mockRestore();
    idb.failOpen = null;
    expect(await Store.load()).toMatchObject({ state: { time: 300 }, from: 'local' });
    // 그사이에 덮인 것이 없다
    expect(seqOf(rows.get(key)!)).toBe(7);
  });

  it('한 곳만 막혔고 다른 곳이 비어 있어도 첫 게임을 시작하지 않는다', async () => {
    withIdb();
    idb.failOpen = 'SecurityError';
    expect(await Store.load()).toEqual({ problem: 'read' });
    await reopen();
    idb.failOpen = null;
    denyLocal();
    expect(await Store.load()).toEqual({ problem: 'read' });
  });

  it('한 곳이 막혀도 다른 곳의 멀쩡한 사본으로 들어가고, 막힌 곳은 덮지 않는다', async () => {
    rows.set(key, serialize(at(300), 5_000, 7));
    withIdb();
    idb.failOpen = 'SecurityError';
    expect(await Store.load()).toMatchObject({ state: { time: 300 }, from: 'local' });
    expect(await Store.save(at(310), 6_000)).toBe('saved');
    await settle();
    expect(idb.rows.size).toBe(0);
  });

  it('저장소가 아예 없는 브라우저는 비어 있다고 보고 첫 게임을 시작한다', async () => {
    // 지원하지 않는 것은 막힌 것과 다르다. 읽지 못한 진행이 있을 수 없다
    vi.stubGlobal('window', {});
    vi.stubGlobal('indexedDB', undefined);
    expect(await Store.load()).toBeNull();
    // 적을 곳이 없으니 저장은 실패로 알린다. 멈춘 것(held)이 아니다
    expect(await Store.save(createState(), 10)).toBe('failed');
  });
});

describe('떠 두는 진행과 창의 소유권', () => {
  beforeEach(withIdb);

  it('저장을 시작한 뒤 다른 창이 진행을 맡으면, 떠 두려던 진행으로 그 창의 직전 진행을 덮지 않는다', async () => {
    // 전에는 떠 두는 쓰기가 소유권을 보지 않아서, 물러난 창이 맡은 창의 직전 진행을 덮었다
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    idb.failGet = null;
    // 맡은 창이 이미 제 직전 진행을 적어 두었다
    const theirs = serialize(at(555), 7_000, 29);
    idb.rows.set('before', theirs);
    const main = idb.rows.get('main');

    let owner = true;
    const saving = Store.save(at(110), 9_000, () => owner);
    owner = false;
    await saving;
    await settle();
    expect(idb.rows.get('before')).toBe(theirs);
    expect(idb.rows.get('main')).toBe(main);
    expect(Store.tookAside()).toBe(false);

    // 진행을 통째로 바꾸려던 창이 물러났을 때에도 같다
    owner = true;
    const replacing = Store.replace(at(110), createState(), 9_500, () => owner);
    owner = false;
    expect(await replacing).toBe(false);
    await settle();
    expect(idb.rows.get('before')).toBe(theirs);
    expect(idb.rows.get('main')).toBe(main);
  });

  it('다시 맡으면 그때 떠 두고 적는다', async () => {
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failGet = 'UnknownError';
    await Store.load();
    idb.failGet = null;
    let owner = true;
    const saving = Store.save(at(110), 9_000, () => owner);
    owner = false;
    await saving;
    await settle();
    owner = true;
    expect(await Store.save(at(120), 9_500, () => owner)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(Store.tookAside()).toBe(true);
  });
});

describe('읽지 못한 채 갈라진 진행', () => {
  beforeEach(withIdb);

  it('IndexedDB를 읽지 못한 채 처음부터 다시 시작한 진행은, 다시 열었을 때 그 전부터 있던 더 뒤 순서의 사본에 밀리지 않는다', async () => {
    // 전에는 순서만 보아서 다시 열면 순서 30의 900초 진행이 골라졌다. 초기화가 되돌아가고,
    // 다음 자동 저장이 localStorage까지 덮어서 직전 진행에는 초기화하기 전의 100초만 남았다
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    expect(await Store.replace(at(100), at(0), 9_000, () => true)).toBe(true);
    await settle();
    expect([seqOf(rows.get(key)!), timeOf(rows.get(key))]).toEqual([6, 0]);
    expect(unseenOf(rows.get(key)!)).toEqual({ db: { seq: 4, savedAt: 1_000 } });
    expect(branchOf(rows.get(key)!)).not.toBeNull();
    expect(timeOf(rows.get(before))).toBe(100);
    expect(timeOf(idb.rows.get('main'))).toBe(900);

    // IndexedDB가 돌아온 뒤에 다시 연다. 초기화한 진행으로 들어간다
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 0 }, from: 'local', savedAt: 9_000 });
    expect(timeOf(idb.rows.get('main'))).toBe(900);
    expect(idb.rows.has('before')).toBe(false);

    // 자동 저장. 보지 못했던 900초의 진행을 떠 둔 뒤에 적는다
    expect(await Store.save(at(5), 10_000)).toBe('saved');
    await settle();
    expect(timeOf(rows.get(key))).toBe(5);
    expect(timeOf(idb.rows.get('main'))).toBe(5);
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(Store.tookAside()).toBe(true);
    expect(await Store.loadBefore()).toMatchObject({ state: { time: 900 } });

    // 그 뒤로는 여느 때와 같다. 다시 열어도 이어서 적고 더 떠 두지 않는다
    expect(await Store.save(at(10), 11_000)).toBe('saved');
    await settle();
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 10 } });
    expect(await Store.save(at(15), 12_000)).toBe('saved');
    await settle();
    expect(timeOf(idb.rows.get('main'))).toBe(15);
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(Store.tookAside()).toBe(false);
  });

  it('가져온 진행도 같다. 다시 열었을 때 가져온 것으로 들어간다', async () => {
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failGet = 'UnknownError';
    await Store.load();
    // 가져온 진행은 플레이 시간이 얼마든 될 수 있다
    expect(await Store.replace(at(100), at(4_000), 9_000, () => true)).toBe(true);
    await settle();
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 4_000 }, from: 'local' });
  });

  it('읽어 본 뒤에 같은 갈래에서 이어 적은 사본은 갈라진 것으로 보지 않는다', async () => {
    // 읽지 못한 채 localStorage에 적고, 곧 IndexedDB를 읽어 보고 이어 적었다. 그 뒤로 localStorage에만 적지 못했다.
    // 표식을 비운 글자로 바꿔 적지도 못해서 localStorage에 남은 옛 사본에는 '보지 못했다'가 적혀 있다.
    // IndexedDB의 사본은 그 줄기를 이은 더 나중의 것이다
    const same = serialize(at(100), 1_000, 4);
    rows.set(key, same);
    idb.rows.set('main', same);
    idb.failGet = 'UnknownError';
    await Store.load();
    expect(await Store.save(at(110), 2_000)).toBe('saved');
    await settle();
    idb.failGet = null;
    expect(await Store.save(at(120), 3_000)).toBe('saved');
    const writing = vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    await settle();
    expect(timeOf(idb.rows.get('main'))).toBe(120);
    expect(unseenOf(idb.rows.get('main')!)).toEqual({});
    expect(unseenOf(rows.get(key)!)).toEqual({ db: { seq: 4, savedAt: 1_000 } });
    expect(await Store.save(at(130), 4_000)).toBe('saved');
    expect(await Store.save(at(140), 5_000)).toBe('saved');
    await settle();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([120, 140]);
    expect(branchOf(idb.rows.get('main')!)).toBe(branchOf(rows.get(key)!));
    writing.mockRestore();

    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 140 }, from: 'db' });
    expect(await Store.save(at(150), 6_000)).toBe('saved');
    await settle();
    expect(timeOf(rows.get(key))).toBe(150);
    expect(idb.rows.has('before')).toBe(false);
    expect(rows.has(before)).toBe(false);
    expect(Store.tookAside()).toBe(false);
  });

  it('갈라진 진행으로 들어간 뒤에 localStorage에만 적지 못했으면, 다음에는 그 뒤에 이어 적은 IndexedDB의 사본으로 들어간다', async () => {
    // 둘 다 읽은 창은 고른 사본의 갈래를 잇는다. 새 갈래를 열면 localStorage에 남은 옛 사본이 다시 갈라진 것으로 보인다
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(900), 8_000, 30));
    idb.failGet = 'UnknownError';
    await Store.load();
    expect(await Store.replace(at(100), at(0), 9_000, () => true)).toBe(true);
    await settle();
    idb.failGet = null;
    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 0 }, from: 'local' });
    const writing = vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });
    expect(await Store.save(at(5), 10_000)).toBe('saved');
    expect(await Store.save(at(10), 11_000)).toBe('saved');
    await settle();
    writing.mockRestore();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([0, 10]);
    expect(timeOf(idb.rows.get('before'))).toBe(900);

    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 10 }, from: 'db' });
    expect(await Store.save(at(15), 12_000)).toBe('saved');
    await settle();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([15, 15]);
    // 더 떠 두지 않는다. 900초의 진행이 그대로 남아 있다
    expect(timeOf(idb.rows.get('before'))).toBe(900);
    expect(Store.tookAside()).toBe(false);
  });

  it('두 저장소가 서로를 보지 못한 채 갈라졌으면 나중에 적은 쪽으로 들어가고 다른 쪽을 떠 둔다', async () => {
    rows.set(key, serialize(at(100), 1_000, 4));
    idb.rows.set('main', serialize(at(200), 1_500, 9));
    // 첫 창은 IndexedDB를, 다음 창은 localStorage를 읽지 못했다
    idb.failGet = 'UnknownError';
    await Store.load();
    expect(await Store.save(at(110), 2_000)).toBe('saved');
    await settle();
    idb.failGet = null;
    await reopen();
    const reading = vi.spyOn(local, 'getItem').mockImplementation(() => { throw Error('읽기 실패'); });
    expect(await Store.load()).toMatchObject({ state: { time: 200 }, from: 'db' });
    expect(await Store.save(at(210), 3_000)).toBe('saved');
    await settle();
    reading.mockRestore();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([110, 210]);
    expect(branchOf(rows.get(key)!)).not.toBe(branchOf(idb.rows.get('main')!));

    await reopen();
    expect(await Store.load()).toMatchObject({ state: { time: 210 }, from: 'db' });
    expect(await Store.save(at(220), 4_000)).toBe('saved');
    await settle();
    expect(timeOf(rows.get(before))).toBe(110);
    expect(timeOf(rows.get(key))).toBe(220);
    expect(Store.tookAside()).toBe(true);
  });
});

describe('두 저장소에 다 적은 뒤의 사본', () => {
  beforeEach(withIdb);

  /** IndexedDB를 읽지 못한 채 시작했다가, 돌아온 뒤에 두 저장소에 110초의 진행을 적었다 */
  async function recoveredAndSynced(): Promise<void> {
    const same = serialize(at(100), 1_000, 4);
    rows.set(key, same);
    idb.rows.set('main', same);
    idb.failGet = 'UnknownError';
    expect(await Store.load()).toMatchObject({ state: { time: 100 }, from: 'local' });
    expect(await Store.save(at(105), 2_000)).toBe('saved');
    await settle();
    expect(unseenOf(rows.get(key)!)).toEqual({ db: { seq: 4, savedAt: 1_000 } });
    idb.failGet = null;
    expect(await Store.save(at(110), 3_000)).toBe('saved');
    await settle();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([110, 110]);
  }

  it('표식을 비우려고 기다리는 사이에 더 나중의 진행을 적었으면 그것을 옛 글자로 덮지 않는다', async () => {
    const same = serialize(at(100), 1_000, 4);
    rows.set(key, same);
    idb.rows.set('main', same);
    idb.failGet = 'UnknownError';
    await Store.load();
    idb.failGet = null;
    // 첫 저장이 IndexedDB를 다시 읽어 보는 사이에 다음 저장이 들어온다
    const first = Store.save(at(110), 2_000);
    const second = Store.save(at(120), 3_000);
    expect(await first).toBe('saved');
    expect(await second).toBe('saved');
    await settle();
    expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([120, 120]);
    expect(unseenOf(rows.get(key)!)).toEqual({});
    expect(rows.get(key)).toBe(idb.rows.get('main'));
  });

  it('두 저장소에 다 적히면 읽어 보지 못했다는 표식을 두 곳 모두에서 비운다', async () => {
    // 전에는 IndexedDB를 다시 읽어 보기 전에 글자를 만들어서, 읽어 보고 적은 사본에도 표식이 남았다
    await recoveredAndSynced();
    expect(unseenOf(rows.get(key)!)).toEqual({});
    expect(unseenOf(idb.rows.get('main')!)).toEqual({});
    expect(rows.get(key)).toBe(idb.rows.get('main'));
    // 갈래는 남는다. 그 뒤로 이어 적는 사본들이 물려받는다
    expect(branchOf(rows.get(key)!)).not.toBeNull();
  });

  for (const [name, resetAt] of [['', 4_000], [' 기기의 시계가 되돌아가 있었어도 같다', 2_500]] as const) {
    it(`그 뒤에 localStorage가 막힌 채 초기화한 진행은, 두 저장소가 돌아온 뒤에 다시 열어도 그대로다.${name}`, async () => {
      // 전에는 localStorage에 남은 110초의 사본에 'IndexedDB를 보지 못했다'는 낡은 표식이 있어서,
      // 다시 열면 그 사본이 갈라져 나온 나중의 진행으로 보였다
      await recoveredAndSynced();
      await reopen();
      const reading = vi.spyOn(local, 'getItem').mockImplementation(() => { throw Error('읽기 실패'); });
      const writing = vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('쓰기 실패'); });
      expect(await Store.load()).toMatchObject({ state: { time: 110 }, from: 'db' });
      expect(await Store.replace(at(110), at(0), resetAt, () => true)).toBe(true);
      await settle();
      expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main')), timeOf(idb.rows.get('before'))]).toEqual([110, 0, 110]);
      reading.mockRestore();
      writing.mockRestore();

      await reopen();
      expect(await Store.load()).toMatchObject({ state: { time: 0 }, from: 'db' });
      expect(await Store.save(at(5), resetAt + 1_000)).toBe('saved');
      await settle();
      expect([timeOf(rows.get(key)), timeOf(idb.rows.get('main'))]).toEqual([5, 5]);
      // localStorage에 남아 있던 110초는 초기화할 때 이미 알던 사본이다. 직전 진행에 그대로 있고 새로 떠 두지 않는다
      expect(timeOf(idb.rows.get('before'))).toBe(110);
      expect(rows.has(before)).toBe(false);
      expect(Store.tookAside()).toBe(false);
    });
  }
});
