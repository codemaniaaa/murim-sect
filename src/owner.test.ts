import { describe, expect, it } from 'vitest';
import { claim, newOwnerId, owns, type OwnerStore } from './owner';

function fakeStore(): OwnerStore & { clear(): void } {
  const kept = new Map<string, string>();
  return {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    clear: () => kept.clear(),
  };
}

describe('진행을 맡은 창', () => {
  it('마지막으로 연 창이 맡는다', () => {
    const store = fakeStore();
    claim(store, 'first');
    expect(owns(store, 'first')).toBe(true);
    // 다른 창을 열면 앞의 창은 물러난다
    claim(store, 'second');
    expect(owns(store, 'first')).toBe(false);
    expect(owns(store, 'second')).toBe(true);
    // 앞의 창에서 다시 읽으면(새 이름으로) 도로 맡는다
    claim(store, 'first-again');
    expect(owns(store, 'second')).toBe(false);
    expect(owns(store, 'first-again')).toBe(true);
  });

  it('적힌 이름이 없으면 맡고 있는 것으로 본다', () => {
    const store = fakeStore();
    expect(owns(store, 'only')).toBe(true);
    claim(store, 'only');
    store.clear();
    expect(owns(store, 'only')).toBe(true);
  });

  it('저장소를 쓸 수 없으면 막지 않는다', () => {
    const broken: OwnerStore = {
      getItem: () => {
        throw new Error('막혔다');
      },
      setItem: () => {
        throw new Error('막혔다');
      },
    };
    expect(claim(broken, 'a')).toBe(false);
    expect(owns(broken, 'a')).toBe(true);
  });

  it('창의 이름은 열 때마다 다르다', () => {
    expect(newOwnerId(1000, 0.1)).not.toBe(newOwnerId(1000, 0.2));
    expect(newOwnerId(1000, 0.1)).not.toBe(newOwnerId(2000, 0.1));
    expect(newOwnerId()).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
  });
});
