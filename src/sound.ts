/**
 * 소리. 파일 없이 브라우저의 Web Audio로 그 자리에서 만든다.
 * 징, 북, 풍경, 현악기의 뜯는 소리처럼 들리게 사인파와 잡음을 몇 겹 겹친다.
 * 코어의 사건을 받아 어떤 소리를 낼지 고르고, 같은 소리가 지나치게 겹치지 않게 사이를 둔다.
 */
import type { GameEvent, GameState } from './core/game';

/** 0은 끔, 1은 큰 순간만(돌파, 해금, 초식 같은 것), 2는 타격과 버튼까지 모두 */
export type SoundLevel = 0 | 1 | 2;
export const SOUND_LEVELS: { level: SoundLevel; label: string }[] = [
  { level: 0, label: '끔' },
  { level: 1, label: '큰 순간만' },
  { level: 2, label: '모두' },
];

export type Patch = 'tap' | 'hit' | 'ult' | 'gong' | 'bigGong' | 'bell' | 'chime' | 'drum' | 'pluck' | 'note' | 'thud';
export const PATCHES: Patch[] = ['tap', 'hit', 'ult', 'gong', 'bigGong', 'bell', 'chime', 'drum', 'pluck', 'note', 'thud'];

const STORE_KEY = 'murim-sect-sound';
/** 전체 음량. 배경에 깔리는 소리라 작게 둔다 */
const MASTER = 0.5;
/** 같은 소리를 다시 내기까지 두는 시간(초). 환골탈태한 뒤처럼 사건이 몰릴 때 소리가 뭉개지지 않게 한다 */
const GAP: Record<Patch, number> = {
  tap: 0.05,
  hit: 0.11,
  ult: 0.5,
  gong: 1.5,
  bigGong: 3,
  bell: 0.35,
  chime: 0.5,
  drum: 0.5,
  pluck: 0.9,
  note: 0.12,
  thud: 0.6,
};

function loadLevel(): SoundLevel {
  try {
    const saved = window.localStorage.getItem(STORE_KEY);
    return saved === '0' ? 0 : saved === '2' ? 2 : 1;
  } catch {
    return 1;
  }
}

/** 한 번 울리고 사라지는 음 하나. 시작 높이에서 끝 높이로 미끄러지고 세기는 잦아든다 */
function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  o: { type?: OscillatorType; from: number; to?: number; gain: number; attack?: number; decay: number },
): void {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, at);
  if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.decay);
  const attack = o.attack ?? 0.004;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(o.gain, at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + o.decay);
  osc.connect(amp).connect(out);
  osc.start(at);
  osc.stop(at + attack + o.decay + 0.02);
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseCache.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache.set(ctx, buffer);
  }
  return buffer;
}

/** 걸러 낸 잡음 한 줌. 부딪치는 순간의 거친 소리를 만든다 */
function noise(
  ctx: BaseAudioContext,
  out: AudioNode,
  at: number,
  o: { kind: BiquadFilterType; from: number; to?: number; q?: number; gain: number; attack?: number; decay: number },
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = o.kind;
  filter.Q.value = o.q ?? 0.8;
  filter.frequency.setValueAtTime(o.from, at);
  if (o.to !== undefined) filter.frequency.exponentialRampToValueAtTime(o.to, at + o.decay);
  const amp = ctx.createGain();
  const attack = o.attack ?? 0.002;
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(o.gain, at + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + attack + o.decay);
  src.connect(filter).connect(amp).connect(out);
  src.start(at);
  src.stop(at + attack + o.decay + 0.02);
}

/** 징. 배음이 어긋나 있어서 쇠붙이 소리가 난다. 낮은 음일수록 오래 운다 */
function gong(ctx: BaseAudioContext, out: AudioNode, at: number, base: number, level: number, length: number): void {
  const partials: [number, number, number][] = [
    [1, 1, 1],
    [2.0, 0.55, 0.8],
    [2.76, 0.42, 0.62],
    [3.52, 0.28, 0.5],
    [4.07, 0.2, 0.38],
    [5.4, 0.12, 0.28],
  ];
  for (const [ratio, gain, life] of partials) {
    // 맞은 뒤에 음이 살짝 내려앉는다
    tone(ctx, out, at, { from: base * ratio * 1.012, to: base * ratio, gain: gain * level, attack: 0.006, decay: length * life });
  }
  noise(ctx, out, at, { kind: 'lowpass', from: 1400, to: 300, gain: 0.5 * level, decay: 0.09 });
}

/**
 * 소리 하나를 그 자리에서 만든다. 실제로 낼 때와 시험으로 그려 볼 때 같은 함수를 쓴다.
 * at은 소리가 시작되는 때(초)다.
 */
export function renderPatch(ctx: BaseAudioContext, out: AudioNode, patch: Patch, at: number): void {
  switch (patch) {
    case 'tap':
      // 목탁을 가볍게 친 소리. 강화와 버튼에 쓴다
      tone(ctx, out, at, { from: 820, to: 560, gain: 0.16, decay: 0.07 });
      noise(ctx, out, at, { kind: 'highpass', from: 3000, gain: 0.05, decay: 0.012 });
      break;
    case 'hit':
      // 검이 닿는 소리. 자주 나므로 작고 짧다
      noise(ctx, out, at, { kind: 'bandpass', from: 2400, to: 1200, q: 0.9, gain: 0.1, decay: 0.07 });
      tone(ctx, out, at, { from: 150, to: 80, gain: 0.1, decay: 0.09 });
      break;
    case 'ult':
      // 절초. 바람을 가르는 소리 뒤에 크게 닿는다
      noise(ctx, out, at, { kind: 'bandpass', from: 500, to: 3600, q: 1.4, gain: 0.22, attack: 0.12, decay: 0.12 });
      noise(ctx, out, at + 0.2, { kind: 'bandpass', from: 2600, to: 900, q: 0.8, gain: 0.3, decay: 0.14 });
      tone(ctx, out, at + 0.2, { from: 95, to: 45, gain: 0.4, decay: 0.36 });
      break;
    case 'gong':
      // 경지 돌파
      gong(ctx, out, at, 196, 0.2, 3.0);
      break;
    case 'bigGong':
      // 환골탈태와 천하제일. 낮고 오래 울리는 큰 징에 풍경이 얹힌다
      gong(ctx, out, at, 98, 0.26, 4.6);
      gong(ctx, out, at + 0.02, 147, 0.1, 3.4);
      renderPatch(ctx, out, 'bell', at + 0.35);
      break;
    case 'bell':
      // 풍경. 새 기능이 열리거나 무엇을 손에 넣었을 때
      tone(ctx, out, at, { from: 1244.5, gain: 0.12, decay: 1.4 });
      tone(ctx, out, at, { from: 1866.7, gain: 0.07, decay: 1.0 });
      tone(ctx, out, at, { from: 3434.8, gain: 0.035, decay: 0.45 });
      break;
    case 'chime':
      // 기연이 나타났을 때의 작은 방울
      tone(ctx, out, at, { from: 1760, gain: 0.08, decay: 0.7 });
      tone(ctx, out, at + 0.09, { from: 2349.3, gain: 0.06, decay: 0.6 });
      break;
    case 'drum':
      // 북. 이겼을 때와 문파를 복속시켰을 때
      tone(ctx, out, at, { from: 118, to: 62, gain: 0.42, decay: 0.34 });
      noise(ctx, out, at, { kind: 'lowpass', from: 700, to: 200, gain: 0.22, decay: 0.06 });
      break;
    case 'pluck':
      // 현을 세 번 뜯는다. 새 초식을 깨쳤을 때
      renderPatch(ctx, out, 'note', at);
      tone(ctx, out, at + 0.13, { type: 'triangle', from: 440, gain: 0.2, decay: 0.8 });
      tone(ctx, out, at + 0.26, { type: 'triangle', from: 587.3, gain: 0.16, decay: 1.0 });
      break;
    case 'note':
      // 현을 한 번 뜯는다. 경맥을 뚫었을 때
      tone(ctx, out, at, { type: 'triangle', from: 293.7, gain: 0.22, decay: 0.7 });
      tone(ctx, out, at, { from: 587.3, gain: 0.05, decay: 0.3 });
      noise(ctx, out, at, { kind: 'highpass', from: 2500, gain: 0.04, decay: 0.015 });
      break;
    case 'thud':
      // 졌을 때의 둔한 소리
      tone(ctx, out, at, { from: 140, to: 50, gain: 0.3, decay: 0.3 });
      break;
  }
}

export class Sound {
  private ctx: AudioContext | null = null;
  private out: AudioNode | null = null;
  private level: SoundLevel = loadLevel();
  private readonly last = new Map<Patch, number>();

  constructor() {
    // 브라우저는 화면을 한 번 누르기 전에는 소리를 내지 않는다. 처음 누를 때 소리 낼 준비를 한다
    const wake = () => this.wake();
    window.addEventListener('pointerdown', wake, { passive: true });
    window.addEventListener('keydown', wake, { passive: true });
  }

  getLevel(): SoundLevel {
    return this.level;
  }

  setLevel(level: SoundLevel): void {
    this.level = level;
    try {
      window.localStorage.setItem(STORE_KEY, String(level));
    } catch {
      // 저장소를 쓸 수 없으면 이번에만 그 설정으로 돈다
    }
    if (level > 0) {
      this.wake();
      // 무엇을 골랐는지 들려준다
      this.play('bell');
    }
  }

  private wake(): void {
    if (this.level === 0) return;
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext;
        if (!Ctx) return;
        this.ctx = new Ctx();
        // 여러 소리가 겹쳐도 찢어지지 않게 누른다
        const squash = this.ctx.createDynamicsCompressor();
        squash.threshold.value = -14;
        squash.ratio.value = 6;
        const master = this.ctx.createGain();
        master.gain.value = MASTER;
        squash.connect(master).connect(this.ctx.destination);
        this.out = squash;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      // 소리를 낼 수 없는 환경이면 소리 없이 돈다
      this.ctx = null;
      this.out = null;
    }
  }

  /** 소리 하나를 낸다. need는 이 소리가 나는 가장 낮은 설정이다 */
  play(patch: Patch, need: SoundLevel = 1): void {
    if (this.level < need || !this.ctx || !this.out) return;
    if (this.ctx.state !== 'running' || document.visibilityState === 'hidden') return;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(patch) ?? -100) < GAP[patch]) return;
    this.last.set(patch, now);
    try {
      renderPatch(this.ctx, this.out, patch, now + 0.005);
    } catch {
      // 소리 하나가 실패해도 게임은 그대로 돈다
    }
  }

  /** 검이 닿았다. 무대가 타격의 박자에 맞춰 부른다 */
  hit(): void {
    this.play('hit', 2);
  }

  /** 무공을 직접 강화했다 */
  tap(): void {
    this.play('tap', 2);
  }

  /** 코어의 사건에 맞는 소리를 낸다. state는 사건이 일어난 뒤의 상태다 */
  onEvents(events: GameEvent[], state: GameState): void {
    if (this.level === 0) return;
    for (const e of events) {
      switch (e.type) {
        case 'breakthrough':
          // 환골탈태한 뒤 다시 오르는 길에서는 징을 치지 않는다. 올라 본 가장 높은 경지에 닿을 때만 친다
          if (e.stage >= state.peak) this.play('gong');
          break;
        case 'rebirth':
        case 'summit':
          this.play('bigGong');
          break;
        case 'unlock':
        case 'manual':
        case 'relic':
        case 'spring':
        case 'forge':
        case 'tierUnlock':
          this.play('bell');
          break;
        case 'fortune':
          if (e.phase === 'appear') this.play('chime');
          else if (e.phase === 'taken') this.play('bell');
          break;
        case 'milestone':
          if (e.first) this.play('pluck');
          break;
        case 'meridian':
          this.play('note');
          break;
        case 'conquest':
          this.play('drum');
          this.play('bell');
          break;
        case 'tourEnd':
          this.play('drum');
          if (e.improved) this.play('bell');
          break;
        case 'ultimate':
          this.play('ult', 2);
          break;
        case 'duelEnd':
          if (e.repeat) break;
          this.play(e.won ? 'drum' : 'thud', 2);
          break;
        case 'recruit':
        case 'hall':
        case 'elixir':
        case 'studyStart':
        case 'exploreStart':
        case 'warStart':
        case 'tourStart':
          this.play('tap', 2);
          break;
        default:
          break;
      }
    }
  }
}
