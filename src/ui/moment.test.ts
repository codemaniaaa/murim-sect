import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import { MOMENT_KINDS, MOMENT_TIMING } from '../timing';
import { MOMENTS, momentOf } from './moment';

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
