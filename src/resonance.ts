import { SUBSTAGE_NAMES } from './core/balance';
import type { GameEvent } from './core/game';
import { MOMENT_TIMING } from './timing';
import type { Patch } from './sfx-names';

const moments = {
  major: { label: '경지 돌파', file: 'break-sun.webp' },
  victory: { label: '비무 승리', file: 'victory-crane.webp' },
  rare: { label: '희귀 기연', file: 'folio-desk.webp' },
  treasure: { label: '유물 획득', file: 'reward-aura.webp' },
} as const;
export const duelCards = {
  sword: { label: '검기', file: 'duel-sound-sword.webp' },
  palm: { label: '장풍', file: 'duel-sound-palm.webp' },
  qi: { label: '기공', file: 'duel-sound-qi.webp' },
  evade: { label: '회피', file: 'duel-sound-evade.webp' },
  counter: { label: '반격', file: 'duel-sound-counter.webp' },
  finisher: { label: '결정타', file: 'duel-sound-finisher.webp' },
} as const;
export const audition = { ...moments, ...duelCards };
export type DuelCue = keyof typeof duelCards;
export type Audition = keyof typeof audition;
export type Cue = keyof typeof moments | 'minor';
export function isDuelCue(cue: Audition): cue is DuelCue {
  return cue in duelCards;
}
// 결정타 두 번째 획은 455밀리초 중 8.5% 지점에서 시작한다.
export const FINISHER_MS = 455;
export const FINISHER_CROSS = .085;
export const VICTORY_BEAT_MS = 230;
export const FIRST_VICTORY_BEAT_MS = 320;
export const FORTUNE_BEAT_MS = 560;
export const TREASURE_BEAT_MS = 360;

/** 코어 시간에는 손대지 않는다. 화면의 낙관과 음표는 같은 시각을 기준으로 삼는다. */
export function cueFor(e: GameEvent, peak: number): Cue | null {
  if (e.type === 'breakthrough' && e.stage >= peak) return e.stage % SUBSTAGE_NAMES.length ? 'minor' : 'major';
  if (e.type === 'duelEnd' && e.won && !e.repeat && !e.firstVictory) return 'victory';
  if (e.type === 'fortune' && e.phase === 'taken' && e.rare) return 'rare';
  if (e.type === 'relic') return 'treasure';
  return null;
}

export function score(cue: Cue, calm: boolean): { base: Patch; delay: number; beat: number; floor: number; release: number } {
  switch (cue) {
    case 'minor':
    case 'major': {
      const beat = calm ? 0 : MOMENT_TIMING[cue].stampAt / 1000;
      return { base: 'gong', delay: beat, beat, floor: cue === 'major' ? .38 : .72, release: beat + .62 };
    }
    case 'victory': return { base: 'drum', delay: 0, beat: VICTORY_BEAT_MS / 1000, floor: .66, release: .62 };
    case 'rare': return { base: 'chime', delay: 0, beat: FORTUNE_BEAT_MS / 1000, floor: .48, release: 1.06 };
    case 'treasure': return { base: 'bell', delay: 0, beat: TREASURE_BEAT_MS / 1000, floor: .55, release: .92 };
  }
}

/** 울림통과 현의 배음. 각 배음은 서로 다른 속도로 잦아들며 높은 음일수록 먼저 사라진다. */
export function playOvertones(ctx: BaseAudioContext, bus: AudioNode, cue: Cue | 'heavy' | 'first', at: number, beat = 0) {
  function partial(out: AudioNode, t: number, from: number, hz: number, volume: number, attack: number, life: number) {
    const voice = ctx.createOscillator();
    const amp = ctx.createGain();
    voice.frequency.setValueAtTime(from, t);
    if (from !== hz) voice.frequency.exponentialRampToValueAtTime(hz, t + Math.min(.065, life * .35));
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(volume, t + attack);
    amp.gain.exponentialRampToValueAtTime(.00006, t + life);
    amp.gain.linearRampToValueAtTime(0, t + life + .012);
    voice.connect(amp).connect(out);
    voice.start(t);
    voice.stop(t + life + .015);
  }

  function note(delay: number, hz: number, strength: number, pan: number, glass = false) {
    const t = at + delay;
    let out = bus;
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      stereo.connect(bus);
      out = stereo;
    }
    if (glass) {
      partial(out, t, hz, hz, strength, .004, 1.42);
      partial(out, t, hz * 1.004, hz * 1.004, strength * .34, .009, 1.05);
      partial(out, t, hz * 2.72, hz * 2.72, strength * .23, .002, .47);
      partial(out, t, hz * 4.13, hz * 4.13, strength * .09, .002, .21);
    } else {
      partial(out, t, hz * 1.028, hz, strength, .005, .93);
      partial(out, t, hz * 2.025, hz * 2.003, strength * .5, .003, .45);
      partial(out, t, hz * 3.08, hz * 3.01, strength * .24, .002, .27);
      partial(out, t, hz * 5.06, hz * 5.06, strength * .12, .002, .095);
    }
  }

  function strike(t: number, power: number) {
    partial(bus, at + t, 196, 76, power, .004, .35);
    partial(bus, at + t, 324, 149, power * .57, .003, .22);
    partial(bus, at + t, 684, 310, power * .17, .002, .077);
  }

  switch (cue) {
    case 'major':
    case 'minor':
      if (beat) {
        note(0, 220, .086, -.2);
        note(beat * .37, 293.66, .079, .16);
        if (cue === 'major') {
          note(beat * .62, 440, .085, -.14);
          note(beat * .8, 587.33, .074, .22);
          partial(bus, at, 146.83, 146.83, .081, beat * .9, beat + .3);
        }
      }
      strike(beat, cue === 'major' ? .21 : .12);
      note(beat, 293.66, .11, -.08);
      if (cue === 'major') note(beat + .035, 880, .047, .18, true);
      break;
    case 'first':
    case 'victory':
      strike(0, .23);
      note(.035, 146.83, .13, -.1);
      note(beat, 293.66, .113, .1);
      note(beat + .026, 440, .084, -.24);
      if (cue === 'first') note(beat + .17, 587.33, .08, .18, true);
      break;
    case 'heavy':
      strike(0, .15);
      break;
    case 'rare':
      note(0, 659.26, .056, -.32, true);
      note(.12, 880, .049, .32, true);
      note(.225, 987.77, .046, -.18, true);
      note(.31, 1318.51, .038, .12, true);
      note(beat, 440, .09, 0);
      note(beat + .016, 1318.51, .044, 0, true);
      break;
    case 'treasure':
      note(0, 293.66, .108, -.16);
      note(.16, 369.99, .086, .2);
      note(beat, 554.37, .071, -.14, true);
      note(beat + .023, 1108.73, .043, .17, true);
      break;
  }
}
