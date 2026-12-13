import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { sectSeason } from '../ui/illustrations';
import { drawResidents, hallForm, hallSprite, nextHallForm, residentPose } from './yard';

describe('산문의 전각', () => {
  it('증축 경계에서만 외형이 변하고 완성 뒤에도 증축할 수 있다', () => {
    const levels = [0, 1, 4, 5, 9, 10, 11, 20];
    expect(levels.map(hallForm)).toEqual([0, 1, 1, 2, 2, 3, 3, 3]);
    expect(levels.map(nextHallForm)).toEqual([1, 5, 5, 10, 10, undefined, undefined, undefined]);
    const s = G.createState();
    s.peak = B.STAGE_SECLUSION;
    for (const id of B.HALL_ORDER) {
      s.halls[id] = 10;
      s.silver = G.hallCost(id, 10);
      expect(G.upgradeHall(s, id)).toEqual([{ type: 'hall', hall: id, level: 11 }]);
      expect(hallSprite(id, 10)).toBe(hallSprite(id, 11));
    }
  });

  it('원래 전각과 새 아홉 외형, 네 계절의 배경 파일이 모두 있다', () => {
    const files = B.HALL_ORDER.flatMap(id => [0, 1, 5, 10].map(level => hallSprite(id, level).file));
    const people = [0, 0, 0, 0];
    expect(sectSeason(people).yard).toBe('yard-spring.webp');
    for (let i = 0; i < 4; i++) {
      people[i]++;
      files.push(sectSeason(people).yard);
    }
    expect(new Set(files).size).toBe(16);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
  });
});

describe('산문에서 지내는 제자', () => {
  it('제자가 없는 마당은 비워 둔다', () => {
    expect(drawResidents({} as CanvasRenderingContext2D, [0, 0, 0, 0], 0, false, 0, 100, 400, 32)).toBe(0);
  });

  it('계층별 네 동작을 모두 쓰고 연출 줄이기는 첫 자세에서 멈춘다', () => {
    const files = new Set<string>();
    for (let tier = 0; tier < 4; tier++) {
      const first = residentPose(tier, 0, true);
      for (let t = 0; t < 10000; t += 100) {
        expect(residentPose(tier, t, true)).toEqual(first);
        files.add(residentPose(tier, t, false).sprite.file);
      }
    }
    expect(files.size).toBe(16);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
  });

  it('서신을 들고 왕복할 때 다른 제자의 자리로 들어가지 않는다', () => {
    const start = residentPose(1, 0, false);
    const turn = residentPose(1, 4800, false);
    expect(turn.flip).toBe(true);
    expect(start.x).toBeGreaterThan(residentPose(0, 0, false).x);
    expect(turn.x).toBeGreaterThan(start.x);
    expect(turn.x).toBeLessThan(residentPose(2, 4800, false).x);
    expect(residentPose(1, 9600, false)).toEqual(start);
  });
});
