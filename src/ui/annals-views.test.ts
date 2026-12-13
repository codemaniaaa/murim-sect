import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { existsSync } from 'node:fs';
import { achievementsViewHtml, codexArt, codexViewHtml } from './annals-views';
import { MOMENTS } from './moment';
import { thumbOf } from './thumbs';

describe('강호 화첩과 업적·칭호 화면 마크업', () => {
  it('화첩 탭은 수집 수·보상 단추·카드를 그리고 등선 전에는 선계 기보를 가린다', () => {
    const s = G.createState();
    const html = codexViewHtml(s, (f) => `/assets/${f}`);
    expect(html).toContain('3/48');
    expect(html).toContain('삼류 수련복');
    expect(html).toContain('등선한 뒤 선계 기보 화첩이 열린다');

    s.peak = B.STAGE_CAVE;
    s.weapon = B.WEAPONS.length - 1;
    s.relics = B.RELICS.length;
    const ready = codexViewHtml(s, (f) => `/assets/${f}`);
    expect(ready).toContain('보상 받기');
  });

  it('업적 탭은 수령 단추와 칭호 장착 상태를 정확히 반영한다', () => {
    const s = G.createState();
    s.peak = 1;
    G.tick(s);
    const beforeClaim = achievementsViewHtml(s);
    expect(beforeClaim).toContain('모두 받기 (1)');
    expect(beforeClaim).toContain('data-ach-claim="first-break"');

    G.claimAchievement(s, 'first-break');
    G.equipTitle(s, 'first-break');
    const equipped = achievementsViewHtml(s);
    expect(equipped).toContain('장착 중');
    expect(equipped).toContain('초출강호');
  });

  it('화첩의 칸에는 줄인 그림을 놓고 병기처럼 원본이 작은 것은 원본을 놓는다', () => {
    const html = codexViewHtml(G.createState(), (f) => `/assets/${f}`);
    expect(html).toContain('/assets/thumb-portrait-1.webp');
    expect(html).toContain('/assets/thumb-bg-1-dawn.webp');
    expect(html).toContain('/assets/item-weapon-0.webp');
    expect(html).not.toContain('/assets/bg-1-dawn.jpg');
  });

  it('미리 받을 그림은 수집한 것만이고 등선 전에는 선계의 것을 넣지 않는다', () => {
    const s = G.createState();
    expect(codexArt(s)).toEqual(['thumb-portrait-1.webp', 'thumb-bg-1-dawn.webp', 'item-weapon-0.webp']);
    s.ascended = true;
    s.peak = B.IMMORTAL_STAGE;
    expect(codexArt(s)).toContain('thumb-bg-5.webp');
    expect(codexArt(s)).not.toContain('thumb-bg-9.webp');
  });

  it('같은 그림을 두 칸에 쓰면 한 번만 받는다', () => {
    const s = G.createState();
    s.ascended = true;
    s.artifacts = B.ARTIFACTS.length;
    s.guard = true;
    const art = codexArt(s);
    expect(new Set(art).size).toBe(art.length);
  });

  it('화첩과 연대기의 띠에 쓰는 그림이 모두 있다(줄인 것은 npm run art가 만든다)', () => {
    const files = [...G.CODEX_ENTRIES.map((entry) => entry.file), ...MOMENTS.map((moment) => moment.file)];
    for (const file of files) expect(existsSync(`public/assets/${thumbOf(file)}`), thumbOf(file)).toBe(true);
  });

  it('등선으로 닫힌 수집에는 선계의 문을 열면 거둔다고 적고, 거둔 뒤에는 지운다', () => {
    const s = G.createState();
    s.stage = s.peak = B.STAGE_LAST;
    s.weapon = 2;
    s.manuals = 6;
    s.tourBest = 7;
    // 하계에서는 벼리면 되므로 원래의 조건만 적는다
    expect(codexViewHtml(s, (f) => f)).toContain('대장간에서 신병을 벼린다');
    expect(achievementsViewHtml(s)).not.toContain(G.RECALL_HINT);

    s.ascended = true;
    s.stage = s.peak = B.IMMORTAL_STAGE;
    const codex = codexViewHtml(s, (f) => f);
    expect(codex).toContain(G.RECALL_HINT);
    expect(codex).not.toContain('대장간에서 신병을 벼린다');
    const sealed = achievementsViewHtml(s);
    expect(sealed.split(G.RECALL_HINT).length - 1).toBe(3);
    expect(sealed).toContain(`비급 8권을 모두 해독한다. 등선한 뒤에는 ${G.RECALL_HINT}`);

    // 문을 열면 이룬 것이 되어 안내가 사라지고 수령 단추가 놓인다
    s.trueAt = 5000;
    G.syncAchievements(s);
    const opened = achievementsViewHtml(s);
    expect(opened).not.toContain(G.RECALL_HINT);
    expect(opened).toContain('data-ach-claim="weapon-master"');
    expect(codexViewHtml(s, (f) => f)).not.toContain(G.RECALL_HINT);
  });
});
