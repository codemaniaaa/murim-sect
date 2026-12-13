import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as G from '../core/game';
import * as B from '../core/balance';
import { deserialize, serialize } from '../core/save';
import { keptAway } from '../kept';
import { letters } from './immortal-letter';
import { createForecast, returnAdvice } from './next-action';
import { artifactWait, branchReward, expeditionTrail, guardPreview, incenseLedger, needsExpedition, relicReward } from './sect-progress';
import { seclusionReturnLines } from './ui';

function fixture(name = 'kalpa') {
  return deserialize(readFileSync(new URL(`../../tools/fixtures/journey/${name}.json`, import.meta.url), 'utf8'))!;
}

describe('문파가 선계에 올리는 향화', () => {
  it('분파가 더한 몫과 전체를 구분하고 다음 분파의 실제 증가분을 보여 준다', () => {
    const s = fixture();
    s.disciples = [100, 100, 100, 100];
    s.rivals = 3;
    s.branches = 2;
    const row = incenseLedger(s);
    expect(row.total).toBe(32);
    expect(row.base).toBe(G.incenseRate({ ...s, branches: 0 }));
    expect(row.fromBranches).toBe(16);
    expect(branchReward(s, 2)).toBe('초당 향화 32 → 40');
    expect(incenseLedger({ ...s, branches: 0 }).fromBranches).toBe(0);
  });

  it('첫 법보와 호심경의 향화 목표, 초과 잔액, 수입이 없을 때를 구분한다', () => {
    const s = fixture('ascended');
    s.stage = s.peak = B.STAGE_ARTIFACT;
    s.incense = B.ARTIFACTS[0].cost / 2;
    expect(incenseLedger(s).goal).toContain('청홍검');
    expect(incenseLedger(s).ratio).toBe(0.5);
    expect(artifactWait(s, s.incense * 2)).toContain('현재 수입');
    s.disciples.fill(0);
    expect(artifactWait(s, s.incense * 2)).toContain('제자');
    const later = fixture();
    later.guard = false;
    later.incense = B.GUARD.cost + 1;
    expect(incenseLedger(later).goal).toContain('호심경');
    expect(incenseLedger(later).ratio).toBe(1);
    G.forgeGuard(later);
    expect(incenseLedger(later).goal).toBe('');
  });

  it('첫 분파의 공사 도중 수입이 바뀌면 폐관 중 실제로 쌓인 양을 기록한다', () => {
    const s = fixture();
    s.autoSect = false;
    s.branches = 0;
    s.building = true;
    s.buildProgress = B.BRANCHES[0].work - G.sectPower(s) * 30;
    const balance = s.incense;
    const before = G.incenseRate(s);
    const r = G.seclude(s, 900);
    expect(r.branches).toBe(1);
    expect(r.incenseRateBefore).toBe(before);
    expect(r.incenseRateAfter).toBe(G.incenseRate(s));
    expect(r.incense).toBeCloseTo(s.incense - balance);
    expect(r.incense).toBeGreaterThan(before * r.seconds);
    expect(r.incense).toBeLessThan(r.incenseRateAfter * r.seconds);
    const lines = seclusionReturnLines(r, true);
    expect(lines).toContainEqual(['분파 설립', '강남 분파']);
    expect(lines.filter(([k]) => k === '하계 향화')).toHaveLength(1);
    expect(lines.filter(([k]) => k === '초당 향화')).toHaveLength(1);
  });

  it('백호 첫 동행은 자동 돌파했을 때 한 번만 보고한다', () => {
    const s = fixture('ascended');
    s.stage = s.peak = B.STAGE_BEAST - 1;
    s.autoBreak = true;
    s.autoUpgrade = false;
    s.fame = s.qi = 1e100;
    const seen: G.GameEvent[] = [];
    const report = G.seclude(s, 601, (e) => seen.push(e));
    const lines = seclusionReturnLines(report, true, seen);
    expect(report.beastJoined).toBe(true);
    expect(lines.filter(([, text]) => text.includes(B.BEAST_NAME))).toHaveLength(1);
    expect(letters(s)[0]).toBeTruthy();
    expect(G.seclude(s, 601).beastJoined).toBe(false);
  });

  it('옛 저장과 수동 영입은 분신의 공으로 돌리지 않고 실제 첫 영입만 알린다', () => {
    const s = fixture();
    expect(s.avatarRecruits).toBe(0);
    expect(letters(s)[1]).toBeFalsy();
    s.silver = 1e30;
    G.recruit(s, 0);
    expect(s.avatarRecruits).toBe(0);
    const before = G.totalDisciples(s);
    s.autoSect = true;
    const events: G.GameEvent[] = [];
    const report = G.seclude(s, 7200, e => { if (e.type === 'avatarRecruit' && keptAway(e)) events.push(e); });
    expect(events).toHaveLength(1);
    expect(report.disciples).toBeGreaterThan(1);
    expect(report.disciples).toBe(G.totalDisciples(s) - before);
    expect(seclusionReturnLines(report, true).find(([k]) => k === '분신')?.[1]).toContain('첫 영입');
    const loaded = deserialize(serialize(s))!;
    expect(loaded.avatarRecruits).toBe(report.disciples);
    expect(letters(loaded).every(Boolean)).toBe(true);
    loaded.silver = 1e40;
    const next = G.seclude(loaded, 601, e => { if (e.type === 'avatarRecruit') events.push(e); });
    expect(next.disciples).toBeGreaterThan(0);
    expect(events).toHaveLength(1);
    expect(seclusionReturnLines(next, true).find(([k]) => k === '분신')?.[1]).not.toContain('첫 영입');
  });

  it('분신의 영입 기록을 보유 제자 수 이내로 복구한다', () => {
    const s = fixture();
    s.avatarRecruits = 1e8;
    expect(deserialize(serialize(s))!.avatarRecruits).toBe(G.totalDisciples(s));
    s.avatarRecruits = -1;
    expect(deserialize(serialize(s))!.avatarRecruits).toBe(0);
  });

  it('분파 열 곳의 편지와 산문 그림이 다르고 아직 세우지 않은 분파는 열지 않는다', () => {
    const s = fixture();
    s.branches = B.BRANCHES.length;
    const archive = B.BRANCHES.map((_, index) => letters(s, index)[2]);
    expect(archive.every(page => page && page.line && page.art)).toBe(true);
    expect(new Set(archive.map(page => page && page.line)).size).toBe(B.BRANCHES.length);
    expect(new Set(archive.map(page => page && page.art)).size).toBe(B.BRANCHES.length);
    s.branches = 1;
    expect(letters(s, 9)[2]).toEqual(archive[0]);
    s.branches = 0;
    expect(letters(s, 0)[2]).toBeFalsy();
  });
});

describe('건너뛴 비동 복구와 천겁 준비', () => {
  it('야명주의 실제 수입을 비교하며 선계에 적용되지 않는 유물은 남은 길을 표시한다', () => {
    const s = fixture('cave-short');
    s.disciples = [100, 0, 0, 0];
    s.halls.trainingGround = s.halls.escortAgency = s.rivals = 0;
    const before = structuredClone(s);
    expect(relicReward(s, 0, '')).toBe('초당 은자 100 → 200');
    expect(s).toEqual(before);
    const up = fixture();
    expect(relicReward(up, 1, '')).toBe('심층까지 유물 6점 남음');
    expect(relicReward(up, 7, '')).toContain('심층 개방');
  });

  it('수동 파견이 필요한 때만 족자에서 비동으로 안내한다. 자동 파견 중 부족한 제자는 예외다', () => {
    const s = fixture();
    Object.assign(s, { relics: 1, springs: 0, pills: 0, autoExplore: false, baking: false, exploring: false });
    const next = createForecast();
    const before = structuredClone(s);
    expect(returnAdvice(s, next(s))?.action?.target).toBe('cave-entry');
    expect(expeditionTrail(s)).toContain('유물 7점');
    expect(s).toEqual(before);
    s.autoExplore = true;
    expect(needsExpedition(s)).toBe(false);
    s.disciples = [200, 0, 0, 0];
    expect(returnAdvice(s, next(s))?.text).toContain('25명 부족');
    s.disciples[0] = 225;
    expect(expeditionTrail(s)).toContain('250명');
    s.autoExplore = false;
    G.startExplore(s);
    expect(needsExpedition(s)).toBe(false);
  });

  it('유물 한 점에서 재개하면 심층과 영천수, 단약까지 이어진다', () => {
    const s = fixture();
    Object.assign(s, { relics: 1, springs: 0, pills: 0, autoExplore: false, baking: false, exploring: false, autoBake: true });
    G.startExplore(s);
    G.setAutoExplore(s, true);
    const r = G.seclude(s, 42300);
    expect(r.relics).toBe(7);
    expect(r.springs).toBeGreaterThan(0);
    expect(r.pills).toBeGreaterThan(0);
    expect(seclusionReturnLines(r, true)).toContainEqual(['유물', '천년 영지까지 7점']);
    expect(needsExpedition(s)).toBe(false);
  });

  it('호심경의 예상 생존 수와 실제 결과가 같다. 예측만으로 향화를 쓰지 않는다', () => {
    const s = fixture();
    s.guard = false;
    s.incense = B.GUARD.cost;
    const now = G.kalpaForecast(s).withstood;
    const { text, after } = guardPreview(s, now);
    expect(s.incense).toBe(B.GUARD.cost);
    G.forgeGuard(s);
    expect(text).toContain(`${now} → ${G.kalpaForecast(s).withstood}줄기`);
    expect(guardPreview(s, after).after).toBe(after);
  });
});
