/**
 * 음악. 세계(강호, 선계)마다 받은 곡을 번갈아 한 곡씩 튼다.
 * 한 곡이 끝나면 잠깐 숨을 돌리고 다음 곡이 난다. 처음에는 몇 시간씩 켜 두는 게임이라 오래 쉬게 했는데,
 * 사용자가 기다리는 것이 싫다고 해서 곡이 끝난 것만 들릴 만큼으로 줄였다.
 * 곡은 2MB가 넘어서 통째로 받아 풀지 않고, 틀 때 받아 가며 튼다.
 */
import manifest from './music.json';
import { WORLDS, type World } from './music-names';

export { WORLDS, type World };

/** 가공 스크립트가 적어 둔 곡. 받지 않은 세계는 비어 있다 */
const TRACKS: Record<World, { file: string; seconds: number }[]> = manifest.tracks;

/**
 * 곡과 곡 사이에 쉬는 시간(초). 이 사이에서 고른다.
 * 처음에는 70초에서 130초, 다음에는 20초에서 40초였다. 사용자가 기다림을 줄이자고 했다.
 * 바로 이으면 두 곡이 한 곡처럼 붙어서, 곡이 끝난 것이 들릴 만큼만 쉰다
 */
export const REST_MIN = 2;
export const REST_MAX = 4;
/**
 * 처음 들어와서, 또는 소리를 껐다 켜서 첫 곡이 날 때까지(초).
 * 전에는 환경음이 먼저 깔리게 10초를 기다렸는데, 사용자가 음악이 한참 뒤에 나는 것을 없애자고 했다
 */
const FIRST_WAIT = 0;
/** 세계가 바뀐 뒤 그 세계의 곡이 날 때까지(초). 등선의 연출과 그림이 지나가고 난다 */
const WORLD_WAIT = 14;
/** 세계가 바뀌거나 꺼질 때 나던 곡이 잦아드는 시간(초) */
const LEAVE_SECONDS = 4;
/**
 * 탭을 떠날 때 잦아드는 시간(초). 사용자가 더 빨리 꺼지기를 바랐다.
 * 한순간에 끊으면 '틱' 하는 잡음이 나서 아주 짧게 줄인다
 */
export const HIDE_SECONDS = 0.12;
/** 탭에 돌아와 멈춘 자리부터 이을 때 커지는 시간(초) */
const RETURN_SECONDS = 0.6;
/** 살피는 간격(밀리초) */
const TICK_MS = 500;
/**
 * 음악의 크기. 가공할 때 들리는 크기를 같게 맞춰 두었다(-20 LUFS). 환경음(-24 LUFS)보다 조금 크게 얹힌다.
 * 귀로 맞춘 값이 아니다.
 */
const GAIN = 0.8;

/** 다음에 틀 곡의 번호. 세계마다 차례로 돈다. 곡이 하나면 그 곡이다 */
export function nextTrack(count: number, last: number): number {
  return count <= 0 ? -1 : (last + 1) % count;
}

/** 쉬는 시간(초). roll은 0과 1 사이의 수다 */
export function restFor(roll: number): number {
  return REST_MIN + (REST_MAX - REST_MIN) * Math.max(0, Math.min(1, roll));
}

/** 보이는 상태에서 일시적 AbortError로 같은 곡을 다시 시도하는 최대 횟수 */
const MAX_ABORT_RETRIES = 3;

function isAbortError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && 'name' in err && (err as { name?: unknown }).name === 'AbortError';
}

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

/** 나고 있는 곡 */
interface Playing {
  world: World;
  file: string;
  element: HTMLAudioElement;
  gain: GainNode;
  /** 잦아드는 중이다. 끝나도 쉬는 시간을 새로 잡지 않는다 */
  leaving: boolean;
  /** pause, src 제거, gain 해제를 이미 마쳤는가 */
  cleaned: boolean;
  /** 최신 element.play() 요청 번호. 이전 요청의 늦은 실패를 가려낸다 */
  playSeq: number;
  /** 중단된 같은 곡을 다음 박자나 복귀 때 다시 이어서 틀어야 하는가 */
  needsPlay: boolean;
  /** 보이는 상태에서 AbortError로 재시도한 횟수 */
  retries: number;
  /** leave() 정리 타이머 */
  leaveTimer: number;
  /** 다 잦아드는 때(오디오 시계). 잦아드는 중이 아니면 0이다 */
  leaveEnd: number;
}

export class Music {
  private world: World | null = null;
  private playing: Playing | null = null;
  /** 다음 곡을 틀 때까지 남은 시간(초). 멈춰 있는 동안에는 줄지 않는다 */
  private wait = FIRST_WAIT;
  private held = false;
  private timer = 0;
  private holdTimer = 0;
  private lastTick = 0;
  /** 세계마다 마지막에 튼 곡의 번호 */
  private readonly last: Record<World, number> = { mortal: -1, immortal: -1 };
  /**
   * 잦아드는 중인 곡. 다 거둘 때까지 새 곡을 틀지 않는다.
   * 음악을 껐다가 곧바로 켜면 앞의 곡이 잦아드는 4초 동안 새 곡이 겹쳐 났다
   */
  private readonly fading = new Set<Playing>();

  constructor(
    private readonly ctx: AudioContext,
    private readonly out: AudioNode,
  ) {}

  /** 지금의 상태. 화면 없이 확인할 때 쓴다 */
  state(): { world: World | null; file: string | null; at: number; wait: number; held: boolean } {
    return {
      world: this.world,
      file: this.playing && !this.playing.leaving ? this.playing.file : null,
      at: this.playing ? this.playing.element.currentTime : 0,
      wait: Math.round(this.wait * 10) / 10,
      held: this.held,
    };
  }

  /** 음악이 따를 세계를 정한다. null이면 나던 곡이 잦아들고 멈춘다. fade는 나던 곡이 잦아드는 시간(초)이다 */
  set(world: World | null, fade = LEAVE_SECONDS): void {
    const wanted = world && TRACKS[world].length > 0 ? world : null;
    if (wanted === this.world) return;
    const before = this.world;
    this.world = wanted;
    if (this.playing && this.playing.world !== wanted) this.leave(this.playing, fade);
    if (!wanted) {
      this.stopTimer();
      return;
    }
    // 세계가 바뀌었으면 연출이 지나간 뒤에, 껐다 켰으면 곧 난다
    if (before !== null) this.wait = WORLD_WAIT;
    else this.wait = Math.min(this.wait, FIRST_WAIT);
    this.startTimer();
  }

  /** 탭을 떠나면 그 자리에서 멈추고, 돌아오면 이어서 튼다. 쉬는 시간도 멈춘 동안에는 가지 않는다 */
  hold(held: boolean): void {
    if (held === this.held) return;
    this.held = held;
    this.clearHoldTimer();
    this.lastTick = performance.now();
    if (held) this.stopTimer();
    else this.startTimer();
    const playing = this.playing;
    if (!playing || playing.leaving) return;
    const now = this.ctx.currentTime;
    playing.gain.gain.cancelScheduledValues(now);
    playing.gain.gain.setValueAtTime(playing.gain.gain.value, now);
    if (held) {
      playing.gain.gain.linearRampToValueAtTime(0, now + HIDE_SECONDS);
      this.holdTimer = window.setTimeout(() => {
        this.holdTimer = 0;
        if (this.held && this.playing === playing && !playing.leaving) {
          playing.element.pause();
        }
      }, HIDE_SECONDS * 1000);
    } else {
      playing.retries = 0;
      playing.gain.gain.linearRampToValueAtTime(GAIN, now + RETURN_SECONDS);
      this.playTrack(playing);
    }
  }

  private startTimer(): void {
    if (this.timer || !this.world || this.held) return;
    this.lastTick = performance.now();
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
  }

  private stopTimer(): void {
    if (!this.timer) return;
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  private clearHoldTimer(): void {
    if (!this.holdTimer) return;
    window.clearTimeout(this.holdTimer);
    this.holdTimer = 0;
  }

  private tick(): void {
    const now = performance.now();
    // 탭이 가려지면 이 간격이 늘어진다. 한 번에 2초 넘게는 세지 않는다
    const passed = Math.min(2, (now - this.lastTick) / 1000);
    this.lastTick = now;
    if (this.held || !this.world) return;
    if (this.playing) {
      if (this.playing.needsPlay && !this.playing.leaving) this.playTrack(this.playing);
      return;
    }
    this.wait -= passed;
    if (this.wait > 0) return;
    // 앞의 곡이 아직 잦아드는 중이면 겹쳐 틀지 않는다. 서둘러 거두고, 다 거둔 다음 박자에 튼다
    if (this.fading.size > 0) {
      this.hasten();
      return;
    }
    this.start(this.world);
  }

  /** 잦아드는 곡을 탭을 가릴 때만큼 짧게 마저 줄인다. 한순간에 끊으면 '틱' 하는 잡음이 난다 */
  private hasten(): void {
    const soon = this.ctx.currentTime + HIDE_SECONDS;
    for (const playing of this.fading) if (playing.leaveEnd > soon) this.leave(playing, HIDE_SECONDS);
  }

  private start(world: World): void {
    const list = TRACKS[world];
    const index = nextTrack(list.length, this.last[world]);
    if (index < 0) return;
    this.last[world] = index;
    const track = list[index];
    try {
      const element = new Audio(`${import.meta.env.BASE_URL}assets/music/${track.file}`);
      element.preload = 'auto';
      const gain = this.ctx.createGain();
      gain.gain.value = GAIN;
      this.ctx.createMediaElementSource(element).connect(gain).connect(this.out);
      const playing: Playing = {
        world,
        file: track.file,
        element,
        gain,
        leaving: false,
        cleaned: false,
        playSeq: 0,
        needsPlay: false,
        retries: 0,
        leaveTimer: 0,
        leaveEnd: 0,
      };
      this.playing = playing;
      element.addEventListener('ended', () => this.finish(playing));
      element.addEventListener('error', () => this.finish(playing));
      this.playTrack(playing);
    } catch {
      // 틀지 못하면 쉬었다가 다음 곡을 본다
      this.wait = restFor(Math.random());
    }
  }

  private playTrack(playing: Playing): void {
    if (this.playing !== playing || playing.leaving) return;
    if (this.held) {
      playing.needsPlay = true;
      return;
    }
    const seq = ++playing.playSeq;
    playing.needsPlay = false;
    let attempt: Promise<void> | undefined;
    try {
      attempt = playing.element.play();
    } catch (err) {
      this.onPlayError(playing, seq, err);
      return;
    }
    void Promise.resolve(attempt).then(
      () => {
        if (this.playing !== playing || playing.leaving || playing.playSeq !== seq) return;
        playing.retries = 0;
        // play()가 풀린 시점에 이미 숨겨져 멈춤 타이머까지 지나갔다면 바로 멈춰 둔다
        if (this.held && !this.holdTimer) {
          playing.needsPlay = true;
          playing.element.pause();
        }
      },
      (err: unknown) => {
        this.onPlayError(playing, seq, err);
      },
    );
  }

  private onPlayError(playing: Playing, seq: number, err: unknown): void {
    if (this.playing !== playing || playing.leaving || playing.playSeq !== seq) return;
    const aborted = isAbortError(err);
    const hidden = this.held || isDocumentHidden();
    if (hidden || aborted) {
      playing.needsPlay = true;
      if (aborted && !hidden) {
        playing.retries += 1;
        if (playing.retries > MAX_ABORT_RETRIES) this.finish(playing);
      }
      return;
    }
    this.finish(playing);
  }

  private cleanup(playing: Playing): void {
    if (playing.cleaned) return;
    playing.cleaned = true;
    this.fading.delete(playing);
    if (playing.leaveTimer) {
      window.clearTimeout(playing.leaveTimer);
      playing.leaveTimer = 0;
    }
    playing.element.pause();
    playing.element.removeAttribute('src');
    playing.gain.disconnect();
  }

  /** 곡이 끝났다. 쉬는 시간을 잡는다 */
  private finish(playing: Playing): void {
    const wasCurrent = this.playing === playing;
    if (wasCurrent) {
      this.clearHoldTimer();
      this.playing = null;
      if (!playing.leaving) this.wait = restFor(Math.random());
    }
    this.cleanup(playing);
  }

  /** 나던 곡을 잦아들게 하고 멈춘다 */
  private leave(playing: Playing, fade: number): void {
    playing.leaving = true;
    if (this.playing === playing) {
      this.clearHoldTimer();
      this.playing = null;
    }
    this.fading.add(playing);
    // 서둘러 거둘 때 다시 불린다. 앞서 걸어 둔 정리는 거둔다
    if (playing.leaveTimer) window.clearTimeout(playing.leaveTimer);
    const now = this.ctx.currentTime;
    playing.leaveEnd = now + fade;
    playing.gain.gain.cancelScheduledValues(now);
    playing.gain.gain.setValueAtTime(playing.gain.gain.value, now);
    playing.gain.gain.linearRampToValueAtTime(0, now + fade);
    playing.leaveTimer = window.setTimeout(
      () => {
        playing.leaveTimer = 0;
        this.cleanup(playing);
      },
      fade * 1000 + 100,
    );
  }

  /** 지금 곡의 끝 가까이로 건너뛰거나, 쉬는 시간을 끝낸다. 화면 없이 확인할 때 쓴다 */
  hurry(): void {
    if (this.playing && Number.isFinite(this.playing.element.duration)) this.playing.element.currentTime = this.playing.element.duration - 1.5;
    else this.wait = 0;
  }
}
