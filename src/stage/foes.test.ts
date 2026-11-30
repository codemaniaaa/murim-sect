import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import sprites from './sprites.json';
import { foeLook } from './stage';

const ranked = (rank: number) => B.RANK_BOTTOM - rank;
const listed = (rank: number) => B.IMMORTAL_FOE + (B.IMMORTAL_RANK_BOTTOM - rank);
/** 그 그림이 화면에서 차지하는 높이(픽셀) */
const tall = (foe: number, tour = false) => {
  const look = foeLook(foe, tour);
  return look.info.sourceHeight * look.unit;
};

describe('상대의 그림', () => {
  it('강호의 칭호마다 그림이 하나다', () => {
    const fileOf = new Map<string, Set<string>>();
    for (let foe = 0; foe < B.LADDER_FOE_COUNT; foe++) {
      const title = G.foeTitle(foe);
      if (!fileOf.has(title)) fileOf.set(title, new Set());
      fileOf.get(title)!.add(foeLook(foe).info.file);
    }
    expect(fileOf.size).toBe(9);
    for (const [title, files] of fileOf) expect(files.size, title).toBe(1);
    // 처음 받은 세 장은 그림에 맞는 칭호를 받았다
    expect([...fileOf.get('산적')!][0]).toBe(sprites.foe.tough.file);
    expect([...fileOf.get('살수')!][0]).toBe(sprites.foe.fast.file);
    expect([...fileOf.get('도객')!][0]).toBe(sprites.foe.heavy.file);
    // 칭호가 다르면 그림도 다르다
    expect(new Set([...fileOf.values()].map((files) => [...files][0])).size).toBe(9);
  });

  it('천하오절은 저마다의 그림이다', () => {
    expect([5, 4, 3, 2, 1].map((rank) => foeLook(ranked(rank)).info.file)).toEqual(sprites.finalFoes.map((info) => info.file));
  });

  it('선방은 세 경지마다 다음 장으로 넘어간다', () => {
    const sheets = [sprites.immortalFoe, sprites.immortalFoe2, sprites.immortalFoe3];
    for (let rank = B.IMMORTAL_RANK_BOTTOM; rank >= 1; rank--) {
      const foe = listed(rank);
      const sheet = sheets[rank > 72 ? 0 : rank > 36 ? 1 : 2];
      expect(foeLook(foe).info.file, `선방 ${rank}위`).toBe(sheet[G.foeKind(foe)].file);
    }
    // 1위는 태고 야차다. 셋째 장의 야차가 그 자리다
    expect(foeLook(listed(1)).info.file).toBe(sprites.immortalFoe3.tough.file);
  });

  it('무림대회의 은거 고수는 강호의 맨 위 단계로 그린다. 선방의 그림이 나오지 않는다', () => {
    const mortalTop = Object.values(sprites.foe3).map((info) => info.file);
    for (let round = B.FOE_COUNT; round < B.FOE_COUNT + 30; round++) expect(mortalTop).toContain(foeLook(round, true).info.file);
    // 서열의 상대가 나오는 판은 서열에서 만날 때와 같은 그림이다
    for (let round = 0; round < B.FOE_COUNT; round++) expect(foeLook(round, true)).toEqual(foeLook(round));
  });

  it('어느 상대도 이름표의 자리(213픽셀)까지 올라오지 않는다', () => {
    for (let foe = 0; foe < B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT; foe++) expect(tall(foe), `상대 ${foe}`).toBeLessThan(213);
  });

  it('뒤에 받은 그림은 체력 막대(205픽셀)에도 닿지 않는다', () => {
    const later = [sprites.foe2, sprites.foe3, sprites.immortalFoe2, sprites.immortalFoe3].flatMap((cut) => Object.values(cut).map((info) => info.file));
    for (let foe = 0; foe < B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT; foe++) {
      if (later.includes(foeLook(foe).info.file)) expect(tall(foe), `상대 ${foe}`).toBeLessThan(205);
    }
  });

  it('어느 단계에서나 몸을 낮춘 쪽이 가장 낮고 큰 무기를 든 쪽이 가장 높다', () => {
    // 유형을 몸집으로 알아보는 것이 그대로다
    for (const foe of [ranked(100), ranked(60), ranked(20), listed(108), listed(60), listed(20)]) {
      const base = foe - (foe % 3);
      const [tough, fast, heavy] = [base, base + 1, base + 2].map((id) => tall(id));
      expect(fast, `상대 ${foe}`).toBeLessThan(tough);
      expect(tough, `상대 ${foe}`).toBeLessThan(heavy);
    }
  });

  it('고른 그림의 파일이 모두 있다', () => {
    for (let foe = 0; foe < B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT; foe++) {
      const file = foeLook(foe).info.file;
      expect(existsSync(`public/assets/${file}`), file).toBe(true);
    }
  });
});
