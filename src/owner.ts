/**
 * 이 진행을 지금 어느 창이 맡고 있는가.
 * 같은 게임을 두 창에서 함께 돌리면 저장이 서로를 덮는다. 뒤에 열려 있던 창이 낡은 진행을 적어서 새 진행이 사라진다.
 * 그래서 창마다 이름을 하나 짓고, 마지막으로 연 창의 이름을 저장소에 적어 둔다.
 * 제 이름이 적혀 있지 않은 창은 저장하지 않고 멈춘다.
 */
import { storageKey } from './storage-key';

const OWNER_KEY = storageKey('owner');

/** 저장소에서 쓰는 것만 골라 적었다. 시험에서는 흉내 낸 것을 넣는다 */
export interface OwnerStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** 창의 이름. 열 때마다 새로 짓는다 */
export function newOwnerId(now = Date.now(), roll = Math.random()): string {
  return `${now.toString(36)}-${Math.floor(roll * 36 ** 6).toString(36)}`;
}

/** 이 창이 진행을 맡는다고 적는다. 저장소를 쓸 수 없으면 false */
export function claim(store: OwnerStore, id: string): boolean {
  try {
    store.setItem(OWNER_KEY, id);
    return true;
  } catch {
    return false;
  }
}

/**
 * 이 창이 진행을 맡는다고 적고, 앞으로 맡고 있는지 견줄 저장소를 돌려준다.
 * 적지 못했으면(저장소가 가득 찼다) null이다. 그때 견주면 지난번 창의 이름이 남아 있어서 혼자 연 창도 물러나고,
 * 그 뒤로는 IndexedDB에도 저장하지 못한다. 두 창을 가려내지 못하는 편이 저장을 잃는 것보다 낫다.
 */
export function takeOwnership(store: OwnerStore | null, id: string): OwnerStore | null {
  return store && claim(store, id) ? store : null;
}

/**
 * 이 창이 아직 진행을 맡고 있는가.
 * 적힌 이름이 없거나(저장소를 비웠다) 읽을 수 없으면 맡고 있는 것으로 본다. 막을 근거가 없을 때는 저장을 잇는 쪽이 낫다.
 */
export function owns(store: OwnerStore, id: string): boolean {
  try {
    const now = store.getItem(OWNER_KEY);
    return now === null || now === id;
  } catch {
    return true;
  }
}

/** 브라우저의 저장소. 쓸 수 없는 환경이면 null */
export function browserStore(): OwnerStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 다른 창이 진행을 맡으면 알려 준다. 저장할 때를 기다리지 않고 바로 멈추려는 것이다 */
export function watchOwner(id: string, onLost: () => void): void {
  window.addEventListener('storage', (e) => {
    if (e.key === OWNER_KEY && e.newValue !== null && e.newValue !== id) onLost();
  });
}
