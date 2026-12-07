/**
 * 시험에서 쓰는 IndexedDB의 대역. 저장소(src/storage.ts)가 쓰는 만큼만 흉내 낸다.
 * 열기, 저장 칸 하나, get과 put, 트랜잭션이 끝맺거나 버려지는 것까지다.
 * 열기 실패와 읽기 실패, 쓰기 실패, 끊긴 연결을 시험이 마음대로 일으킨다.
 * 실제 IndexedDB처럼 요청은 곧바로 끝나지 않고 다음 차례에 차례대로 끝난다.
 */

type Listener = (() => void) | null;

interface FakeRequest {
  result: unknown;
  error: unknown;
  onsuccess: Listener;
  onerror: Listener;
}

class FakeTransaction {
  oncomplete: Listener = null;
  onabort: Listener = null;
  error: unknown = null;
  /** 끝맺기 전에는 저장 칸에 닿지 않는다. 버려지면 사라진다 */
  private staged = new Map<string, string>();
  private pending = 0;
  private done = false;

  constructor(
    private owner: FakeIdb,
    private mode: IDBTransactionMode,
  ) {}

  objectStore(): { get(key: string): FakeRequest; put(value: string, key: string): FakeRequest } {
    return {
      get: (key) =>
        this.request(() => {
          if (this.owner.failGet) throw new DOMException('시험 읽기 실패', this.owner.failGet);
          if (this.owner.failGetKey === key) throw new DOMException('시험 읽기 실패', 'UnknownError');
          return this.staged.get(key) ?? this.owner.rows.get(key);
        }),
      put: (value, key) =>
        this.request(() => {
          if (this.mode !== 'readwrite') throw new DOMException('읽기 전용이다', 'ReadOnlyError');
          this.staged.set(key, value);
          return key;
        }),
    };
  }

  abort(): void {
    if (this.done) return;
    this.done = true;
    this.staged.clear();
    queueMicrotask(() => this.onabort?.());
  }

  private request(run: () => unknown): FakeRequest {
    const request: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null };
    this.pending++;
    queueMicrotask(() => {
      if (this.done) return;
      try {
        request.result = run();
      } catch (error) {
        // 받아 주지 않은 요청의 오류는 트랜잭션을 버린다
        request.error = error;
        this.error = error;
        request.onerror?.();
        this.abort();
        return;
      }
      request.onsuccess?.();
      this.pending--;
      if (this.pending === 0 && !this.done) this.finish();
    });
    return request;
  }

  private finish(): void {
    if (this.owner.failWrite && this.staged.size > 0) {
      this.error = new DOMException('시험 쓰기 실패', 'QuotaExceededError');
      this.abort();
      return;
    }
    this.done = true;
    for (const [key, value] of this.staged) this.owner.rows.set(key, value);
    queueMicrotask(() => this.oncomplete?.());
  }
}

class FakeHandle {
  closed = false;
  onversionchange: Listener = null;
  onclose: Listener = null;
  readonly objectStoreNames = { contains: (name: string) => this.owner.stores.has(name) };

  constructor(private owner: FakeIdb) {}

  createObjectStore(name: string): void {
    this.owner.stores.add(name);
  }

  close(): void {
    this.closed = true;
  }

  transaction(_store: string, mode: IDBTransactionMode = 'readonly'): FakeTransaction {
    // 닫힌 연결은 트랜잭션을 열 때에야 드러난다
    if (this.closed) throw new DOMException('연결이 닫혔다', 'InvalidStateError');
    return new FakeTransaction(this.owner, mode);
  }
}

export class FakeIdb {
  /** 저장 칸의 내용. 시험이 직접 채우고 들여다본다 */
  readonly rows = new Map<string, string>();
  readonly stores = new Set<string>();
  /** 연결을 연 횟수. 다시 연결했는지 볼 때 쓴다 */
  opens = 0;
  /** 이 이름의 오류로 열기가 실패한다 */
  failOpen: string | null = null;
  /** 이 이름의 오류로 읽기가 실패한다 */
  failGet: string | null = null;
  /** 이 열쇠의 읽기만 실패한다 */
  failGetKey: string | null = null;
  /** 쓰기 트랜잭션이 끝맺지 못하고 버려진다 */
  failWrite = false;
  private handles: FakeHandle[] = [];

  /** indexedDB 자리에 넣을 것 */
  get factory(): IDBFactory {
    return { open: () => this.open() } as unknown as IDBFactory;
  }

  /**
   * 브라우저가 연결을 끊은 것처럼 한다(저장소 정리, 절전).
   * notify가 참이면 끊겼다고 알리고(onclose), 거짓이면 닫힌 줄 모르는 연결이 남는다
   */
  drop(notify: boolean): void {
    for (const handle of this.handles.splice(0)) {
      handle.closed = true;
      if (notify) handle.onclose?.();
    }
  }

  private open(): unknown {
    const request = {
      result: undefined as FakeHandle | undefined,
      error: null as unknown,
      onupgradeneeded: null as Listener,
      onsuccess: null as Listener,
      onerror: null as Listener,
      onblocked: null as Listener,
    };
    this.opens++;
    queueMicrotask(() => {
      if (this.failOpen) {
        request.error = new DOMException('시험 열기 실패', this.failOpen);
        request.onerror?.();
        return;
      }
      const handle = new FakeHandle(this);
      this.handles.push(handle);
      request.result = handle;
      if (this.stores.size === 0) request.onupgradeneeded?.();
      request.onsuccess?.();
    });
    return request;
  }
}
