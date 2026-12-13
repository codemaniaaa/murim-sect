/**
 * 소리. 받은 효과음 파일이 있으면 그것을 틀고, 없는 소리는 Web Audio로 그 자리에서 만든다.
 * 합성음은 징, 북, 풍경, 현악기의 뜯는 소리처럼 들리게 사인파와 잡음을 몇 겹 겹친 것이다.
 * 코어의 사건을 받아 어떤 소리를 낼지 고르고, 같은 소리가 지나치게 겹치지 않게 사이를 둔다.
 */
import { Ambience, type AmbienceName, type AmbienceTrack } from './ambience';
import type { GameEvent, GameState } from './core/game';
import { HIDE_SECONDS, Music, type World } from './music';
import manifest from './sfx.json';
import { PATCHES, type Patch } from './sfx-names';
import { cueFor, playOvertones, score, FIRST_VICTORY_BEAT_MS, isDuelCue, type Cue, type Audition, type DuelCue } from './resonance';
import { playDuelSound } from './duel-sound';
import { noise, tone } from './synth';
import { prefersCalm } from './timing';

export { PATCHES, type Patch };

/** 0은 끔, 1은 큰 순간만(돌파, 해금, 초식 같은 것), 2는 타격과 버튼까지 모두 */
export type SoundLevel = 0 | 1 | 2;

/** 가공 스크립트가 적어 둔 효과음 파일. 소리마다 여러 벌일 수 있다 */
const FILES: Partial<Record<Patch, string[]>> = manifest.files;

const STORE_KEY = 'murim-sect-sound';
const VOLUME_KEY = 'murim-sect-volume';
/** 효과음을 끈 동안에도 '큰 순간에만'을 골라 둔 것을 기억한다. 다시 켜면 고른 대로 난다 */
const MOMENTS_KEY = 'murim-sect-sound-moments';
/** 모든 소리. 머리 줄의 단추로 껐다 켠다. 꺼도 효과음, 환경음, 음악의 설정은 그대로 남는다 */
const MUTE_KEY = 'murim-sect-mute';

/**
 * 효과음의 설정을 켬과 '큰 순간에만'으로 나눠 읽는다. 적힌 것이 없으면 켜고 큰 순간에만 울린다(전부터의 처음 값).
 * 꺼 둔 때에는 따로 적어 둔 '큰 순간에만'을 읽는다
 */
export function readEffects(level: string | null, moments: string | null): { on: boolean; moments: boolean } {
  if (level === '2') return { on: true, moments: false };
  if (level === '0') return { on: false, moments: moments === '1' };
  return { on: true, moments: true };
}

/** 켬과 '큰 순간에만'을 소리의 단계로 바꾼다 */
export function effectsLevel(on: boolean, moments: boolean): SoundLevel {
  return !on ? 0 : moments ? 1 : 2;
}
/**
 * 음량은 0부터 100까지 고른다. 처음 값은 70이고, 음량을 따로 고를 수 없던 때와 같은 크기다.
 * 귀는 소리의 세기를 고르게 느끼지 않아서 고른 값의 제곱으로 키운다. 100이면 처음 값의 두 배쯤이다.
 */
export const VOLUME_DEFAULT = 70;

function gainFor(volume: number): number {
  return (Math.max(0, Math.min(100, volume)) / 100) ** 2;
}

function loadVolume(): number {
  try {
    const saved = window.localStorage.getItem(VOLUME_KEY);
    const value = saved === null ? NaN : Number(saved);
    return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : VOLUME_DEFAULT;
  } catch {
    return VOLUME_DEFAULT;
  }
}
/**
 * 배경 소리. 사건이 없는 동안에도 깔리는 환경음과, 쉬어 가며 나는 음악이다. 효과음과 따로 켜고 끄고, 음량도 따로다.
 * 환경음과 음악도 저마다 켜고 끈다. 처음에는 둘 다 켜져 있다.
 * 음량은 환경음과 음악을 따로 고른다. 둘 다 처음 값은 60이고 효과음보다 한참 작게 깔린다.
 */
export interface Backdrop {
  ambience: boolean;
  music: boolean;
}
const BACKDROP_KEY = 'murim-sect-backdrop';
/** 환경음과 음악을 한 막대로 맞추던 때의 음량. 따로 고른 적이 없으면 이것을 둘 다의 값으로 읽는다 */
const BACKDROP_VOLUME_KEY = 'murim-sect-backdrop-volume';
const AMBIENCE_VOLUME_KEY = 'murim-sect-ambience-volume';
const MUSIC_VOLUME_KEY = 'murim-sect-music-volume';
export const BACKDROP_VOLUME_DEFAULT = 60;
/** 배경 소리의 크기가 바뀔 때 옮겨 가는 시간(초) */
const BACKDROP_GLIDE = 0.15;
/** 모든 소리를 끌 때 효과음이 잦아드는 빠르기(초, 시정수). 뚝 끊기는 소리가 나지 않을 만큼만 둔다 */
const MUTE_GLIDE = 0.02;
/**
 * 저장소에 적는 이름. 음악이 없던 때에는 '0'과 '1'로 적었다.
 * 고르는 칸이던 때에는 음악만 켤 수 없어서 'music'이 없었다
 */
export function backdropName(b: Backdrop): string {
  return b.ambience ? (b.music ? 'all' : 'ambience') : b.music ? 'music' : 'off';
}

/**
 * 저장해 둔 배경 소리 설정을 읽는다. 적힌 것이 없으면 환경음과 음악이다.
 * 음악이 없던 때의 '1'(켬)은 그때 고를 수 있던 가장 많은 것이므로 환경음과 음악으로 읽는다.
 */
export function readBackdrop(saved: string | null): Backdrop {
  if (saved === 'off' || saved === '0') return { ambience: false, music: false };
  if (saved === 'ambience') return { ambience: true, music: false };
  if (saved === 'music') return { ambience: false, music: true };
  return { ambience: true, music: true };
}

function loadBackdrop(): Backdrop {
  try {
    return readBackdrop(window.localStorage.getItem(BACKDROP_KEY));
  } catch {
    return { ambience: true, music: true };
  }
}

/**
 * 저장해 둔 음량을 읽는다. 따로 고른 것(own)이 있으면 그것, 없으면 한 막대이던 때의 것(shared), 그것도 없으면 처음 값이다.
 */
export function readBackdropVolume(own: string | null, shared: string | null): number {
  for (const saved of [own, shared]) {
    const value = saved === null || saved === '' ? NaN : Number(saved);
    if (Number.isFinite(value)) return Math.max(0, Math.min(100, Math.round(value)));
  }
  return BACKDROP_VOLUME_DEFAULT;
}

function loadBackdropVolume(key: string): number {
  try {
    return readBackdropVolume(window.localStorage.getItem(key), window.localStorage.getItem(BACKDROP_VOLUME_KEY));
  } catch {
    return BACKDROP_VOLUME_DEFAULT;
  }
}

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
  thunder: 3,
  ascend: 3,
  forge: 0.35,
  page: 0.08,
};

/**
 * 파일로 난 소리의 크기. 가공할 때 가장 큰 순간을 같은 크기로 맞춰 두었으므로 여기서 차이를 둔다.
 * 자주 나는 소리는 작게, 드문 소리는 크게 둔다.
 * 귀로 맞춘 값이 아니다. 파일마다 가장 큰 0.3초의 세기(귀의 민감도를 반영한 A 가중)를 재서,
 * 큰 징과 징이 가장 크고 검과 목탁이 그보다 10dB쯤 작게 들리도록 셈했다. 북과 큰 징처럼 낮은 소리는
 * 같은 크기여도 작게 들려서 값이 1이다. 파일을 바꾸면 다시 재야 한다.
 */
const FILE_GAIN: Record<Patch, number> = {
  tap: 0.65,
  hit: 0.5,
  ult: 1,
  gong: 0.83,
  bigGong: 1,
  bell: 0.52,
  chime: 0.73,
  drum: 1,
  pluck: 0.66,
  note: 0.67,
  thud: 1,
  // 벼락은 큰 징만큼 크게, 차오르는 울림은 받은 소리가 높고 또렷해서 절반으로, 망치는 풍경보다 조금 작게 재어져 그대로 둔다
  thunder: 1,
  ascend: 0.52,
  forge: 1,
  // 책장 넘김은 손에 닿는 작은 소리라 목탁보다 3dB쯤 작게 들리게 둔다(가장 큰 순간 세기로 쟀다)
  page: 0.55,
};
/**
 * 여러 벌을 받은 소리에서 벌마다 더 곱하는 크기. 벌끼리 같은 크기로 들리게 맞춘다.
 * 받은 검 소리 둘은 처음 것보다 낮고 둔해서 같은 크기로 맞춰도 작게 재어졌다.
 */
const TAKE_GAIN: Record<string, number> = { 'hit-2.mp3': 1.1, 'hit-3.mp3': 1.45 };

/**
 * 틀 때마다 높이를 이만큼(비율)까지 흔든다. 같은 소리가 되풀이돼도 똑같이 들리지 않는다.
 * 음이 뚜렷한 현의 소리는 흔들지 않는다.
 */
const JITTER: Record<Patch, number> = {
  tap: 0.05,
  hit: 0.07,
  ult: 0.03,
  gong: 0.012,
  bigGong: 0.008,
  bell: 0.012,
  chime: 0.02,
  drum: 0.035,
  pluck: 0,
  note: 0,
  thud: 0.05,
  thunder: 0.02,
  ascend: 0,
  forge: 0.03,
  page: 0.06,
};
/** 가까이에서 짧게 나는 소리. 울림을 적게 싣는다 */
const NEAR: Patch[] = ['tap', 'hit', 'thud', 'page'];
/**
 * 울림으로 보내는 양. 받은 효과음에는 저마다의 울림이 이미 들어 있어서 조금만 싣는다.
 * 가까운 소리는 원래 소리보다 24dB쯤, 먼 소리는 18dB쯤 작게 울린다.
 */
const SEND_NEAR = 0.18;
const SEND_FAR = 0.35;
/** 울림이 이어지는 시간(초). 너른 마당에서 나는 소리쯤으로 둔다 */
const REVERB_SECONDS = 1.9;

/** 울림을 만드는 데 쓰는 소리. 잦아드는 잡음이다 */
function impulse(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * REVERB_SECONDS);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // 처음 몇 밀리초는 비워서 원래 소리와 겹쳐 뭉개지지 않게 한다
      const early = i < ctx.sampleRate * 0.012 ? 0 : 1;
      data[i] = (Math.random() * 2 - 1) * (1 - t) ** 3.2 * early;
    }
  }
  return buffer;
}

function loadEffects(): { on: boolean; moments: boolean } {
  try {
    return readEffects(window.localStorage.getItem(STORE_KEY), window.localStorage.getItem(MOMENTS_KEY));
  } catch {
    return { on: true, moments: true };
  }
}

function loadMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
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
    case 'thunder':
      // 벼락. 찢는 소리 뒤에 낮은 소리가 굴러간다. 천겁을 넘길 때
      noise(ctx, out, at, { kind: 'highpass', from: 1800, gain: 0.5, decay: 0.12 });
      noise(ctx, out, at + 0.02, { kind: 'lowpass', from: 900, to: 120, gain: 0.6, decay: 0.55 });
      tone(ctx, out, at, { from: 70, to: 32, gain: 0.5, attack: 0.01, decay: 2.2 });
      tone(ctx, out, at + 0.5, { from: 54, to: 30, gain: 0.3, attack: 0.2, decay: 1.8 });
      break;
    case 'ascend':
      // 위로 차오르는 맑은 소리. 등선할 때와 선계의 문이 열릴 때
      tone(ctx, out, at, { from: 220, to: 660, gain: 0.16, attack: 1.1, decay: 1.2 });
      tone(ctx, out, at, { from: 330, to: 990, gain: 0.1, attack: 1.2, decay: 1.2 });
      tone(ctx, out, at + 0.9, { type: 'triangle', from: 1320, to: 1980, gain: 0.05, attack: 0.5, decay: 1.2 });
      break;
    case 'forge':
      // 모루 위의 쇠를 망치로 친다. 병기와 법보를 벼릴 때
      noise(ctx, out, at, { kind: 'highpass', from: 3000, gain: 0.2, decay: 0.03 });
      tone(ctx, out, at, { from: 1760, gain: 0.2, decay: 0.35 });
      tone(ctx, out, at, { from: 2637, gain: 0.12, decay: 0.25 });
      tone(ctx, out, at, { type: 'triangle', from: 440, to: 400, gain: 0.12, decay: 0.12 });
      break;
    case 'page':
      // 한지 한 장을 넘긴다. 바스락하는 높은 잡음 두 번이다
      noise(ctx, out, at, { kind: 'bandpass', from: 2600, to: 1500, q: 0.7, gain: 0.05, decay: 0.08 });
      noise(ctx, out, at + 0.07, { kind: 'highpass', from: 3500, gain: 0.03, decay: 0.12 });
      break;
  }
}

/**
 * 사건 하나에 나는 소리들. need는 그 소리가 나기 시작하는 소리 설정이다(1은 큰 순간만, 2는 모두).
 * state는 사건이 일어난 뒤의 상태다.
 */
export function soundsFor(e: GameEvent, state: Pick<GameState, 'peak'>): { patch: Patch; need: SoundLevel }[] {
  const out: { patch: Patch; need: SoundLevel }[] = [];
  switch (e.type) {
    case 'breakthrough':
      // 환골탈태한 뒤 다시 오르는 길에서는 징을 치지 않는다. 올라 본 가장 높은 경지에 닿을 때만 친다
      if (e.stage >= state.peak) out.push({ patch: 'gong', need: 1 });
      break;
    case 'rebirth':
    case 'summit':
      out.push({ patch: 'bigGong', need: 1 });
      break;
    case 'tribulation':
    case 'lightningTemper':
      // 번개가 떨어진다. 징이 아니라 벼락이다
      out.push({ patch: 'thunder', need: 1 });
      break;
    case 'ascend':
    case 'trueSummit':
      // 등선할 때와 선계의 문이 열릴 때는 위로 차오르는 소리다
      out.push({ patch: 'ascend', need: 1 });
      break;
    case 'root':
      out.push({ patch: 'note', need: 2 });
      break;
    case 'unlock':
    case 'manual':
    case 'relic':
    case 'spring':
    case 'tierUnlock':
      out.push({ patch: 'bell', need: 1 });
      break;
    case 'forge':
    case 'artifact':
    case 'guard':
      // 병기, 법보, 호심경을 벼렸다. 망치 소리다
      out.push({ patch: 'forge', need: 1 });
      break;
    case 'pill':
      out.push({ patch: 'note', need: 2 });
      break;
    case 'fortune':
      if (e.phase === 'appear') {
        out.push({ patch: 'chime', need: 1 });
        if (e.rare) out.push({ patch: 'bell', need: 1 });
      } else if (e.phase === 'taken') {
        out.push({ patch: e.rare ? 'chime' : 'bell', need: 1 });
      }
      break;
    case 'achievement':
      out.push({ patch: 'bell', need: 1 });
      break;
    case 'milestone':
      if (e.first) out.push({ patch: 'pluck', need: 1 });
      break;
    case 'beast':
      if (e.milestone) out.push({ patch: 'pluck', need: 1 });
      break;
    case 'meridian':
    case 'spiritVein':
    case 'artifactRefine':
      out.push({ patch: 'note', need: 1 });
      break;
    case 'conquest':
    case 'branch':
      out.push({ patch: 'drum', need: 1 });
      out.push({ patch: 'bell', need: 1 });
      break;
    case 'seal':
      // 금제를 넘겼다. 북과 종을 함께 울린다
      out.push({ patch: 'drum', need: 1 });
      out.push({ patch: 'bell', need: 1 });
      break;
    case 'sealLift':
      out.push({ patch: 'tap', need: 1 });
      break;
    case 'tourEnd':
      out.push({ patch: 'drum', need: 1 });
      if (e.improved) out.push({ patch: 'bell', need: 1 });
      break;
    case 'ultimate':
      out.push({ patch: 'ult', need: 2 });
      break;
    case 'duelEnd':
      if (e.repeat) break;
      out.push({ patch: e.won ? 'drum' : 'thud', need: 2 });
      break;
    case 'recruit':
    case 'hall':
    case 'elixir':
    case 'studyStart':
    case 'exploreStart':
    case 'warStart':
    case 'branchStart':
    case 'tourStart':
      out.push({ patch: 'tap', need: 2 });
      break;
    default:
      break;
  }
  return out;
}

export class Sound {
  private ctx: AudioContext | null = null;
  /** 가까운 소리와 먼 소리가 들어가는 곳. 울림으로 보내는 양만 다르다 */
  private near: GainNode | null = null;
  private far: GainNode | null = null;
  private nearOut: AudioNode | null = null;
  private farOut: AudioNode | null = null;
  private auditionBus: GainNode | null = null;
  private effects = loadEffects();
  private muted = loadMuted();
  private volume = loadVolume();
  private master: GainNode | null = null;
  private readonly last = new Map<Patch | 'evade', number>();
  private readonly lastReward = new Map<Cue, number>();
  /** 받아서 풀어 둔 효과음. 다 받기 전이나 받지 못한 소리는 합성음으로 난다 */
  private readonly buffers = new Map<Patch, { buffer: AudioBuffer; gain: number }[]>();
  private loading = false;
  /** 배경 소리. 효과음의 크기와 울림을 거치지 않고 따로 나간다 */
  private backdrop: Backdrop = loadBackdrop();
  private ambienceVolume = loadBackdropVolume(AMBIENCE_VOLUME_KEY);
  private musicVolume = loadBackdropVolume(MUSIC_VOLUME_KEY);
  private ambienceOut: GainNode | null = null;
  private musicOut: GainNode | null = null;
  /** 큰 승리의 여백. 사용자가 정한 두 배경 음량은 건드리지 않는다. */
  private backdropMix: GainNode | null = null;
  private ambience: Ambience | null = null;
  private music: Music | null = null;
  /** 지금 무대에 어울리는 환경음과 음악의 세계. 게임이 알려 준다 */
  private scene: AmbienceName | null = null;
  private print: number | null = null;
  private world: World | null = null;
  /** AudioContext가 running이 되면 떼어 낼 초기 깨우기 리스너 */
  private readonly onWake = () => this.wake();
  private readonly onVisibility = () => this.onVisibilityChange();
  private wakeListening = false;
  /** 진행 중인 resume() 요청. 완료 전 들어온 첫 조작음을 1회 이어 내는 데 쓴다 */
  private resuming: Promise<void> | null = null;
  /** resume() 완료를 기다리는 효과음 1건. 탭이 숨겨지거나 음소거되면 즉시 비운다 */
  private pending: { patch: Patch; need: SoundLevel } | null = null;

  constructor() {
    // 브라우저는 화면을 한 번 누르기 전에는 소리를 내지 않는다. 처음 누를 때 소리 낼 준비를 한다
    this.listenWake();
    // 다른 탭으로 가면 환경음이 잦아들고 음악이 멈춘다. 돌아오면 다시 난다
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private listenWake(): void {
    if (this.wakeListening) return;
    this.wakeListening = true;
    window.addEventListener('pointerdown', this.onWake, { passive: true });
    window.addEventListener('keydown', this.onWake, { passive: true });
  }

  private unlistenWake(): void {
    if (!this.wakeListening) return;
    this.wakeListening = false;
    window.removeEventListener('pointerdown', this.onWake);
    window.removeEventListener('keydown', this.onWake);
  }

  private onVisibilityChange(): void {
    if (document.visibilityState === 'hidden') this.quietEffects();
    this.syncBackdrop();
  }

  private onStateChange(): void {
    if (!this.ctx) return;
    if (this.ctx.state === 'running') {
      this.onRunning();
      return;
    }
    if (this.ctx.state !== 'closed') this.listenWake();
    this.syncBackdrop();
  }

  private onRunning(): void {
    this.unlistenWake();
    this.syncBackdrop();
    this.flushPending();
  }

  private flushPending(): void {
    const pending = this.pending;
    this.pending = null;
    if (!pending || !this.ctx || this.ctx.state !== 'running') return;
    if (document.visibilityState === 'hidden') return;
    if (this.level < pending.need) return;
    this.play(pending.patch, pending.need);
  }

  getBackdrop(): Backdrop {
    return { ...this.backdrop };
  }

  /** 환경음과 음악을 저마다 켜고 끈다 */
  setBackdrop(next: Backdrop): void {
    // 하나를 끌 때도 모든 소리를 끌 때처럼 바로 멎는다
    const off = (this.backdrop.ambience && !next.ambience) || (this.backdrop.music && !next.music);
    this.backdrop = { ...next };
    this.keepText(BACKDROP_KEY, backdropName(next));
    // 끈 것을 먼저 짧게 거두고 나서 깨운다. 깨우기가 먼저 맞추면 장면이 바뀔 때의 긴 시간(음악 4초)으로 잦아들어서,
    // 환경음을 켜 둔 채 음악을 껐다가 곧바로 켜면 앞의 곡과 새 곡이 함께 들렸다
    this.syncBackdrop(off ? HIDE_SECONDS : undefined);
    if (next.ambience || next.music) this.wake();
  }

  /** 효과음이 나는 단계. 모든 소리를 꺼 두면 0이다 */
  private get level(): SoundLevel {
    return this.muted ? 0 : effectsLevel(this.effects.on, this.effects.moments);
  }

  /** 지금 나는 배경 소리. 모든 소리를 꺼 두면 아무것도 나지 않는다 */
  private get liveBackdrop(): Backdrop {
    return this.muted ? { ambience: false, music: false } : this.backdrop;
  }

  isMuted(): boolean {
    return this.muted;
  }

  /** 모든 소리를 껐다 켠다. 효과음, 환경음, 음악의 설정은 건드리지 않는다 */
  setMuted(muted: boolean): void {
    this.muted = muted;
    this.keepText(MUTE_KEY, muted ? '1' : '0');
    // 끌 때는 바로 멎어야 한다. 장면이 바뀔 때처럼 환경음을 3초, 음악을 4초에 걸쳐 잦아들게 하면
    // 껐는데도 한참 들려서 꺼지지 않은 것처럼 느껴졌다(사용자가 짚었다). 탭을 가릴 때와 같이 아주 짧게 잦아든다.
    // 울리고 있던 효과음도 같이 끊는다
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : gainFor(this.volume), this.ctx.currentTime, MUTE_GLIDE);
    if (muted) {
      this.quietEffects();
    } else {
      this.wake();
      this.play('bell');
    }
    this.syncBackdrop(muted ? HIDE_SECONDS : undefined);
  }

  private keepText(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // 저장소를 쓸 수 없으면 이번에만 그 설정으로 돈다
    }
  }

  getAmbienceVolume(): number {
    return this.ambienceVolume;
  }

  /** 환경음의 음량을 바꾼다. 깔려 있는 소리가 바로 따라 바뀌므로 따로 들려주지 않는다 */
  setAmbienceVolume(volume: number): void {
    this.ambienceVolume = Math.max(0, Math.min(100, Math.round(volume)));
    this.keep(AMBIENCE_VOLUME_KEY, this.ambienceVolume);
    if (this.ambienceOut && this.ctx) this.ambienceOut.gain.setTargetAtTime(gainFor(this.ambienceVolume), this.ctx.currentTime, BACKDROP_GLIDE);
    if (this.print !== null) this.syncBackdrop();
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  /** 음악의 음량을 바꾼다. 나고 있는 곡이 바로 따라 바뀐다. 쉬는 중이면 다음 곡부터 그 크기로 난다 */
  setMusicVolume(volume: number): void {
    this.musicVolume = Math.max(0, Math.min(100, Math.round(volume)));
    this.keep(MUSIC_VOLUME_KEY, this.musicVolume);
    if (this.musicOut && this.ctx) this.musicOut.gain.setTargetAtTime(gainFor(this.musicVolume), this.ctx.currentTime, BACKDROP_GLIDE);
  }

  private keep(key: string, value: number): void {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      // 저장소를 쓸 수 없으면 이번에만 그 크기로 난다
    }
  }

  /**
   * 지금 무대에 어울리는 환경음과 음악의 세계를 알린다. 게임이 화면을 그릴 때마다 부른다. 같은 것을 거듭 알려도 된다
   */
  setScene(scene: AmbienceName | null, world: World | null): void {
    if (scene === this.scene && world === this.world) return;
    this.scene = scene;
    this.world = world;
    this.syncBackdrop();
  }

  /** 감상 중에도 화면 뒤의 무대는 바뀔 수 있으므로 따로 기억한다. */
  setAfterword(print: number | null): void {
    if (print === this.print) return;
    this.print = print;
    this.syncBackdrop();
  }

  /** 지금 깔려 있는 환경음. 화면 없이 확인할 때 쓴다 */
  playing(): AmbienceTrack | null {
    return this.ambience?.current() ?? null;
  }

  /** 음악의 상태와, 곡이나 쉬는 시간을 건너뛰는 것. 화면 없이 확인할 때 쓴다 */
  musicState(): ReturnType<Music['state']> | null {
    return this.music?.state() ?? null;
  }

  musicHurry(): void {
    this.music?.hurry();
  }

  /** 환경음과 음악이 나가는 크기(0~1). 화면 없이 확인할 때 쓴다 */
  backdropGains(): { ambience: number; music: number } | null {
    return this.ambienceOut && this.musicOut ? { ambience: this.ambienceOut.gain.value, music: this.musicOut.gain.value } : null;
  }

  /**
   * 고른 설정대로 환경음과 음악을 맞춘다. 소리를 낼 수 있을 때에만 난다.
   * 탭이 가려지면 환경음은 곧바로 잦아들어 멎고, 음악은 그 자리에서 멈췄다가 돌아오면 이어서 난다.
   * 가려질 때는 음악과 같이 아주 짧게 잦아든다. 장면이 바뀔 때는 천천히 넘긴다
   */
  private syncBackdrop(fade?: number): void {
    if (!this.ctx || !this.ambience || !this.music) return;
    const live = this.ctx.state === 'running';
    const hidden = document.visibilityState === 'hidden';
    const on = this.liveBackdrop;
    const track: AmbienceTrack | null = this.print !== null && this.scene
      ? this.ambienceVolume > 0 ? `afterword-${this.print}` : null
      : this.scene;
    this.ambience.set(on.ambience && live && !hidden ? track : null, hidden ? HIDE_SECONDS : fade);
    this.music.hold(hidden);
    this.music.set(on.music && live ? this.world : null, fade);
  }

  /** 효과음의 켬과 '큰 순간에만' */
  getEffects(): { on: boolean; moments: boolean } {
    return { ...this.effects };
  }

  setEffects(next: { on: boolean; moments: boolean }): void {
    const wasOn = this.effects.on;
    this.effects = { ...next };
    this.keepText(STORE_KEY, String(effectsLevel(next.on, next.moments)));
    this.keepText(MOMENTS_KEY, next.moments ? '1' : '0');
    if (!next.on || (this.pending && this.level < this.pending.need)) this.pending = null;
    if (!next.on) this.quietEffects();
    // 켰을 때만 무엇이 나는지 한 번 들려준다
    if (next.on && !wasOn) {
      this.wake();
      this.play('bell');
    }
  }

  getVolume(): number {
    return this.volume;
  }

  /**
   * 음량을 바꾼다. 막대를 끄는 동안에는 크기만 바꾸고, 손을 떼면(preview) 바뀐 크기로 소리를 한 번 들려준다.
   */
  setVolume(volume: number, preview = false): void {
    this.volume = Math.max(0, Math.min(100, Math.round(volume)));
    if (!this.volume) this.quietEffects();
    try {
      window.localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // 저장소를 쓸 수 없으면 이번에만 그 크기로 난다
    }
    // 뚝 끊기는 소리가 나지 않게 아주 짧게 옮겨 간다. 꺼 둔 동안에도 크기는 맞춰 두어 켜면 고른 크기로 난다
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : gainFor(this.volume), this.ctx.currentTime, 0.02);
    if (this.level === 0) return;
    this.wake();
    if (preview) this.play('bell');
  }

  private wake(): void {
    const back = this.liveBackdrop;
    if (this.level === 0 && !back.ambience && !back.music) return;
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
        master.gain.value = this.muted ? 0 : gainFor(this.volume);
        squash.connect(master).connect(this.ctx.destination);
        this.master = master;
        // 울림. 소리마다 조금씩 실어서 한 공간에서 나는 것처럼 들리게 한다
        const reverb = this.ctx.createConvolver();
        reverb.buffer = impulse(this.ctx);
        reverb.connect(squash);
        const bus = (send: number): AudioNode => {
          const input = this.ctx!.createGain();
          const wet = this.ctx!.createGain();
          wet.gain.value = send;
          input.connect(squash);
          input.connect(wet).connect(reverb);
          return input;
        };
        this.nearOut = bus(SEND_NEAR);
        this.farOut = bus(SEND_FAR);
        this.newInputs();
        // 배경 소리는 효과음의 크기, 누름, 울림을 거치지 않는다
        // 환경음과 음악은 음량을 따로 고르므로 나가는 길도 따로다
        this.backdropMix = this.ctx.createGain();
        this.backdropMix.connect(this.ctx.destination);
        const ambienceOut = this.ctx.createGain();
        ambienceOut.gain.value = gainFor(this.ambienceVolume);
        ambienceOut.connect(this.backdropMix);
        this.ambienceOut = ambienceOut;
        this.ambience = new Ambience(this.ctx, ambienceOut);
        const musicOut = this.ctx.createGain();
        musicOut.gain.value = gainFor(this.musicVolume);
        musicOut.connect(this.backdropMix);
        this.musicOut = musicOut;
        this.music = new Music(this.ctx, musicOut);
        this.ctx.addEventListener('statechange', () => this.onStateChange());
        void this.loadFiles(this.ctx);
      }
      if (this.ctx.state === 'running') {
        this.onRunning();
      } else if (this.ctx.state !== 'closed') {
        const ctx = this.ctx;
        const attempt = Promise.resolve(ctx.resume());
        this.resuming = attempt;
        this.syncBackdrop();
        void attempt.then(
          () => {
            if (this.resuming === attempt) this.resuming = null;
            if (this.ctx !== ctx) return;
            if (ctx.state === 'running') this.onRunning();
            else if (this.resuming === null) this.pending = null;
          },
          () => {
            if (this.resuming === attempt) {
              this.resuming = null;
              this.pending = null;
            }
          },
        );
      } else {
        this.syncBackdrop();
      }
    } catch {
      // 소리를 낼 수 없는 환경이면 소리 없이 돈다
      this.ctx = null;
      this.near = null;
      this.far = null;
      this.master = null;
      this.ambienceOut = null;
      this.musicOut = null;
      this.backdropMix = null;
      this.ambience = null;
      this.music = null;
      this.resuming = null;
      this.pending = null;
    }
  }

  /** 효과음 파일을 받아서 풀어 둔다. 받지 못한 소리는 합성음으로 남는다 */
  private async loadFiles(ctx: AudioContext): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    await Promise.all(
      PATCHES.flatMap((patch) =>
        (FILES[patch] ?? []).map(async (file) => {
          try {
            const response = await fetch(`${import.meta.env.BASE_URL}assets/sfx/${file}`);
            if (!response.ok) return;
            const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
            const list = this.buffers.get(patch) ?? [];
            list.push({ buffer, gain: TAKE_GAIN[file] ?? 1 });
            this.buffers.set(patch, list);
          } catch {
            // 파일 하나를 못 받아도 그 소리만 합성음으로 난다
          }
        }),
      ),
    );
  }

  /** 파일로 나는 소리의 이름. 화면 없이 확인할 때 쓴다 */
  loaded(): Patch[] {
    return PATCHES.filter((patch) => (this.buffers.get(patch)?.length ?? 0) > 0);
  }

  private newInputs(): void {
    if (!this.ctx || !this.nearOut || !this.farOut) return;
    this.near = this.ctx.createGain();
    this.far = this.ctx.createGain();
    this.near.connect(this.nearOut);
    this.far.connect(this.farOut);
  }

  /** 끈 사이에 예약한 음이 다시 켜자마자 울리지 않도록 이전 입력은 닫아 둔다. */
  private quietEffects(): void {
    this.pending = null;
    this.stopPreview();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const input of [this.near, this.far]) input?.gain.setTargetAtTime(0, now, .008);
    this.newInputs();
    this.last.clear();
    this.lastReward.clear();
    const mix = this.backdropMix?.gain;
    mix?.cancelScheduledValues(now);
    mix?.setTargetAtTime(1, now, .04);
  }

  /** 소리 하나를 낸다. 같은 소리를 건너뛰면 그에 붙는 강조음도 함께 쉰다. */
  play(patch: Patch, need: SoundLevel = 1, delay = 0, pitch = 1): boolean {
    const out = NEAR.includes(patch) ? this.near : this.far;
    if (this.level < need || !this.volume || !this.ctx || !out) return false;
    if (document.visibilityState === 'hidden') return false;
    if (this.ctx.state !== 'running') {
      // resume() 완료 전에 들어온 첫 조작음은 최신 1건만 기억해 두었다가 running이 되면 1회 낸다.
      // 큰 순간·해제 피드백(need <= 1)이 대기 중일 때는 잦은 타격음(need 2)이 덮지 않게 한다
      if (this.resuming !== null && (!this.pending || need <= this.pending.need)) {
        this.pending = { patch, need };
      }
      return false;
    }
    const now = this.ctx.currentTime;
    if (now - (this.last.get(patch) ?? -100) < GAP[patch]) return false;
    this.last.set(patch, now);
    return this.voice(patch, out, now + 0.005 + delay, pitch);
  }

  private voice(patch: Patch, out: AudioNode, at: number, pitch = 1): boolean {
    if (!this.ctx) return false;
    try {
      const takes = this.buffers.get(patch);
      if (takes && takes.length > 0) {
        // 여러 벌 가운데 하나를 골라 높이를 조금 흔들어 튼다
        const take = takes[Math.floor(Math.random() * takes.length)];
        const source = this.ctx.createBufferSource();
        source.buffer = take.buffer;
        source.playbackRate.value = pitch * (1 + (Math.random() * 2 - 1) * JITTER[patch]);
        const amp = this.ctx.createGain();
        amp.gain.value = FILE_GAIN[patch] * take.gain;
        source.connect(amp).connect(out);
        source.onended = () => amp.disconnect();
        source.start(at);
      } else {
        renderPatch(this.ctx, out, patch, at);
      }
      return true;
    } catch {
      // 소리 하나가 실패해도 게임은 그대로 돈다
      return false;
    }
  }

  /** 반복전은 기존 타격음만 낸다. 회피는 다음 반격의 간격을 차지하지 않는다. */
  hit(cue: Exclude<DuelCue, 'finisher'> | 'repeat', heavy = false): void {
    const bus = this.combatBus();
    if (!bus || !this.ctx) return;
    if (cue === 'repeat') {
      this.play('hit', 2);
      return;
    }
    const key = cue === 'evade' ? 'evade' : 'hit';
    const now = this.ctx.currentTime;
    if (now - (this.last.get(key) ?? -100) < GAP.hit) return;
    this.last.set(key, now);
    if (this.duelVoice(cue, bus, heavy) && heavy) this.accent('heavy');
  }

  private combatBus(): GainNode | null {
    // 복귀할 때 지난 공방을 한꺼번에 재생하지 않는다.
    return this.level === 2 && this.volume > 0 && this.ctx?.state === 'running'
      && document.visibilityState !== 'hidden' ? this.near : null;
  }

  private duelVoice(cue: DuelCue, out: AudioNode, heavy = false): boolean {
    if (!this.ctx) return false;
    const at = this.ctx.currentTime + .005;
    const steel = cue === 'sword' && this.voice('hit', out, at, heavy ? .86 : 1);
    try {
      playDuelSound(this.ctx, out, cue, at);
      return true;
    } catch {
      return steel;
    }
  }

  /** 무공을 직접 강화했다 */
  tap(): void {
    this.play('tap', 2);
  }

  /**
   * 책갈피를 넘겼다. 손으로 누른 때에만 난다. 누를 때마다 나지만 드물고 작아서 '큰 순간만'에서도 난다.
   * 설정에서 끄면 나지 않는다
   */
  turnPage(): void {
    this.play('page', 1);
  }

  private accent(cue: Cue | 'first' | 'heavy', beat = 0, out = this.near): void {
    if (!this.ctx || !out) return;
    try {
      playOvertones(this.ctx, out, cue, this.ctx.currentTime + .005, beat);
    } catch {
      // 합성을 지원하지 않아도 녹음된 효과음은 계속 난다.
    }
  }

  private duck(floor: number, release: number, hold: number): void {
    const gain = this.backdropMix?.gain;
    if (!this.ctx || !gain) return;
    const now = this.ctx.currentTime;
    const current = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(current, now);
    gain.linearRampToValueAtTime(floor, now + .045);
    gain.setValueAtTime(floor, now + hold);
    gain.linearRampToValueAtTime(1, now + release);
  }

  stopPreview(): void {
    if (!this.ctx || !this.auditionBus) return;
    this.auditionBus.gain.setTargetAtTime(0, this.ctx.currentTime, .008);
    this.auditionBus = null;
  }

  /** 미리 듣기는 실제 사건의 간격이나 배경 소리, 저장 설정을 바꾸지 않는다. */
  preview(cue: Audition): boolean {
    if (!this.level || !this.volume || document.visibilityState === 'hidden') return false;
    if (!this.ctx || this.ctx.state !== 'running') this.wake();
    if (!this.ctx || this.ctx.state !== 'running' || !this.far || !this.near) return false;
    this.stopPreview();
    const bus = this.ctx.createGain();
    this.auditionBus = bus;
    if (isDuelCue(cue)) {
      bus.connect(this.near);
      return this.duelVoice(cue, bus);
    }
    const { base, delay, beat } = score(cue, prefersCalm());
    bus.connect(this.far);
    if (!this.voice(base, bus, this.ctx.currentTime + .005 + delay)) return false;
    this.accent(cue, beat, bus);
    return true;
  }

  /** 코어의 사건에 맞는 소리를 낸다. state는 사건이 일어난 뒤의 상태다 */
  onEvents(events: GameEvent[], state: GameState): void {
    if (!events.length || this.level === 0 || !this.volume || document.visibilityState === 'hidden') return;
    const finisher = events.some(e => e.type === 'ultimate') ? null : this.combatBus();
    if (events.some((e) => e.type === 'duelEnd' && e.firstVictory)) {
      // 마지막 일격 뒤 잠시 배경을 낮춘다. 같은 틱의 업적·정상 알림도 하나의 마침음에 담는다.
      if (!this.ctx || this.ctx.state !== 'running') return;
      this.duck(.14, 1, .36);
      if (this.play('drum') && finisher) this.duelVoice('finisher', finisher);
      const beat = FIRST_VICTORY_BEAT_MS / 1000;
      this.accent('first', beat);
      const gate = events.some((e) => e.type === 'trueSummit');
      const summit = events.some((e) => e.type === 'summit');
      this.play(gate ? 'ascend' : summit ? 'bigGong' : 'chime', 1, beat);
      return;
    }
    // 한 프레임에 여러 일이 겹치면 화면에 남는 마지막 큰 사건의 선율만 연주한다.
    let selected: Cue | null = null;
    const winLevel = events.some(e => e.type === 'achievement' && e.id === 'duel-first') ? 1 : 2;
    for (const event of events) {
      const cue = cueFor(event, state.peak);
      if (cue && (cue !== 'victory' || this.level >= winLevel)) selected = cue;
    }
    if (selected) {
      const { base, delay, beat, floor, release } = score(selected, prefersCalm());
      const played = this.play(base, selected === 'victory' ? winLevel : 1, delay);
      if (played && selected === 'victory' && finisher) this.duelVoice('finisher', finisher);
      // 기연이 나타난 지 0.5초 안에 잡으면 풍경은 울리는 중이다. 획득 선율은 한 번 더할 수 있다.
      const reward = selected === 'rare' || selected === 'treasure';
      const now = this.ctx?.currentTime ?? 0;
      if (played || (reward && this.ctx?.state === 'running' && now - (this.lastReward.get(selected) ?? -1) >= GAP[base])) {
        if (reward) this.lastReward.set(selected, now);
        this.accent(selected, beat);
        this.duck(floor, release, beat + .11);
      }
    }
    for (const e of events) {
      if (selected && (cueFor(e, state.peak) || e.type === 'achievement' || e.type === 'unlock' || e.type === 'tierUnlock')) continue;
      for (const sound of soundsFor(e, state)) this.play(sound.patch, sound.need);
    }
  }
}
