import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HIDE_SECONDS, Music, REST_MAX, REST_MIN, WORLDS, nextTrack, restFor } from './music';
import manifest from './music.json';
import { BACKDROP_VOLUME_DEFAULT, backdropName, effectsLevel, readBackdrop, readBackdropVolume, readEffects } from './sound';

describe('음악', () => {
  it('세계마다 곡을 차례로 돌려 튼다', () => {
    expect(nextTrack(2, -1)).toBe(0);
    expect(nextTrack(2, 0)).toBe(1);
    expect(nextTrack(2, 1)).toBe(0);
    // 한 곡뿐이면 그 곡이고, 없으면 틀지 않는다
    expect(nextTrack(1, 0)).toBe(0);
    expect(nextTrack(0, -1)).toBe(-1);
  });

  it('곡 사이에 쉰다. 쉬는 길이는 그때그때 다르다', () => {
    expect(restFor(0)).toBe(REST_MIN);
    expect(restFor(1)).toBe(REST_MAX);
    expect(restFor(0.5)).toBe((REST_MIN + REST_MAX) / 2);
    expect(restFor(-3)).toBe(REST_MIN);
    expect(restFor(7)).toBe(REST_MAX);
    // 바로 잇지는 않는다. 곡이 끝난 것이 들릴 만큼만 잠깐 쉬고, 오래 기다리게 하지 않는다
    expect(REST_MIN).toBeGreaterThanOrEqual(1);
    expect(REST_MAX).toBeLessThanOrEqual(5);
    expect(REST_MAX).toBeGreaterThan(REST_MIN);
  });

  it('적어 둔 곡이 모두 있다', () => {
    for (const world of WORLDS) {
      for (const track of manifest.tracks[world]) {
        expect(existsSync(`public/assets/music/${track.file}`), track.file).toBe(true);
        expect(track.seconds).toBeGreaterThan(60);
      }
    }
  });
});

describe('배경 소리 설정', () => {
  const both = { ambience: true, music: true };
  it('적힌 것이 없으면 환경음과 음악이다', () => {
    expect(readBackdrop(null)).toEqual(both);
  });

  it('고른 것을 그대로 읽는다. 음악만 켠 것도 읽는다', () => {
    expect(readBackdrop('off')).toEqual({ ambience: false, music: false });
    expect(readBackdrop('ambience')).toEqual({ ambience: true, music: false });
    expect(readBackdrop('music')).toEqual({ ambience: false, music: true });
    expect(readBackdrop('all')).toEqual(both);
  });

  it('적은 이름을 다시 읽으면 같다', () => {
    for (const ambience of [false, true]) for (const music of [false, true]) expect(readBackdrop(backdropName({ ambience, music }))).toEqual({ ambience, music });
  });

  it('음악이 없던 때의 끔과 켬을 읽는다. 켬은 그때 고를 수 있던 가장 많은 것이었다', () => {
    expect(readBackdrop('0')).toEqual({ ambience: false, music: false });
    expect(readBackdrop('1')).toEqual(both);
  });
});

describe('효과음 설정', () => {
  it('적힌 것이 없으면 켜고 큰 순간에만 울린다', () => {
    expect(readEffects(null, null)).toEqual({ on: true, moments: true });
  });

  it('고르는 칸이던 때의 세 단계를 켬과 큰 순간에만으로 옮겨 읽는다', () => {
    expect(readEffects('1', null)).toEqual({ on: true, moments: true });
    expect(readEffects('2', null)).toEqual({ on: true, moments: false });
    expect(readEffects('0', null)).toEqual({ on: false, moments: false });
  });

  it('꺼 둔 동안에도 큰 순간에만을 기억해서 다시 켜면 그대로 난다', () => {
    expect(readEffects('0', '1')).toEqual({ on: false, moments: true });
    expect(effectsLevel(true, true)).toBe(1);
    expect(effectsLevel(true, false)).toBe(2);
    expect(effectsLevel(false, true)).toBe(0);
  });
});

describe('배경 소리의 음량', () => {
  it('따로 고른 것이 있으면 그것이다', () => {
    expect(readBackdropVolume('35', '80')).toBe(35);
    expect(readBackdropVolume('0', '80')).toBe(0);
  });

  it('따로 고른 적이 없으면 한 막대이던 때의 것을 둘 다의 값으로 읽는다', () => {
    expect(readBackdropVolume(null, '45')).toBe(45);
  });

  it('아무것도 없거나 읽을 수 없으면 처음 값이다', () => {
    expect(readBackdropVolume(null, null)).toBe(BACKDROP_VOLUME_DEFAULT);
    expect(readBackdropVolume('크게', null)).toBe(BACKDROP_VOLUME_DEFAULT);
    expect(readBackdropVolume('', '')).toBe(BACKDROP_VOLUME_DEFAULT);
  });

  it('0과 100 사이로 맞춘다', () => {
    expect(readBackdropVolume('140', null)).toBe(100);
    expect(readBackdropVolume('-5', null)).toBe(0);
  });
});

type Listener = () => void;

interface FakeGain {
  gain: {
    value: number;
    cancelScheduledValues: ReturnType<typeof vi.fn>;
    setValueAtTime: ReturnType<typeof vi.fn>;
    linearRampToValueAtTime: ReturnType<typeof vi.fn>;
  };
  connect: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

class FakeAudio {
  src: string;
  preload = '';
  currentTime = 0;
  duration = 120;
  paused = true;
  private readonly listeners = new Map<string, Set<Listener>>();
  playImpl: () => Promise<void> = () => Promise.resolve();
  play = vi.fn(() => {
    const result = this.playImpl();
    void result.then(
      () => {
        this.paused = false;
      },
      () => {},
    );
    return result;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  removeAttribute = vi.fn((name: string) => {
    if (name === 'src') this.src = '';
  });

  constructor(src: string) {
    this.src = src;
  }

  addEventListener(type: string, fn: Listener): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(fn);
    this.listeners.set(type, set);
  }

  emit(type: string): void {
    for (const fn of [...(this.listeners.get(type) ?? [])]) fn();
  }
}

function abortError(): Error {
  const err = new Error('The play() request was interrupted');
  err.name = 'AbortError';
  return err;
}

async function flushMicrotasks(): Promise<void> {
  for (let i = 0; i < 6; i++) await Promise.resolve();
}

function setupMusicEnv() {
  vi.useFakeTimers();
  let visibilityState: DocumentVisibilityState = 'visible';
  const audios: FakeAudio[] = [];
  const gains: FakeGain[] = [];
  let nextPlayImpl: (() => Promise<void>) | null = null;

  class TrackedAudio extends FakeAudio {
    constructor(src: string) {
      super(src);
      if (nextPlayImpl) {
        this.playImpl = nextPlayImpl;
        nextPlayImpl = null;
      }
      audios.push(this);
    }
  }

  const ctx = {
    currentTime: 0,
    createGain: vi.fn(() => {
      const g: FakeGain = {
        gain: {
          value: 0,
          cancelScheduledValues: vi.fn(),
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn((dest: unknown) => dest),
        disconnect: vi.fn(),
      };
      gains.push(g);
      return g;
    }),
    createMediaElementSource: vi.fn(() => ({
      connect: vi.fn((dest: unknown) => dest),
    })),
  };

  vi.stubGlobal('Audio', TrackedAudio);
  vi.stubGlobal('window', {
    setInterval: globalThis.setInterval.bind(globalThis),
    clearInterval: globalThis.clearInterval.bind(globalThis),
    setTimeout: globalThis.setTimeout.bind(globalThis),
    clearTimeout: globalThis.clearTimeout.bind(globalThis),
  });
  vi.stubGlobal('document', {
    get visibilityState(): DocumentVisibilityState {
      return visibilityState;
    },
  });

  const music = new Music(ctx as unknown as AudioContext, {} as AudioNode);
  return {
    music,
    audios,
    gains,
    setNextPlay(fn: () => Promise<void>) {
      nextPlayImpl = fn;
    },
    setVisibility(next: DocumentVisibilityState) {
      visibilityState = next;
    },
  };
}

describe('배경음 복귀와 정리', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('start()의 element.play()가 AbortError로 중단되면 곡을 버리지 않고 같은 곡으로 복구한다', async () => {
    const env = setupMusicEnv();
    env.setNextPlay(() => Promise.reject(abortError()));

    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(1);
    const first = env.audios[0];
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
    expect(first.removeAttribute).not.toHaveBeenCalled();
    expect(env.gains[0].disconnect).not.toHaveBeenCalled();

    // 다음 박자에서 같은 곡으로 재시도해 정상 재생된다
    first.playImpl = () => Promise.resolve();
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(1);
    expect(first.play).toHaveBeenCalledTimes(2);
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
  });

  it('hold(false)의 play()가 탭 전환 AbortError로 중단되어도 다음 곡으로 넘기지 않고 같은 곡을 이어 듣는다', async () => {
    const env = setupMusicEnv();
    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    const track = env.audios[0];
    track.currentTime = 42;

    // 탭 숨김 -> 일시정지
    env.music.hold(true);
    await vi.advanceTimersByTimeAsync(HIDE_SECONDS * 1000);
    expect(track.pause).toHaveBeenCalledTimes(1);

    // 복귀 시 play()가 AbortError로 중단되더라도 같은 곡이 유지된다
    track.playImpl = () => Promise.reject(abortError());
    env.music.hold(false);
    await flushMicrotasks();

    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
    expect(env.music.state().at).toBe(42);
    expect(track.removeAttribute).not.toHaveBeenCalled();
    expect(env.gains[0].disconnect).not.toHaveBeenCalled();

    // 이어서 정상 복구되면 같은 Audio 요소가 같은 위치에서 이어 재생된다
    track.playImpl = () => Promise.resolve();
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(1);
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
    expect(env.music.state().at).toBe(42);
    expect(track.paused).toBe(false);
  });

  it('정상 종료(ended) 시 pause/src/gain을 정리하고 기존 곡 사이 여백(2~4초) 뒤 다음 곡을 튼다', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5); // restFor(0.5) = 3초
    const env = setupMusicEnv();

    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    const first = env.audios[0];
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');

    first.emit('ended');
    expect(first.pause).toHaveBeenCalledTimes(1);
    expect(first.removeAttribute).toHaveBeenCalledWith('src');
    expect(env.gains[0].disconnect).toHaveBeenCalledTimes(1);
    expect(env.music.state().file).toBeNull();
    expect(env.music.state().wait).toBe(3);

    // 여백(3초) 전에는 다음 곡이 시작되지 않는다
    await vi.advanceTimersByTimeAsync(2500);
    expect(env.audios).toHaveLength(1);
    expect(env.music.state().file).toBeNull();

    // 3초가 지나면 다음 곡이 시작된다
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();
    expect(env.audios).toHaveLength(2);
    expect(env.music.state().file).toBe('bgm-mortal-2.mp3');
  });

  it('hold(true) 동안 500ms 인터벌을 멈추고, 빠른 숨김·복귀 교차 시 이전 pause 타이머가 재생을 끊지 않는다', async () => {
    const env = setupMusicEnv();
    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    const track = env.audios[0];
    expect(vi.getTimerCount()).toBe(1);

    // 빠른 숨김 -> 복귀 -> 숨김 -> 복귀 교차 (HIDE_SECONDS = 120ms)
    env.music.hold(true);
    await vi.advanceTimersByTimeAsync(50);
    env.music.hold(false);
    await vi.advanceTimersByTimeAsync(50);
    env.music.hold(true);
    // 첫 번째 hold(true)의 120ms 시점이 지나도 아직 두 번째 hold(true) 후 20ms뿐이므로 pause되지 않아야 한다
    await vi.advanceTimersByTimeAsync(25);
    expect(track.pause).not.toHaveBeenCalled();

    // 두 번째 hold(true)도 끝나기 전에 복귀하면 pause 없이 같은 곡이 유지된다
    env.music.hold(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(track.pause).not.toHaveBeenCalled();
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');

    // 완전히 숨겨진 뒤에는 pause 후 남는 타이머가 0개다
    env.music.hold(true);
    await vi.advanceTimersByTimeAsync(HIDE_SECONDS * 1000);
    expect(track.pause).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);

    // 오래 숨겨 두어도 깨어나지 않고, 복귀하면 인터벌과 같은 곡이 다시 시작된다
    await vi.advanceTimersByTimeAsync(10_000);
    expect(vi.getTimerCount()).toBe(0);
    env.music.hold(false);
    await flushMicrotasks();
    expect(vi.getTimerCount()).toBe(1);
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
    expect(track.paused).toBe(false);
  });

  it('빠른 숨김·복귀·음소거 반복 시 겹침, 잔류 타이머, 의도치 않은 긴 침묵이 없다', async () => {
    const env = setupMusicEnv();
    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    const first = env.audios[0];
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');

    // 숨김 -> 음소거 -> 음소거 해제 -> 복귀를 빠르게 반복
    env.music.hold(true);
    env.music.set(null, HIDE_SECONDS);
    env.music.set('mortal');
    // 아직 숨김 상태이므로 인터벌이 돌지 않는다
    await vi.advanceTimersByTimeAsync(HIDE_SECONDS * 1000 + 150);
    expect(first.pause).toHaveBeenCalled();
    expect(first.removeAttribute).toHaveBeenCalledWith('src');
    expect(env.gains[0].disconnect).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);

    // 복귀하면 긴 침묵 없이 첫 박자(500ms) 안에 새 곡이 1곡만 시작된다
    env.music.hold(false);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(2);
    expect(env.music.state().file).toBe('bgm-mortal-2.mp3');
    expect(env.audios[1].paused).toBe(false);
    expect(first.paused).toBe(true);
  });

  it('보이는 상태에서 AbortError가 아닌 재생 오류는 곡을 정리하고 여백 뒤 다음 곡으로 넘어간다', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // restFor(0) = REST_MIN(2초)
    const env = setupMusicEnv();
    env.setNextPlay(() => {
      const err = new Error('Unsupported');
      err.name = 'NotSupportedError';
      return Promise.reject(err);
    });

    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(1);
    expect(env.audios[0].pause).toHaveBeenCalled();
    expect(env.audios[0].removeAttribute).toHaveBeenCalledWith('src');
    expect(env.gains[0].disconnect).toHaveBeenCalledTimes(1);
    expect(env.music.state().file).toBeNull();
    expect(env.music.state().wait).toBe(REST_MIN);

    await vi.advanceTimersByTimeAsync(REST_MIN * 1000);
    await flushMicrotasks();
    expect(env.audios).toHaveLength(2);
    expect(env.music.state().file).toBe('bgm-mortal-2.mp3');
  });

  it('숨김 중 발생한 재생 실패와 이전 play() 요청의 늦은 실패는 현재 같은 곡을 버리지 않는다', async () => {
    const env = setupMusicEnv();
    let rejectFirst!: (err: Error) => void;
    env.setNextPlay(
      () =>
        new Promise<void>((_res, rej) => {
          rejectFirst = rej;
        }),
    );

    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);

    const track = env.audios[0];
    // 숨겼다가 곧바로 복귀해 새 play() 요청이 먼저 나간 뒤, 이전 play()가 뒤늦게 실패한다
    env.music.hold(true);
    track.playImpl = () => Promise.resolve();
    env.music.hold(false);
    await flushMicrotasks();

    const staleErr = new Error('NotAllowed');
    staleErr.name = 'NotAllowedError';
    rejectFirst(staleErr);
    await flushMicrotasks();

    expect(env.audios).toHaveLength(1);
    expect(env.music.state().file).toBe('bgm-mortal-1.mp3');
    expect(track.removeAttribute).not.toHaveBeenCalled();
    expect(env.gains[0].disconnect).not.toHaveBeenCalled();
    expect(track.paused).toBe(false);
  });

  it('앞의 곡이 길게 잦아드는 중에 다시 켜도 두 곡이 함께 나지 않는다. 앞의 곡을 서둘러 거둔 뒤에 한 곡만 튼다', async () => {
    const env = setupMusicEnv();
    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();
    const first = env.audios[0];
    expect(first.paused).toBe(false);

    // 장면이 바뀔 때처럼 4초에 걸쳐 잦아들게 해 두고 0.24초 만에 다시 켠다
    env.music.set(null);
    await vi.advanceTimersByTimeAsync(240);
    env.music.set('mortal');

    let most = 0;
    let secondAt = -1;
    for (let ms = 20; ms <= 6000; ms += 20) {
      await vi.advanceTimersByTimeAsync(20);
      await flushMicrotasks();
      most = Math.max(most, env.audios.filter((audio) => !audio.paused).length);
      if (secondAt < 0 && env.audios.length > 1) secondAt = ms;
    }

    expect(most).toBe(1);
    expect(env.audios).toHaveLength(2);
    expect(first.paused).toBe(true);
    expect(first.removeAttribute).toHaveBeenCalledWith('src');
    expect(env.gains[0].disconnect).toHaveBeenCalledTimes(1);
    // 한순간에 끊지 않고 탭을 가릴 때만큼 짧게 마저 줄인다
    expect(env.gains[0].gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, HIDE_SECONDS);
    // 앞의 곡이 다 잦아들 4초를 기다리지 않는다. 두 박자 안에 새 곡이 난다
    expect(secondAt).toBeGreaterThan(0);
    expect(secondAt).toBeLessThanOrEqual(1000);
    expect(env.music.state().file).toBe('bgm-mortal-2.mp3');
    expect(env.audios[1].paused).toBe(false);
    // 곡을 살피는 간격 하나만 남는다
    expect(vi.getTimerCount()).toBe(1);
  });

  it('세계가 바뀌어 앞의 곡이 잦아들 때는 서두르지 않는다. 다 잦아든 뒤에 새 세계의 곡이 난다', async () => {
    const env = setupMusicEnv();
    env.music.set('mortal');
    await vi.advanceTimersByTimeAsync(500);
    await flushMicrotasks();

    env.music.set('immortal');
    await vi.advanceTimersByTimeAsync(3900);
    // 4초에 걸쳐 잦아드는 것을 줄이지 않았다
    expect(env.gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledTimes(1);
    expect(env.gains[0].gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, 4);
    expect(env.audios[0].removeAttribute).not.toHaveBeenCalled();
    expect(env.audios).toHaveLength(1);
  });
});
