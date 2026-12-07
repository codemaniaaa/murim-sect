import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import manifest from './sfx.json';
import { PATCHES } from './sfx-names';
import { Sound, soundsFor } from './sound';

const state = { peak: 10 };
const patches = (e: Parameters<typeof soundsFor>[0]) => soundsFor(e, state).map((s) => s.patch);

describe('사건마다 나는 소리', () => {
  it('큰 징은 환골탈태와 천하제일에만 울린다', () => {
    expect(patches({ type: 'rebirth', gained: 1, bone: 1, count: 1 })).toEqual(['bigGong']);
    expect(patches({ type: 'summit', time: 0 })).toEqual(['bigGong']);
  });

  it('천겁은 벼락이다', () => {
    expect(patches({ type: 'tribulation', gained: 1, sbone: 1, count: 1 })).toEqual(['thunder']);
  });

  it('등선할 때와 선계의 문이 열릴 때는 차오르는 울림이다', () => {
    expect(patches({ type: 'ascend', root: 14 })).toEqual(['ascend']);
    expect(patches({ type: 'trueSummit', time: 0 })).toEqual(['ascend']);
  });

  it('병기, 법보, 호심경을 벼리면 망치 소리가 난다', () => {
    expect(patches({ type: 'forge', weapon: 1 })).toEqual(['forge']);
    expect(patches({ type: 'artifact', artifact: 1 })).toEqual(['forge']);
    expect(patches({ type: 'guard' })).toEqual(['forge']);
  });

  it('얻는 것은 풍경이다', () => {
    expect(patches({ type: 'relic', relic: 1 })).toEqual(['bell']);
  });

  it('징은 올라 본 가장 높은 경지에 닿을 때만 친다', () => {
    expect(soundsFor({ type: 'breakthrough', stage: 10 } as Parameters<typeof soundsFor>[0], state).map((s) => s.patch)).toEqual(['gong']);
    expect(soundsFor({ type: 'breakthrough', stage: 4 } as Parameters<typeof soundsFor>[0], state)).toEqual([]);
  });

  it("큰 일의 소리는 '큰 순간만'에서도 난다", () => {
    for (const e of [
      { type: 'tribulation', gained: 1, sbone: 1, count: 1 },
      { type: 'ascend', root: 1 },
      { type: 'guard' },
    ] as Parameters<typeof soundsFor>[0][]) {
      for (const sound of soundsFor(e, state)) expect(sound.need).toBe(1);
    }
  });
});

describe('효과음 파일', () => {
  it('적어 둔 파일이 모두 있다', () => {
    const files: Record<string, string[] | undefined> = manifest.files;
    for (const patch of PATCHES) for (const file of files[patch] ?? []) expect(existsSync(`public/assets/sfx/${file}`), file).toBe(true);
  });

  it('검이 닿는 소리는 세 벌이다', () => {
    expect(manifest.files.hit).toHaveLength(3);
  });
});

type Listener = () => void;

interface FakeAudioParam {
  value: number;
  setValueAtTime: ReturnType<typeof vi.fn>;
  exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
  linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  setTargetAtTime: ReturnType<typeof vi.fn>;
  cancelScheduledValues: ReturnType<typeof vi.fn>;
  setValueCurveAtTime: ReturnType<typeof vi.fn>;
}

function makeParam(initial = 0): FakeAudioParam {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
    setValueCurveAtTime: vi.fn(),
  };
}

interface FakeGainNode {
  gain: FakeAudioParam;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

interface FakeBufferSource {
  buffer: unknown;
  playbackRate: FakeAudioParam;
  onended: (() => void) | null;
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
}

interface Deferred {
  promise: Promise<void>;
  resolve: () => void;
  reject: (err?: unknown) => void;
}

function deferred(): Deferred {
  let resolve!: () => void;
  let reject!: (err?: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 6; i++) await Promise.resolve();
}

function setupSoundEnv(options: { storage?: Record<string, string>; decodeOk?: boolean } = {}) {
  const store = new Map<string, string>(Object.entries(options.storage ?? {}));
  const winListeners = new Map<string, Set<Listener>>();
  const docListeners = new Map<string, Set<Listener>>();
  const removedWin: string[] = [];
  let visibilityState: DocumentVisibilityState = 'visible';

  const oscillators: { from: number; started: number[] }[] = [];
  const bufferSources: { source: FakeBufferSource; amp: FakeGainNode | null }[] = [];
  const resumeQueue: Deferred[] = [];
  let ctxInstance: FakeAudioContext | null = null;

  class FakeAudioContext {
    state: AudioContextState = 'suspended';
    currentTime = 1;
    sampleRate = 48_000;
    destination = {};
    private readonly listeners = new Map<string, Set<Listener>>();
    resume = vi.fn(() => {
      const d = deferred();
      resumeQueue.push(d);
      return d.promise;
    });

    constructor() {
      ctxInstance = this;
    }

    addEventListener(type: string, fn: Listener): void {
      const set = this.listeners.get(type) ?? new Set();
      set.add(fn);
      this.listeners.set(type, set);
    }

    emit(type: string): void {
      for (const fn of this.listeners.get(type) ?? []) fn();
    }

    createDynamicsCompressor() {
      const node = {
        threshold: makeParam(-14),
        ratio: makeParam(6),
        connect: vi.fn((dest: unknown) => dest),
      };
      return node;
    }

    createGain(): FakeGainNode {
      const node: FakeGainNode = {
        gain: makeParam(1),
        connect: vi.fn((dest: unknown) => dest),
        disconnect: vi.fn(),
      };
      return node;
    }

    createConvolver() {
      return {
        buffer: null as unknown,
        connect: vi.fn((dest: unknown) => dest),
      };
    }

    createBuffer(channels: number, length: number, sampleRate: number) {
      const channelData = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        duration: length / sampleRate,
        getChannelData: (ch: number) => channelData[ch],
      };
    }

    createOscillator() {
      const record = { from: 0, started: [] as number[] };
      oscillators.push(record);
      const freq = makeParam(440);
      freq.setValueAtTime.mockImplementation((v: number) => {
        record.from = v;
      });
      return {
        type: 'sine' as OscillatorType,
        frequency: freq,
        connect: vi.fn((dest: unknown) => dest),
        start: vi.fn((at: number) => record.started.push(at)),
        stop: vi.fn(),
      };
    }

    createBiquadFilter() {
      return {
        type: 'lowpass' as BiquadFilterType,
        Q: makeParam(1),
        frequency: makeParam(1000),
        connect: vi.fn((dest: unknown) => dest),
      };
    }

    createBufferSource(): FakeBufferSource {
      const entry: { source: FakeBufferSource; amp: FakeGainNode | null } = { source: null!, amp: null };
      const src: FakeBufferSource = {
        buffer: null,
        playbackRate: makeParam(1),
        onended: null,
        connect: vi.fn((dest: FakeGainNode) => {
          if (dest && 'disconnect' in dest && 'gain' in dest) entry.amp = dest;
          return dest;
        }),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        addEventListener: vi.fn(),
      };
      entry.source = src;
      bufferSources.push(entry);
      return src;
    }

    decodeAudioData = vi.fn(async () => ({ duration: 0.4 }));
  }

  const fakeWindow = {
    AudioContext: FakeAudioContext,
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
    addEventListener: vi.fn((type: string, fn: Listener) => {
      const set = winListeners.get(type) ?? new Set();
      set.add(fn);
      winListeners.set(type, set);
    }),
    removeEventListener: vi.fn((type: string, fn: Listener) => {
      removedWin.push(type);
      winListeners.get(type)?.delete(fn);
    }),
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  };

  const fakeDocument = {
    get visibilityState(): DocumentVisibilityState {
      return visibilityState;
    },
    addEventListener: vi.fn((type: string, fn: Listener) => {
      const set = docListeners.get(type) ?? new Set();
      set.add(fn);
      docListeners.set(type, set);
    }),
  };

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: Boolean(options.decodeOk),
      arrayBuffer: async () => new ArrayBuffer(8),
    })),
  );

  return {
    get ctx() {
      return ctxInstance;
    },
    oscillators,
    bufferSources,
    resumeQueue,
    removedWin,
    winListeners,
    fireWindow(type: string) {
      for (const fn of [...(winListeners.get(type) ?? [])]) fn();
    },
    setVisibility(next: DocumentVisibilityState) {
      visibilityState = next;
      for (const fn of [...(docListeners.get('visibilitychange') ?? [])]) fn();
    },
    async resolveResume(index = 0) {
      const ctx = ctxInstance!;
      ctx.state = 'running';
      ctx.emit('statechange');
      resumeQueue[index].resolve();
      await flushMicrotasks();
    },
  };
}

describe('첫 조작음과 깨우기/정리', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('타이틀 첫 Enter(keydown) 직후 resume() 완료 전 play(pluck)이 1회 재생되고 깨우기 리스너가 정리된다', async () => {
    const env = setupSoundEnv();
    const sound = new Sound();

    env.fireWindow('keydown');
    expect(env.ctx).not.toBeNull();
    expect(env.ctx!.state).toBe('suspended');

    // resume()가 끝나기 전에 타이틀 진입 현 소리가 호출된다
    sound.play('pluck');
    expect(env.oscillators).toHaveLength(0);

    await env.resolveResume(0);

    // pluck 합성음(현 3음: 293.7, 587.3, 440, 587.3)이 정확히 1회만 울린다
    expect(env.oscillators.map((o) => o.from)).toEqual([293.7, 587.3, 440, 587.3]);

    // statechange가 다시 와도 중복 재생되지 않는다
    env.ctx!.emit('statechange');
    await flushMicrotasks();
    expect(env.oscillators).toHaveLength(4);

    // running이 된 뒤 초기 pointerdown/keydown 깨우기 리스너는 해제된다
    expect(env.winListeners.get('pointerdown')?.size ?? 0).toBe(0);
    expect(env.winListeners.get('keydown')?.size ?? 0).toBe(0);
    const resumeCalls = env.ctx!.resume.mock.calls.length;
    env.fireWindow('pointerdown');
    env.fireWindow('keydown');
    expect(env.ctx!.resume).toHaveBeenCalledTimes(resumeCalls);
  });

  it('음소거 해제와 효과음 켜기 직후 resume() 완료 전 호출된 방울 소리가 각각 1회 정상 재생된다', async () => {
    // 음소거 상태에서 해제
    const env1 = setupSoundEnv({ storage: { 'murim-sect-mute': '1' } });
    const sound1 = new Sound();
    sound1.setMuted(false);
    expect(env1.oscillators).toHaveLength(0);
    await env1.resolveResume(0);
    // bell 합성음(3개 배음) 1회
    expect(env1.oscillators.map((o) => o.from)).toEqual([1244.5, 1866.7, 3434.8]);

    vi.unstubAllGlobals();

    // 효과음 끔 상태에서 켬
    const env2 = setupSoundEnv({ storage: { 'murim-sect-sound': '0', 'murim-sect-sound-moments': '1' } });
    const sound2 = new Sound();
    sound2.setEffects({ on: true, moments: true });
    expect(env2.oscillators).toHaveLength(0);
    await env2.resolveResume(0);
    expect(env2.oscillators.map((o) => o.from)).toEqual([1244.5, 1866.7, 3434.8]);
  });

  it('숨김 또는 음소거 중 밀린 효과음이 복귀나 해제 때 쏟아지지 않는다', async () => {
    // 1) 대기 중 탭이 숨겨지면 대기 소리가 버려져 복귀 후에도 쏟아지지 않는다
    const env1 = setupSoundEnv();
    const sound1 = new Sound();
    env1.fireWindow('keydown');
    sound1.play('pluck');
    env1.setVisibility('hidden');
    sound1.play('bell');
    sound1.play('gong');
    env1.setVisibility('visible');
    await env1.resolveResume(0);
    expect(env1.oscillators).toHaveLength(0);

    vi.unstubAllGlobals();

    // 2) resume() 완료 전에 음소거되면 대기 중이던 방울 소리가 나지 않는다
    const env2 = setupSoundEnv({ storage: { 'murim-sect-mute': '1' } });
    const sound2 = new Sound();
    sound2.setMuted(false);
    sound2.setMuted(true);
    await env2.resolveResume(0);
    expect(env2.oscillators).toHaveLength(0);

    vi.unstubAllGlobals();

    // 3) resume() 대기 중 여러 소리가 몰려도 겹쳐 쏟아지지 않고 첫 조작음(need 1) 1건만 난다
    const env3 = setupSoundEnv({ storage: { 'murim-sect-sound': '2' } });
    const sound3 = new Sound();
    env3.fireWindow('keydown');
    sound3.play('pluck', 1);
    sound3.hit();
    sound3.tap();
    sound3.play('pluck', 1);
    await env3.resolveResume(0);
    expect(env3.oscillators.map((o) => o.from)).toEqual([293.7, 587.3, 440, 587.3]);

    vi.unstubAllGlobals();

    // 4) resume() 완료 전에 효과음 단계가 내려가면 더 높은 단계(need 2) 대기 소리는 버려진다
    const env4 = setupSoundEnv({ storage: { 'murim-sect-sound': '2' } });
    const sound4 = new Sound();
    env4.fireWindow('keydown');
    sound4.tap();
    sound4.setEffects({ on: true, moments: true });
    await env4.resolveResume(0);
    expect(env4.oscillators).toHaveLength(0);
  });

  it('파일 재생 경로에서 source.onended 시 amp.disconnect()로 정리된다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume(0);
    await flushMicrotasks();

    expect(sound.loaded()).toContain('bell');
    const before = env.bufferSources.length;
    sound.play('bell');
    expect(env.bufferSources.length).toBe(before + 1);

    const played = env.bufferSources[env.bufferSources.length - 1];
    expect(played.amp).not.toBeNull();
    expect(played.amp!.disconnect).not.toHaveBeenCalled();
    expect(played.source.onended).toBeTypeOf('function');
    played.source.onended!();
    expect(played.amp!.disconnect).toHaveBeenCalledTimes(1);
  });

  it('resume()이 거절되면 대기하던 소리가 남아 있다가 나중 조작에 뒤늦게 울리지 않는다', async () => {
    const env = setupSoundEnv();
    const sound = new Sound();
    env.fireWindow('keydown');
    sound.play('pluck');

    // 첫 resume()이 자동재생 정책 등으로 실패
    env.resumeQueue[0].reject(new Error('blocked'));
    await flushMicrotasks();
    expect(env.oscillators).toHaveLength(0);

    // 이후 별도 조작으로 AudioContext가 열려도 이전의 밀린 pluck은 나지 않는다
    env.fireWindow('pointerdown');
    await env.resolveResume(1);
    expect(env.oscillators).toHaveLength(0);
  });
});
