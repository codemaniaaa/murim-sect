import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import manifest from './sfx.json';
import { HIDE_SECONDS } from './music';
import { PATCHES } from './sfx-names';
import { Sound, soundsFor } from './sound';
import { audition, cueFor, duelCards, FINISHER_CROSS, FINISHER_MS, score } from './resonance';
import { glintFrame } from './stage/resonance';
import { MOMENT_TIMING } from './timing';
import { createState, type GameEvent } from './core/game';

const state = { peak: 10 };
const patches = (e: Parameters<typeof soundsFor>[0]) => soundsFor(e, state).map((s) => s.patch);

describe('사건마다 나는 소리', () => {
  it('큰 징은 환골탈태와 천하제일에만 울린다', () => {
    expect(patches({ type: 'rebirth', gained: 1, bone: 1, count: 1 })).toEqual(['bigGong']);
    expect(patches({ type: 'summit', time: 0 })).toEqual(['bigGong']);
  });

  it('천겁과 인뢰 세례는 벼락이다', () => {
    expect(patches({ type: 'tribulation', gained: 1, sbone: 1, count: 1 })).toEqual(['thunder']);
    expect(patches({ type: 'lightningTemper', index: 0 })).toEqual(['thunder']);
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

  it('비무의 여섯 동작에는 서로 다른 미리 듣기 그림이 있다', () => {
    const files = new Set(Object.values(duelCards).map(card => card.file));
    expect(files.size).toBe(6);
    for (const file of files) expect(existsSync(`public/assets/${file}`), file).toBe(true);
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

/** 음악 한 곡의 대역. play()가 풀리면 나고, pause()를 부르면 멎는다 */
class FakeAudio {
  preload = '';
  currentTime = 0;
  duration = 120;
  paused = true;
  play = vi.fn(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  removeAttribute = vi.fn();
  addEventListener = vi.fn();

  constructor(readonly src: string) {}
}

function setupSoundEnv(options: { storage?: Record<string, string>; decodeOk?: boolean } = {}) {
  const store = new Map<string, string>(Object.entries(options.storage ?? {}));
  const winListeners = new Map<string, Set<Listener>>();
  const docListeners = new Map<string, Set<Listener>>();
  const removedWin: string[] = [];
  let visibilityState: DocumentVisibilityState = 'visible';

  const oscillators: { from: number; started: number[] }[] = [];
  const gains: FakeGainNode[] = [];
  /** 음악이 틀려고 만든 곡. 받아 가며 트는 곡이라 Audio 요소로 난다 */
  const audios: FakeAudio[] = [];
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
      gains.push(node);
      return node;
    }

    createMediaElementSource() {
      return { connect: vi.fn((dest: unknown) => dest) };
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

  class TrackedAudio extends FakeAudio {
    constructor(src: string) {
      super(src);
      audios.push(this);
    }
  }

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', fakeDocument);
  vi.stubGlobal('Audio', TrackedAudio);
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
    gains,
    audios,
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

  const win = { type: 'duelEnd', foe: 95, won: true, repeat: false, reason: 'win', fame: 1, firstVictory: true } as const;
  it('최고 경지의 새 이름에 맞춰 징을 예약하고 같은 틱의 개방·업적 소리는 합친다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const s = createState();
    s.peak = 6;
    const n = env.bufferSources.length;
    sound.onEvents([{ type: 'breakthrough', stage: 5 }], s);
    expect(env.oscillators).toHaveLength(0);
    sound.onEvents([{ type: 'breakthrough', stage: 6 }, { type: 'achievement', id: 'first-break' }], s);
    expect(env.bufferSources.slice(n)).toHaveLength(1);
    expect(env.bufferSources[n].source.start).toHaveBeenCalledWith(1.005 + MOMENT_TIMING.major.stampAt / 1000);
    expect(env.oscillators[0].started).toEqual([1.005]);
    const voices = env.oscillators.length;
    sound.onEvents([{ type: 'breakthrough', stage: 6 }], s);
    expect(env.oscillators).toHaveLength(voices);
    expect(score('minor', true).delay).toBe(0);
    expect(score('major', true).delay).toBe(0);
    expect(score('minor', false).delay).toBe(MOMENT_TIMING.minor.stampAt / 1000);
  });

  it('일반 승리와 강타는 효과음 전체에서만 울리며 반복전에는 승리음을 더하지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const event = { ...win, firstVictory: undefined };
    const state = createState();
    sound.onEvents([event], state);
    sound.hit('sword', true);
    expect(env.oscillators).toHaveLength(0);
    sound.setEffects({ on: true, moments: false });
    sound.onEvents([{ ...event, repeat: true }], state);
    expect(env.oscillators).toHaveLength(0);
    sound.hit('sword', true);
    expect(env.oscillators).toHaveLength(5);
    sound.hit('sword', true);
    expect(env.oscillators).toHaveLength(5);
    sound.onEvents([event], state);
    expect(env.oscillators.length).toBeGreaterThan(5);
  });

  it('미리 듣기와 실제 공방에 같은 음을 쓰고 미리 듣기가 비무의 첫 타격을 가로막지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true, storage: { 'murim-sect-sound': '2' } });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const voices = () => [env.bufferSources.length, ...env.oscillators.map(o => o.from)];
    const notes = new Set<string>();
    for (const cue of ['sword', 'palm', 'qi', 'evade', 'counter'] as const) {
      env.ctx!.currentTime += .2;
      env.bufferSources.length = env.oscillators.length = 0;
      expect(sound.preview(cue)).toBe(true);
      const preview = voices();
      expect(preview[0]).toBeGreaterThan(0);
      notes.add(JSON.stringify(preview));
      env.bufferSources.length = env.oscillators.length = 0;
      sound.hit(cue);
      expect(voices()).toEqual(preview);
    }
    expect(notes.size).toBe(5);
  });

  it('겹친 회피는 한 번만 들리고 곧바로 이어지는 반격은 들린다. 반복전은 녹음 한 번으로 끝난다', async () => {
    const env = setupSoundEnv({ decodeOk: true, storage: { 'murim-sect-sound': '2' } });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    sound.hit('evade');
    const wind = env.bufferSources.length;
    expect(wind).toBeGreaterThan(0);
    sound.hit('evade');
    expect(env.bufferSources).toHaveLength(wind);
    env.ctx!.currentTime += .04;
    sound.hit('counter');
    const count = env.oscillators.length;
    expect(count).toBeGreaterThan(0);
    env.ctx!.currentTime += .1;
    sound.hit('palm');
    expect(env.oscillators).toHaveLength(count);
    const n = env.bufferSources.length;
    env.ctx!.currentTime += .02;
    sound.hit('repeat');
    expect(env.bufferSources).toHaveLength(n + 1);
    expect(env.oscillators).toHaveLength(count);
  });

  it('결정타의 두 획이 승리 때 한 번만 울리며 반복전·시간 초과·패배·절초와 겹치지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const s = createState();
    const normal = { ...win, firstVictory: undefined };
    const hits = () => env.oscillators.filter(o => o.from === 1175 || o.from === 1760);
    sound.onEvents([win], s);
    sound.setEffects({ on: true, moments: false });
    for (const events of [
      [{ ...normal, repeat: true }],
      [{ ...normal, reason: 'timeout', won: false }],
      [{ ...normal, reason: 'defeated', won: false }],
      [{ type: 'ultimate', damage: 100, auto: false }, normal],
    ] satisfies GameEvent[][]) {
      env.ctx!.currentTime += 2;
      sound.onEvents(events, s);
    }
    expect(hits()).toHaveLength(0);
    for (const event of [normal, win]) {
      env.ctx!.currentTime += 2;
      env.oscillators.length = 0;
      sound.onEvents([event], s);
      sound.onEvents([event], s);
      expect(hits()).toHaveLength(2);
      const [first, second] = hits();
      expect(second.started[0] - first.started[0]).toBeCloseTo(FINISHER_MS * FINISHER_CROSS / 1000, 6);
    }
  });

  it('음소거·0 음량·숨김에서 공방을 쌓아 두지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true, storage: { 'murim-sect-sound': '2' } });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    sound.setMuted(true);
    sound.hit('qi');
    sound.setMuted(false);
    sound.setVolume(0);
    sound.hit('palm');
    sound.setVolume(70);
    env.setVisibility('hidden');
    sound.hit('counter');
    env.setVisibility('visible');
    expect(env.oscillators).toHaveLength(0);
    sound.hit('counter');
    expect(env.oscillators.length).toBeGreaterThan(0);
  });

  it('미리 듣기는 실제 보상음을 막지 않고 음소거·0 음량·숨김·효과음 끔을 따른다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const saved = sound.getEffects();
    for (const cue of Object.keys(audition)) expect(sound.preview(cue as keyof typeof audition)).toBe(true);
    expect(sound.getEffects()).toEqual(saved);
    const n = env.oscillators.length;
    sound.onEvents([{ type: 'relic', relic: 1 }], createState());
    expect(env.oscillators.length).toBeGreaterThan(n);
    env.setVisibility('hidden');
    expect(sound.preview('rare')).toBe(false);
    env.setVisibility('visible');
    sound.setMuted(true);
    expect(sound.preview('victory')).toBe(false);
    sound.setMuted(false);
    sound.setVolume(0);
    expect(sound.preview('major')).toBe(false);
    sound.setVolume(70);
    sound.setEffects({ on: false, moments: false });
    expect(sound.preview('treasure')).toBe(false);
  });

  it('입문 뒤 첫 승리 업적은 큰 순간 설정에서도 승리음 한 번으로 들린다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const play = vi.spyOn(sound, 'play');
    sound.onEvents([{ ...win, foe: 0, firstVictory: undefined }, { type: 'achievement', id: 'duel-first' }], createState());
    expect(play.mock.calls).toEqual([['drum', 1, 0]]);
    expect(env.oscillators.length).toBeGreaterThan(0);
  });

  it('희귀 기연 출현과 동시에 잡아도 획득 선율 하나가 이어지고 풍경은 겹치지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const s = createState();
    sound.onEvents([{ type: 'fortune', phase: 'appear', rare: true }], s);
    const n = env.bufferSources.length;
    const taken = { type: 'fortune', phase: 'taken', qi: 10, rare: true } as const;
    sound.onEvents([taken], s);
    const voices = env.oscillators.length;
    expect(voices).toBeGreaterThan(0);
    sound.onEvents([taken], s);
    expect(env.oscillators).toHaveLength(voices);
    expect(env.bufferSources).toHaveLength(n);
  });

  it('희귀 기연을 잡았을 때만 금빛 잔광을 강조한다', () => {
    expect(cueFor({ type: 'fortune', phase: 'appear', rare: true }, 5)).toBeNull();
    expect(cueFor({ type: 'fortune', phase: 'taken', qi: 8 }, 5)).toBeNull();
    expect(cueFor({ type: 'fortune', phase: 'taken', qi: 8, rare: true }, 5)).toBe('rare');
    expect(glintFrame(-1, 560)).toBeNull();
    expect(glintFrame(0, 560)?.alpha).toBe(0);
    expect(glintFrame(140, 560)!.alpha).toBeGreaterThan(glintFrame(400, 560)!.alpha);
    expect(glintFrame(560, 560)).toBeNull();
  });
  it.each([
    [95, 'chime', []],
    [99, 'bigGong', [{ type: 'summit', time: 100 }]],
    [207, 'ascend', [{ type: 'trueSummit', time: 100 }]],
  ] as [number, string, GameEvent[]][])('맞수 %i 첫 승리에만 북 뒤에 %s 한 번, 배경은 원래대로 돌아온다', async (foe, patch, extra) => {
    const env = setupSoundEnv({ storage: { 'murim-sect-sound': '1' }, decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    await flushMicrotasks();
    const play = vi.spyOn(sound, 'play');
    const before = sound.backdropGains();
    const n = env.bufferSources.length;
    sound.onEvents([{ ...win, foe }, ...extra], createState());
    expect(play.mock.calls).toEqual([['drum'], [patch, 1, 0.32]]);
    const shots = env.bufferSources.slice(n);
    expect(shots).toHaveLength(2);
    expect(shots[0].source.start).toHaveBeenCalledWith(1.005);
    expect(shots[1].source.start).toHaveBeenCalledWith(1.005 + 0.32);
    const mix = env.gains.find((g) => g.gain.linearRampToValueAtTime.mock.calls.some(([v]) => v === 0.14))!;
    expect(mix.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1, 2);
    expect(sound.backdropGains()).toEqual(before);
  });

  it('반복전, 소리 끔, 배경 탭에서는 배경을 낮추거나 승리음을 예약하지 않는다', async () => {
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    env.fireWindow('keydown');
    await env.resolveResume();
    const play = vi.spyOn(sound, 'play');
    sound.onEvents([{ ...win, firstVictory: undefined, repeat: true }], createState());
    env.setVisibility('hidden');
    sound.onEvents([win], createState());
    env.setVisibility('visible');
    sound.setMuted(true);
    sound.onEvents([win], createState());
    expect(play).not.toHaveBeenCalled();
    expect(env.gains.some((g) => g.gain.linearRampToValueAtTime.mock.calls.some(([v]) => v === 0.14))).toBe(false);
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
    sound3.hit('sword');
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

describe('배경음을 껐다 켤 때', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('후일담이 무대 소리만 바꾸고, 닫으면 그 사이 바뀐 배경으로 돌아간다', async () => {
    vi.useFakeTimers();
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    sound.setScene('hill', 'mortal');
    env.fireWindow('keydown');
    await env.resolveResume();
    await vi.advanceTimersByTimeAsync(500);
    const track = env.audios[0];
    expect(sound.playing()).toBe('hill');
    sound.setAfterword(2);
    sound.setAfterword(13);
    sound.setAfterword(21);
    await vi.advanceTimersByTimeAsync(250);
    expect(sound.playing()).toBe('afterword-21');
    const files = vi.mocked(fetch).mock.calls.map(([url]) => String(url)).filter(path => path.includes('/afterword/'));
    expect(files).toHaveLength(1);
    expect(files[0]).toContain('amb-21.mp3');
    sound.setScene('night', 'mortal');
    expect(sound.playing()).toBe('afterword-21');
    sound.setAfterword(null);
    await vi.advanceTimersByTimeAsync(500);
    expect(sound.playing()).toBe('night');
    expect(env.audios).toHaveLength(1);
    expect(track.paused).toBe(false);
  });

  it('환경음 끔과 음량 0, 전체 음소거, 숨긴 탭에서는 후일담을 멈춘다', async () => {
    vi.useFakeTimers();
    const env = setupSoundEnv({ decodeOk: true });
    const sound = new Sound();
    sound.setScene('hill', 'mortal');
    sound.setAfterword(11);
    env.fireWindow('keydown');
    await env.resolveResume();
    await vi.advanceTimersByTimeAsync(200);
    expect(sound.playing()).toBe('afterword-11');
    for (const off of [
      (b: boolean) => sound.setBackdrop({ ambience: !b, music: true }),
      (b: boolean) => sound.setAmbienceVolume(b ? 0 : 60),
      (b: boolean) => sound.setMuted(b),
      (b: boolean) => env.setVisibility(b ? 'hidden' : 'visible'),
    ]) {
      off(true);
      await vi.advanceTimersByTimeAsync(400);
      expect(sound.playing()).toBeNull();
      off(false);
      await vi.advanceTimersByTimeAsync(300);
      expect(sound.playing()).toBe('afterword-11');
    }
    sound.setScene(null, null);
    expect(sound.playing()).toBeNull();
  });

  /** 환경음과 음악을 켜 둔 채 첫 곡이 나고 있는 데까지 간다 */
  async function playingBoth() {
    vi.useFakeTimers();
    const env = setupSoundEnv();
    const sound = new Sound();
    expect(sound.getBackdrop()).toEqual({ ambience: true, music: true });
    sound.setScene('hill', 'mortal');
    env.fireWindow('keydown');
    await env.resolveResume(0);
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();
    expect(env.audios).toHaveLength(1);
    expect(env.audios[0].paused).toBe(false);
    return { env, sound };
  }

  /** 20밀리초씩 가며, 함께 나고 있던 곡이 가장 많았을 때의 수를 센다 */
  async function mostTracksAtOnce(env: ReturnType<typeof setupSoundEnv>, ms: number): Promise<number> {
    let most = 0;
    for (let passed = 0; passed < ms; passed += 20) {
      await vi.advanceTimersByTimeAsync(20);
      await flushMicrotasks();
      most = Math.max(most, env.audios.filter((audio) => !audio.paused).length);
    }
    return most;
  }

  it('환경음을 켜 둔 채 음악을 끄고 0.24초 뒤에 다시 켜도 두 곡이 함께 나지 않는다', async () => {
    const { env, sound } = await playingBoth();
    const first = env.audios[0];

    sound.setBackdrop({ ambience: true, music: false });
    await vi.advanceTimersByTimeAsync(240);
    sound.setBackdrop({ ambience: true, music: true });

    expect(await mostTracksAtOnce(env, 6000)).toBeLessThanOrEqual(1);
    // 앞의 곡은 거두고 다음 곡 하나만 난다
    expect(env.audios).toHaveLength(2);
    expect(first.paused).toBe(true);
    expect(env.audios[1].paused).toBe(false);
    expect(sound.musicState()?.file).toBe('bgm-mortal-2.mp3');
  });

  it('환경음을 켜 둔 채 음악만 꺼도 모든 소리를 끌 때처럼 바로 잦아든다', async () => {
    const { env, sound } = await playingBoth();
    const now = env.ctx!.currentTime;

    sound.setBackdrop({ ambience: true, music: false });

    // 깨우기가 먼저 맞추면 장면이 바뀔 때의 4초로 잦아들었다. 0으로 내려가는 것은 끈 곡 하나뿐이고 아주 짧다
    const fades = env.gains.flatMap((node) => node.gain.linearRampToValueAtTime.mock.calls).filter(([value]) => value === 0);
    expect(fades).toEqual([[0, now + HIDE_SECONDS]]);
    await vi.advanceTimersByTimeAsync(HIDE_SECONDS * 1000 + 100);
    expect(env.audios[0].paused).toBe(true);
    expect(sound.musicState()?.file).toBeNull();
  });

  it('껐다 켜는 틈이 아주 짧거나 조금 길어도 한 곡만 난다', async () => {
    for (const gap of [20, 120, 240, 480, 1000]) {
      const { env, sound } = await playingBoth();
      sound.setBackdrop({ ambience: true, music: false });
      await vi.advanceTimersByTimeAsync(gap);
      sound.setBackdrop({ ambience: true, music: true });
      expect(await mostTracksAtOnce(env, 3000), `${gap}밀리초 뒤에 켰을 때`).toBe(1);
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });
});
