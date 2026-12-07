import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createState, type GameState } from './core/game';
import { savedAtOf, seqOf, serialize } from './core/save';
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
