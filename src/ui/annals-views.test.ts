import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { achievementsViewHtml, codexViewHtml } from './annals-views';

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
});
