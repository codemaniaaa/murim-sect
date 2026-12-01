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

/** 나고 있는 곡 */
interface Playing {
  world: World;
  file: string;
  element: HTMLAudioElement;
  gain: GainNode;
  /** 잦아드는 중이다. 끝나도 쉬는 시간을 새로 잡지 않는다 */
  leaving: boolean;
}

export class Music {
  private world: World | null = null;
  private playing: Playing | null = null;
  /** 다음 곡을 틀 때까지 남은 시간(초). 멈춰 있는 동안에는 줄지 않는다 */
  private wait = FIRST_WAIT;
  private held = false;
  private timer = 0;
  private lastTick = 0;
  /** 세계마다 마지막에 튼 곡의 번호 */
  private readonly last: Record<World, number> = { mortal: -1, immortal: -1 };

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
      window.clearInterval(this.timer);
      this.timer = 0;
      return;
    }
    // 세계가 바뀌었으면 연출이 지나간 뒤에, 껐다 켰으면 곧 난다
    if (before !== null) this.wait = WORLD_WAIT;
    else this.wait = Math.min(this.wait, FIRST_WAIT);
    if (!this.timer) {
      this.lastTick = performance.now();
      this.timer = window.setInterval(() => this.tick(), TICK_MS);
    }
  }

  /** 탭을 떠나면 그 자리에서 멈추고, 돌아오면 이어서 튼다. 쉬는 시간도 멈춘 동안에는 가지 않는다 */
  hold(held: boolean): void {
    if (held === this.held) return;
    this.held = held;
    this.lastTick = performance.now();
    const playing = this.playing;
    if (!playing || playing.leaving) return;
    const now = this.ctx.currentTime;
    playing.gain.gain.cancelScheduledValues(now);
    playing.gain.gain.setValueAtTime(playing.gain.gain.value, now);
    if (held) {
      playing.gain.gain.linearRampToValueAtTime(0, now + HIDE_SECONDS);
      window.setTimeout(() => {
        if (this.held && this.playing === playing) playing.element.pause();
      }, HIDE_SECONDS * 1000);
    } else {
      playing.gain.gain.linearRampToValueAtTime(GAIN, now + RETURN_SECONDS);
      void playing.element.play().catch(() => this.finish(playing));
    }
  }

  private tick(): void {
    const now = performance.now();
    // 탭이 가려지면 이 간격이 늘어진다. 한 번에 2초 넘게는 세지 않는다
    const passed = Math.min(2, (now - this.lastTick) / 1000);
    this.lastTick = now;
    if (this.held || !this.world || this.playing) return;
    this.wait -= passed;
    if (this.wait <= 0) this.start(this.world);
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
      const playing: Playing = { world, file: track.file, element, gain, leaving: false };
      this.playing = playing;
      element.addEventListener('ended', () => this.finish(playing));
      element.addEventListener('error', () => this.finish(playing));
      void element.play().catch(() => this.finish(playing));
    } catch {
      // 틀지 못하면 쉬었다가 다음 곡을 본다
      this.wait = restFor(Math.random());
    }
  }

  /** 곡이 끝났다. 쉬는 시간을 잡는다 */
  private finish(playing: Playing): void {
    playing.gain.disconnect();
    if (this.playing !== playing) return;
    this.playing = null;
    if (!playing.leaving) this.wait = restFor(Math.random());
  }

  /** 나던 곡을 잦아들게 하고 멈춘다 */
  private leave(playing: Playing, fade: number): void {
    playing.leaving = true;
    this.playing = null;
    const now = this.ctx.currentTime;
    playing.gain.gain.cancelScheduledValues(now);
    playing.gain.gain.setValueAtTime(playing.gain.gain.value, now);
    playing.gain.gain.linearRampToValueAtTime(0, now + fade);
    window.setTimeout(
      () => {
        playing.element.pause();
        playing.element.removeAttribute('src');
        playing.gain.disconnect();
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
