import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REST_MAX, REST_MIN, WORLDS, nextTrack, restFor } from './music';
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
