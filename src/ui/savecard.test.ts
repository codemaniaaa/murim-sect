import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { readPicked, saveSummary, savedAgo } from './savecard';

describe('저장 책갈피의 진행 요약', () => {
  it('경지 이름과 플레이 시간을 나눠 적는다', () => {
    const s = G.createState();
    s.time = 3600 * 2 + 60 * 5;
    const summary = saveSummary(s);
    expect(summary.stage).toBe(G.stageName(s.stage));
    expect(summary.detail).toContain('플레이');
    expect(summary.detail).not.toContain('환골탈태');
  });

  it('환골탈태를 했으면 횟수를 덧붙인다', () => {
    const s = G.createState();
    s.rebirths = 3;
    expect(saveSummary(s).detail).toContain('환골탈태 3번');
  });
});

describe('마지막 저장', () => {
  it('저장한 적이 없으면 적지 않는다', () => {
    expect(savedAgo(0, 5000)).toBe('');
  });

  it('막 저장했으면 방금이라 적는다', () => {
    expect(savedAgo(10_000, 11_000)).toBe('방금');
  });

  it('1분이 안 되면 초로, 넘으면 분으로 적는다', () => {
    expect(savedAgo(10_000, 17_000)).toBe('7초 전');
    expect(savedAgo(0 + 1, 1 + 125_000)).toBe('2분 전');
  });
});

describe('고른 파일 읽기', () => {
  const picked = (text: () => Promise<string>) => ({ files: [{ name: '무림문파.txt', text }], value: 'C:\fakepath\무림문파.txt' });

  it('읽은 글자와 파일 이름을 돌려주고 고른 것을 비운다', async () => {
    const input = picked(async () => 'MURIM-abc');
    expect(await readPicked(input)).toEqual({ name: '무림문파.txt', text: 'MURIM-abc' });
    expect(input.value).toBe('');
  });

  it('읽지 못해도 던지지 않고 고른 것을 비운다. 같은 파일을 다시 고를 수 있다', async () => {
    const input = picked(async () => {
      throw new Error('읽기 실패');
    });
    expect(await readPicked(input)).toEqual({ name: '무림문파.txt', text: null });
    expect(input.value).toBe('');
  });

  it('이전 파일을 늦게 읽어도 그사이의 선택을 지우지 않는다', async () => {
    const input = picked(async () => '첫 번째');
    const reading = readPicked(input);
    expect(input.value).toBe('');
    input.value = '두 번째';
    await reading;
    expect(input.value).toBe('두 번째');
  });

  it('고른 것이 없으면 아무것도 하지 않는다', async () => {
    expect(await readPicked({ files: null, value: '' })).toBeNull();
    expect(await readPicked({ files: [], value: '' })).toBeNull();
  });
});
