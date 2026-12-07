import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { MOMENT_KINDS, MOMENT_TIMING } from '../timing';
import { MOMENTS, momentOf, scrollStepOf } from './moment';

describe('큰 순간', () => {
  it('넷이고 이야기의 차례로 놓인다', () => {
    expect(MOMENTS.map((m) => m.id)).toEqual(['rebirth', 'summit', 'ascend', 'kalpa']);
  });

  it('이름이 강호 기록의 열쇠와 같다. 그 일을 이룬 때를 거기서 읽는다', () => {
    const s = G.createState();
    for (const m of MOMENTS) s.annals[m.id] = 60;
    const keys = G.annals(s).map((e) => e.key);
    for (const m of MOMENTS) expect(keys).toContain(m.id);
  });

  it('그림이 모두 있다', () => {
    for (const m of MOMENTS) expect(existsSync(`public/assets/${m.file}`), m.file).toBe(true);
  });

  it('모르는 이름은 찾지 못한다', () => {
    expect(momentOf('kalpa')?.title).toBe('천겁');
    expect(momentOf('true')).toBeUndefined();
    expect(momentOf('')).toBeUndefined();
  });

  it('순간마다 알림과 같은 낙관 한자(換·頂·仙·劫)를 갖고, 시간표(MOMENT_TIMING)와 그림이 뜨는 때가 일치한다', () => {
    expect(MOMENTS.map((m) => m.seal)).toEqual(['換', '頂', '仙', '劫']);
    for (const m of MOMENTS) {
      expect(MOMENT_KINDS).toContain(m.id);
      expect(m.after).toBe(MOMENT_TIMING[m.id].pictureAt);
    }
  });
});

describe('큰 순간의 글을 글쇠로 굴리기(scrollStepOf)', () => {
  it('화살표는 조금, 쪽 글쇠는 보이는 높이보다 조금 덜 굴린다. 읽던 줄이 화면에 남는다', () => {
    expect(scrollStepOf('ArrowDown', 300)).toBeCloseTo(50, 5);
    expect(scrollStepOf('ArrowUp', 300)).toBeCloseTo(-50, 5);
    expect(scrollStepOf('PageDown', 300)).toBeCloseTo(255, 5);
    expect(scrollStepOf('PageUp', 300)).toBeCloseTo(-255, 5);
    expect(scrollStepOf('PageDown', 300)!).toBeLessThan(300);
  });

  it('Home과 End는 처음과 끝으로 간다. 걷는 단추까지 한 번에 닿는다', () => {
    expect(scrollStepOf('End', 300)).toBe(Infinity);
    expect(scrollStepOf('Home', 300)).toBe(-Infinity);
  });

  it('걷는 글쇠(Enter, 스페이스, Esc)와 Tab은 굴리는 글쇠가 아니다', () => {
    for (const key of ['Enter', ' ', 'Escape', 'Tab', 'a']) expect(scrollStepOf(key, 300)).toBeNull();
  });
});
