import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import * as B from '../core/balance';
import { achievementsViewHtml, codexViewHtml } from './annals-views';
import { gallery, grades, pages, souvenirs } from './folio';

function completed() {
  const s = G.createState();
  Object.assign(s, {
    ascended: true, stage: B.STAGE_TRUE, peak: B.STAGE_TRUE, weapon: B.WEAPONS.length - 1,
    relics: B.RELICS.length, artifacts: B.ARTIFACTS.length, guard: true, beast: 205,
  });
  return s;
}

describe('강호 화첩의 기념화와 감상창', () => {
  it('수집 이정표마다 작은 그림만 한 점씩 열고, 잠긴 그림은 제목도 숨긴다', () => {
    expect(souvenirs).toHaveLength(B.CODEX_TIERS.length);
    for (let count = 0; count <= souvenirs.length; count++) {
      const html = gallery(count);
      souvenirs.forEach((page, i) => {
        expect(html.includes(page.fallback)).toBe(i < count);
        expect(html.includes(page.title)).toBe(i < count);
        expect(html).not.toContain(page.art);
      });
    }
  });

  it('입문 시 감상창에는 수집한 세 점만 있고 보이지 않는 기보의 이름과 파일은 없다', () => {
    const s = G.createState();
    expect(pages(s, 'painting-1')).toEqual([]);
    expect(pages(s, 'dress-1').map(p => p.id)).toEqual(['dress-1', 'scene-1', 'weapon-0']);
    expect(codexViewHtml(s, f => f, 'got')).not.toContain('미수집</figcaption>');
    const missing = codexViewHtml(s, f => f, 'missing');
    expect(missing).not.toContain('data-folio-view');
    expect(missing).not.toContain('원영');
    expect(missing).toContain('이류 초입');
  });

  it('기존 저장에서도 보상 수령과 무관하게 달성한 기념화까지 볼 수 있다', () => {
    const s = completed();
    const before = structuredClone(s);
    const album = pages(s, 'painting-1');
    expect(album).toEqual(souvenirs);
    expect(s).toEqual(before);
    expect(G.claimCodex(s)).toBe(5);
    expect(pages(s, 'painting-1')).toEqual(album);
    expect(G.claimCodex(s)).toBe(0);
    expect(codexViewHtml(s, f => f, 'missing')).toContain('화첩을 모두 채웠다');
    s.guard = false;
    expect(pages(s, 'painting-1')).toHaveLength(4);
    expect(codexViewHtml(s, f => f)).toContain('다음 기념화까지 1점');
  });

  it('완성한 화첩 48점과 기념화, 대체 그림, 다섯 품계 인장이 모두 있다', () => {
    const album = pages(completed(), 'dress-1');
    expect(new Set(album.map(p => p.id)).size).toBe(48);
    const files = [...album, ...souvenirs].flatMap(p => [p.art, p.fallback]);
    for (const tier of [...Object.keys(grades), 'lock', 'desk']) files.push(`folio-${tier}.webp`);
    for (const file of files) expect(existsSync(`public/assets/${file}`), file).toBe(true);
  });

  it('받을 보상, 보유 칭호, 미달성 목록과 장착 해제 단추를 구분한다', () => {
    const s = G.createState();
    s.peak = 1;
    G.syncAchievements(s);
    expect(achievementsViewHtml(s, 'ready')).toContain('data-ach-claim="first-break"');
    expect(achievementsViewHtml(s, 'owned')).not.toContain('초출강호');
    expect(achievementsViewHtml(s, 'locked')).not.toContain('초출강호');
    G.claimAllAchievements(s);
    expect(achievementsViewHtml(s, 'ready')).toContain('받을 보상이 없다');
    expect(achievementsViewHtml(s, 'owned')).toContain('data-ach-equip="first-break"');
    expect(s.title).toBe('');
    G.equipTitle(s, 'first-break');
    expect(achievementsViewHtml(s, 'owned')).toContain('초출강호 칭호 해제');
  });
});
