import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { drawerArt, drawerMasks, FONT_TEXT_LIMIT, groupFontText, keepFontText, readFontText, RESET_ART } from './warm';

describe('책갈피에 미리 받을 그림', () => {
  it('갓 시작하면 받을 것이 없다', () => {
    expect(drawerArt(G.createState())).toEqual([]);
  });

  it('경맥이 열리면 옥 구슬을 받고, 맥 여덟은 가림판으로 따로 받는다', () => {
    const s = G.createState();
    expect(drawerMasks(s)).toEqual([]);
    s.peak = B.STAGE_MERIDIAN;
    expect(drawerArt(s)).toEqual(['bead-jade.webp']);
    expect(drawerMasks(s)).toHaveLength(8);
    expect(new Set(drawerMasks(s)).size).toBe(8);
  });

  it('등선하면 경맥의 가림판을 받지 않는다', () => {
    const s = G.createState();
    s.peak = B.IMMORTAL_STAGE;
    s.ascended = true;
    expect(drawerMasks(s)).toEqual([]);
  });

  it('처음으로 돌아가는 줄은 보이는 것의 머리 그림만 받는다', () => {
    const s = G.createState();
    s.peak = B.STAGE_REBIRTH;
    expect(drawerArt(s)).toContain(RESET_ART.rebirth);
    expect(drawerArt(s)).not.toContain(RESET_ART.summit);
    s.summitAt = 1;
    expect(drawerArt(s)).toContain(RESET_ART.summit);
    expect(drawerArt(s)).not.toContain(RESET_ART.kalpa);
  });

  it('등선하면 하계의 것은 빼고 영근의 지금 그림과 다음 그림을 받는다', () => {
    const s = G.createState();
    s.peak = B.IMMORTAL_STAGE;
    s.summitAt = 1;
    s.ascended = true;
    s.root = 25;
    expect(drawerArt(s)).toEqual(['root-2.webp', 'root-3.webp']);
    s.peak = B.STAGE_SPIRIT_VEIN;
    expect(drawerArt(s)).toContain('vein-0.webp');
    expect(drawerArt(s)).toContain('vein-4.webp');
    s.peak = B.STAGE_TRIBULATION;
    expect(drawerArt(s)).toContain(RESET_ART.kalpa);
  });

  it('다 자란 영근에는 다음 그림이 없다', () => {
    const s = G.createState();
    s.ascended = true;
    s.root = 80;
    expect(drawerArt(s).filter((file) => file.startsWith('root-'))).toEqual(['root-5.webp']);
  });

  it('고른 그림이 모두 있다', () => {
    const s = G.createState();
    s.peak = B.STAGE_REBIRTH;
    s.summitAt = 1;
    const t = G.createState();
    t.ascended = true;
    t.peak = B.STAGE_TRIBULATION;
    for (const file of [...drawerArt(s), ...drawerMasks(s), ...drawerArt(t)]) expect(existsSync(`public/assets/${file}`), file).toBe(true);
  });
});

describe('글꼴별로 모은 글', () => {
  it('같은 글꼴의 글자를 한데 모으고 같은 글자와 빈칸은 한 번도 넣지 않는다', () => {
    const groups = groupFontText([
      { font: '500 16px serif', text: '곱 곱셈' },
      { font: '700 16px serif', text: '첩' },
      { font: '500 16px serif', text: '셈 →' },
    ]);
    expect(groups).toEqual([
      { font: '500 16px serif', text: '곱셈→' },
      { font: '700 16px serif', text: '첩' },
    ]);
  });

  it('글자가 없는 글꼴은 뺀다', () => {
    expect(groupFontText([{ font: '500 16px serif', text: '  \n' }])).toEqual([]);
  });
});

describe('적어 둔 글꼴별 글자', () => {
  it('적은 것을 그대로 읽는다', () => {
    const saved = [{ font: '700 16px serif', text: '곱숫' }];
    expect(readFontText(JSON.stringify(saved))).toEqual(saved);
  });

  it('없거나 깨졌거나 모양이 다르면 빈 것으로 친다', () => {
    expect(readFontText(null)).toEqual([]);
    expect(readFontText('{')).toEqual([]);
    expect(readFontText('{"font":"a"}')).toEqual([]);
    expect(readFontText('[{"font":1,"text":"가"},{"font":"a","text":"나"},null]')).toEqual([{ font: 'a', text: '나' }]);
  });

  it('너무 길어지면 지금 화면에서 본 것만 남긴다', () => {
    const now = [{ font: 'a', text: '가' }];
    const all = [...now, { font: 'old', text: '나'.repeat(FONT_TEXT_LIMIT) }];
    expect(keepFontText(all, now)).toEqual(now);
    expect(keepFontText(now, now)).toEqual(now);
  });
});

