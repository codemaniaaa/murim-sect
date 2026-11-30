import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REST_MAX, REST_MIN, WORLDS, nextTrack, restFor } from './music';
import manifest from './music.json';
import { readBackdrop } from './sound';

describe('음악', () => {
  it('세계마다 곡을 차례로 돌려 튼다', () => {
    expect(nextTrack(2, -1)).toBe(0);
    expect(nextTrack(2, 0)).toBe(1);
    expect(nextTrack(2, 1)).toBe(0);
    // 한 곡뿐이면 그 곡이고, 없으면 틀지 않는다
    expect(nextTrack(1, 0)).toBe(0);
    expect(nextTrack(0, -1)).toBe(-1);
  });

  it('곡 사이에 1분 넘게 쉰다', () => {
    expect(restFor(0)).toBe(REST_MIN);
    expect(restFor(1)).toBe(REST_MAX);
    expect(restFor(0.5)).toBe((REST_MIN + REST_MAX) / 2);
    expect(restFor(-3)).toBe(REST_MIN);
    expect(restFor(7)).toBe(REST_MAX);
    expect(REST_MIN).toBeGreaterThan(60);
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
