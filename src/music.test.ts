import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REST_MAX, REST_MIN, WORLDS, nextTrack, restFor } from './music';
import manifest from './music.json';
import { BACKDROP_VOLUME_DEFAULT, readBackdrop, readBackdropVolume } from './sound';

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
  it('적힌 것이 없으면 환경음과 음악이다', () => {
    expect(readBackdrop(null)).toBe(2);
  });

  it('고른 것을 그대로 읽는다', () => {
    expect(readBackdrop('off')).toBe(0);
    expect(readBackdrop('ambience')).toBe(1);
    expect(readBackdrop('all')).toBe(2);
  });

  it('음악이 없던 때의 끔과 켬을 읽는다. 켬은 그때 고를 수 있던 가장 많은 것이었다', () => {
    expect(readBackdrop('0')).toBe(0);
    expect(readBackdrop('1')).toBe(2);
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
