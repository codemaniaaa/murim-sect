import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createState, seclude, type GameState } from './core/game';
import { savedAtOf } from './core/save';
import { FakeIdb } from './idb-double';
import { SaveKeeper } from './keeper';
import { Pace, awaySeconds } from './pace';
import type { SaveResult } from './storage';

const key = 'murim-sect-save';
const rows = new Map<string, string>();
const local = {
  getItem: (name: string) => rows.get(name) ?? null,
  setItem: (name: string, text: string) => { rows.set(name, text); },
  removeItem: (name: string) => { rows.delete(name); },
};
const at = (time: number): GameState => ({ ...createState(), time });
const own = () => true;
const MINUTE = 60_000;

let Store: typeof import('./storage');
let idb: FakeIdb;
/** 시험이 돌리는 벽시계 */
let clock = 0;

beforeEach(async () => {
  rows.clear();
  idb = new FakeIdb();
  clock = 1_800_000_000_000;
  vi.stubGlobal('window', { localStorage: local });
  vi.stubGlobal('indexedDB', idb.factory);
  vi.resetModules();
  Store = await import('./storage');
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

/** 창을 닫았다가 다시 열어 저장을 읽는다 */
async function reopen(): Promise<{ state: GameState; savedAt: number | null; keeper: SaveKeeper }> {
  vi.resetModules();
  Store = await import('./storage');
  const loaded = await Store.load();
  if (!loaded || 'problem' in loaded) throw new Error('읽을 저장이 없다');
  return { state: loaded.state, savedAt: loaded.savedAt, keeper: new SaveKeeper(Store.save, () => clock, loaded.savedAt ?? 0) };
}

async function settle(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

describe('저장하는 때', () => {
  it('미래의 시각에 저장한 뒤 시계가 돌아오면, 한 번 저장하고 5분 뒤에 열 때 그 5분만 받는다', async () => {
    const real = clock;
    await Store.load();
    // 기기의 시계가 하루 앞서 있을 때 저장하고 닫았다
    clock = real + 1440 * MINUTE;
    await new SaveKeeper(Store.save, () => clock).save(at(100), own);
    await settle();

    // 시계가 돌아온 뒤에 열었다. 저장한 때가 지금보다 나중이라 얼마나 비웠는지 알 수 없다
    clock = real;
    const first = await reopen();
    expect(awaySeconds(first.savedAt, clock)).toBe(0);
    // 한 번 저장한다. 전에는 앞선 저장보다 늦은 시각을 지어 적어서 미래의 시각이 그대로 남았다
    expect(await first.keeper.save(first.state, own)).toBeNull();
    await settle();
    expect(first.keeper.savedAt).toBe(real);
    expect(savedAtOf(rows.get(key)!)).toBe(real);
    expect(savedAtOf(idb.rows.get('main')!)).toBe(real);

    // 5분 닫았다가 다시 연다
    clock = real + 5 * MINUTE;
    const second = await reopen();
    expect(second.savedAt).toBe(real);
    expect(awaySeconds(second.savedAt, clock)).toBe(300);
    // 들어서면 그 5분이 한 번 정산된다. 앞섰던 하루는 받지 않는다
    const settled: number[] = [];
    new Pace(clock, second.savedAt).enter(() => clock, (away) => { settled.push(away); seclude(second.state, away); });
    expect(settled).toEqual([300]);
    expect(second.state.time).toBeCloseTo(100 + 300, 6);
  });

  it('시계를 되돌리면 저장한 때도 되돌린 시각을 따라간다', async () => {
    const write = vi.fn(async (): Promise<SaveResult> => 'saved');
    const keeper = new SaveKeeper(write, () => clock, clock + 90 * MINUTE);
    await keeper.save(at(1), own);
    expect(keeper.savedAt).toBe(clock);
    expect(write).toHaveBeenLastCalledWith(expect.anything(), clock, own);
  });

  it('늦게 풀린 앞의 저장이 더 나중의 때를 되돌리지 않는다', async () => {
    const pending: ((result: SaveResult) => void)[] = [];
    const keeper = new SaveKeeper(() => new Promise<SaveResult>((resolve) => pending.push(resolve)), () => clock);
    const early = keeper.save(at(1), own);
    clock += 10_000;
    const late = keeper.save(at(2), own);
    pending[1]('saved');
    await late;
    expect(keeper.savedAt).toBe(clock);
    pending[0]('saved');
    await early;
    expect(keeper.savedAt).toBe(clock);
  });

  it('적히지 않은 저장은 저장한 때를 옮기지 않는다', async () => {
    let result: SaveResult = 'failed';
    const keeper = new SaveKeeper(async () => result, () => clock, 500);
    for (result of ['failed', 'yielded', 'held'] as const) {
      await keeper.save(at(1), own);
      expect(keeper.savedAt).toBe(500);
    }
  });

  it('진행을 통째로 바꿔 적은 것도 저장한 때에 든다', () => {
    const keeper = new SaveKeeper(async () => 'saved', () => clock, 500);
    expect(keeper.replaced(clock)).toBeNull();
    expect(keeper.savedAt).toBe(clock);
  });
});

describe('저장 실패 알림', () => {
  /** localStorage에 적지 못하게 한다. 돌려준 것을 부르면 다시 적힌다 */
  const breakLocal = () => vi.spyOn(local, 'setItem').mockImplementation(() => { throw Error('용량 부족'); });

  it('두 곳 모두 적지 못하면 한 번만 알리고, 한 곳에라도 다시 적히면 표시를 거둔다', async () => {
    const start = clock;
    await Store.load();
    const keeper = new SaveKeeper(Store.save, () => clock);
    expect(await keeper.save(at(1), own)).toBeNull();
    await settle();
    expect(keeper.savedAt).toBe(start);

    // 두 저장소가 모두 막혔다
    breakLocal();
    idb.failWrite = true;
    clock = start + 10_000;
    expect(await keeper.save(at(2), own)).toBe('failing');
    expect(keeper.failing).toBe(true);
    // 마지막으로 적힌 때는 그대로다. 화면의 '마지막 저장 몇 초 전'이 여기서 나온다
    expect(keeper.savedAt).toBe(start);

    // 10초 뒤에 다시 해도 실패한다. 같은 말을 되풀이하지 않는다
    clock = start + 20_000;
    expect(await keeper.save(at(3), own)).toBeNull();
    expect(keeper.failing).toBe(true);
    expect(keeper.savedAt).toBe(start);
    expect(JSON.parse(rows.get(key)!).state.time).toBe(1);
    expect(JSON.parse(idb.rows.get('main')!).state.time).toBe(1);

    // IndexedDB만 돌아왔다. 한 곳에 적혔으니 표시를 거둔다
    idb.failWrite = false;
    clock = start + 30_000;
    expect(await keeper.save(at(4), own)).toBe('restored');
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(start + 30_000);
    expect(JSON.parse(idb.rows.get('main')!).state.time).toBe(4);

    // 그 뒤로는 조용하다. 다시 막히면 새로 한 번 알린다
    clock = start + 40_000;
    expect(await keeper.save(at(5), own)).toBeNull();
    idb.failWrite = true;
    clock = start + 50_000;
    expect(await keeper.save(at(6), own)).toBe('failing');
    expect(keeper.savedAt).toBe(start + 40_000);
  });

  it('localStorage에만 적혀도 저장된 것이다. 알리지 않는다', async () => {
    await Store.load();
    idb.failWrite = true;
    const keeper = new SaveKeeper(Store.save, () => clock);
    expect(await keeper.save(at(7), own)).toBeNull();
    await settle();
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(clock);
    expect(JSON.parse(rows.get(key)!).state.time).toBe(7);
    expect(idb.rows.has('main')).toBe(false);
  });

  it('IndexedDB에만 적혀도 저장된 것이다. 알리지 않는다', async () => {
    await Store.load();
    breakLocal();
    const keeper = new SaveKeeper(Store.save, () => clock);
    expect(await keeper.save(at(8), own)).toBeNull();
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(clock);
    expect(rows.has(key)).toBe(false);
    expect(JSON.parse(idb.rows.get('main')!).state.time).toBe(8);
  });

  it('다른 창에 진행을 넘겨서 적지 않은 것은 실패가 아니다', async () => {
    await Store.load();
    const keeper = new SaveKeeper(Store.save, () => clock, 500);
    expect(await keeper.save(at(9), () => false)).toBeNull();
    await settle();
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(500);
    expect(rows.size).toBe(0);
    expect(idb.rows.size).toBe(0);
  });

  it('IndexedDB에 적는 사이에 다른 창이 맡아도 실패라고 알리지 않는다', async () => {
    await Store.load();
    breakLocal();
    let owner = true;
    const keeper = new SaveKeeper(Store.save, () => clock, 500);
    const saving = keeper.save(at(10), () => owner);
    owner = false;
    expect(await saving).toBeNull();
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(500);
    expect(idb.rows.has('main')).toBe(false);
  });

  it('실패하던 중에 다른 창이 맡으면 그대로 조용히 물러난다', async () => {
    let result: SaveResult = 'failed';
    const keeper = new SaveKeeper(async () => result, () => clock);
    expect(await keeper.save(at(1), own)).toBe('failing');
    result = 'yielded';
    expect(await keeper.save(at(2), own)).toBeNull();
    expect(keeper.failing).toBe(true);
  });

  it('진행을 통째로 바꿔 적는 데 성공하면 실패 표시를 거둔다', async () => {
    const keeper = new SaveKeeper(async () => 'failed', () => clock);
    expect(await keeper.save(at(1), own)).toBe('failing');
    expect(keeper.replaced(clock + 1)).toBe('restored');
    expect(keeper.failing).toBe(false);
  });

  it('늦게 풀린 앞의 실패가 그 뒤의 성공을 뒤집지 않는다', async () => {
    const pending: ((result: SaveResult) => void)[] = [];
    const keeper = new SaveKeeper(() => new Promise<SaveResult>((resolve) => pending.push(resolve)), () => clock);
    const early = keeper.save(at(1), own);
    const late = keeper.save(at(2), own);
    pending[1]('saved');
    expect(await late).toBeNull();
    pending[0]('failed');
    expect(await early).toBeNull();
    expect(keeper.failing).toBe(false);
  });

  it('덮으면 안 되는 사본 때문에 멈춘 것은 한 번만 알린다', async () => {
    const keeper = new SaveKeeper(async () => 'held', () => clock, 500);
    expect(await keeper.save(at(1), own)).toBe('held');
    expect(await keeper.save(at(2), own)).toBeNull();
    expect(keeper.failing).toBe(false);
    expect(keeper.savedAt).toBe(500);
  });
});

describe('자리를 비운 시간', () => {
  it('저장한 때를 모르면 0이다', () => {
    expect(awaySeconds(null, 5_000)).toBe(0);
    expect(awaySeconds(0, 5_000)).toBe(0);
  });

  it('저장한 때부터 지금까지를 초로 돌려준다', () => {
    expect(awaySeconds(1_000, 60_000)).toBe(59);
  });

  it('저장한 때가 지금보다 나중이면 0이다. 음수를 돌려주지 않는다', () => {
    expect(awaySeconds(60_000, 1_000)).toBe(0);
  });
});
