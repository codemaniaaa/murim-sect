import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createState } from './core/game';
import { serialize } from './core/save';
import { load, loadBefore, replace, save } from './storage';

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

beforeEach(() => {
  rows.clear();
  vi.stubGlobal('window', { localStorage: local });
  vi.stubGlobal('indexedDB', undefined);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('빈 저장소, 일시 읽기 오류, 다른 판, 손상된 사본을 구별한다', async () => {
  expect(await load()).toBeNull();
  vi.spyOn(local, 'getItem').mockImplementationOnce(() => { throw Error('읽기 실패'); });
  expect(await load()).toEqual({ problem: 'read' });
  rows.set(key, JSON.stringify({ app: 'murim-sect', version: 4 }));
  expect(await load()).toEqual({ problem: 'version' });
  rows.set(key, JSON.stringify({ version: 3, state: {} }));
  expect(await load()).toEqual({ problem: 'invalid' });
});

it('localStorage만 있어도 초기화한 뒤 직전 진행을 읽는다', async () => {
  expect(await save(previous, 10)).toBe(true);
  expect(await replace(previous, next, 20, () => true)).toBe(true);
  expect(await loadBefore()).toMatchObject({ state: { time: 200 }, savedAt: 20 });
  expect(await load()).toMatchObject({ state: { time: 0 }, savedAt: 20 });
});

it.each([before, key])('%s 쓰기가 실패하면 기존 두 사본이 남는다', async (failed) => {
  rows.set(key, serialize(previous, 10));
  rows.set(before, serialize(next, 5));
  const original = new Map(rows);
  vi.spyOn(local, 'setItem').mockImplementation((name, text) => {
    if (name === failed) throw Error('용량 부족');
    rows.set(name, text);
  });
  expect(await replace(previous, next, 20, () => true)).toBe(false);
  expect(rows).toEqual(original);
});

it('비동기 저장을 기다리는 사이 다른 탭이 맡으면 어느 사본도 쓰지 않는다', async () => {
  let owner = true;
  const writing = replace(previous, next, 20, () => owner);
  owner = false;
  expect(await writing).toBe(false);
  expect(rows.size).toBe(0);
});
