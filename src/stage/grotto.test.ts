import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { collected, DISCOVERY_MS, floorArt, floorNames, grottoView, treasuryFile } from './grotto';
import sprites from './sprites.json';

function expedition(relics = 0) {
  const s = G.createState();
  s.peak = B.STAGE_AUTOMATION;
  s.disciples = [130, 116, 102, 72];
  s.relics = relics;
  return s;
}

describe('비동 탐험과 비고', () => {
  it('아홉 곳의 풍경과 비고, 탐험대, 상자와 보물을 각각 그린다', () => {
    const { scout, porter, coffer, treasures } = sprites.grotto;
    expect(new Set(floorNames).size).toBe(B.RELICS.length + 1);
    expect([scout.length, porter.length, coffer.length, treasures.length]).toEqual([4, 4, 3, 9]);
    const files = [...scout, ...porter, ...coffer, ...treasures].map(info => info.file);
    files.push(treasuryFile, ...floorNames.map((_, i) => floorArt(i).file));
    expect(new Set(files).size).toBe(30);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
  });

  it('파견한 시간만큼 움직이며 실제 지급 전에는 시간이 다 되어도 상자가 닫혀 있다', () => {
    const s = expedition(4);
    expect(grottoView(s, null, 0, false).phase).toBe('ready');
    G.startExplore(s);
    s.exploreLeft /= 2;
    expect(grottoView(s, null, 0, false)).toMatchObject({ phase: 'walking', depth: 4, percent: 50, location: 0.5 });
    s.exploreLeft = 0;
    const discovery = { depth: 4, at: 100, replay: false };
    expect(grottoView(s, discovery, 1100, false)).toMatchObject({ phase: 'walking', frame: 0, lift: 0 });
    expect(G.tick(s)).toContainEqual({ type: 'relic', relic: 4 });
    expect(s.relics).toBe(5);
    expect(grottoView(s, discovery, 100, false)).toMatchObject({ phase: 'found', depth: 4, frame: 0 });
    expect(grottoView(s, discovery, 340, false).frame).toBe(1);
    expect(grottoView(s, discovery, 595, false)).toMatchObject({ frame: 2, lift: 0 });
    expect(grottoView(s, discovery, 1600, false).lift).toBe(1);
    expect(grottoView(s, discovery, 100 + DISCOVERY_MS, false)).toMatchObject({ phase: 'ready', depth: 5 });
  });

  it('이전 층의 개봉 장면이 자동 파견을 멈추거나 다음 보물을 미리 열지 않는다', () => {
    const s = expedition();
    s.autoExplore = true;
    G.startExplore(s);
    s.exploreLeft = B.TICK;
    G.tick(s);
    expect(s.exploring).toBe(true);
    const discovery = { depth: 0, at: 0, replay: false };
    expect(grottoView(s, discovery, 900, false).depth).toBe(0);
    expect(grottoView(s, discovery, DISCOVERY_MS, false)).toMatchObject({ phase: 'walking', depth: 1, frame: 0 });
    const before = structuredClone(s);
    expect(grottoView(s, { ...discovery, replay: true }, 12000, false)).toMatchObject({ phase: 'replay', depth: 0 });
    expect(grottoView(s, { ...discovery, depth: 1, replay: true }, 12000, false).phase).toBe('walking');
    expect(s).toEqual(before);
  });

  it('심층 수확은 영천수만 한 병 늘리며 단약에 쓴 뒤에도 다시 볼 수 있다', () => {
    const s = expedition(B.RELICS.length);
    const discovery = { depth: s.relics, at: 0, replay: true };
    expect(collected(s, s.relics)).toBe(false);
    G.startExplore(s);
    s.exploreLeft = B.TICK;
    expect(G.tick(s)).toContainEqual({ type: 'spring', count: 1 });
    expect(s.relics).toBe(B.RELICS.length);
    s.pills = 1;
    expect(G.springStock(s)).toBe(0);
    const before = structuredClone(s);
    expect(grottoView(s, discovery, 8500, false)).toMatchObject({ phase: 'replay', spring: true });
    expect(s).toEqual(before);
  });

  it('동작 줄이기에서는 즉시 열린 모습으로 고정하고 실시간 발견만 기한이 끝나면 닫는다', () => {
    const s = expedition(1);
    const discovery = { depth: 0, at: 0, replay: false };
    const opened = grottoView(s, discovery, 0, true);
    expect(opened).toMatchObject({ phase: 'found', frame: 2, lift: 1 });
    expect(grottoView(s, discovery, 3200, true)).toEqual(opened);
    expect(grottoView(s, discovery, DISCOVERY_MS, true).phase).toBe('ready');
  });
});
