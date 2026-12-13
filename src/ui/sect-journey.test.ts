import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { deserialize, serialize } from '../core/save';
import { runHistoryHtml } from './charts';
import { caveDestination, caveRecruitment, chapterCount, chapterFact, climbReport, keepTraining, rebirthChoice, springSource } from './sect-journey';

function fixture(name: string) {
  return deserialize(readFileSync(new URL(`../../tools/fixtures/journey/${name}.json`, import.meta.url), 'utf8'))!;
}

describe('소하의 수기', () => {
  it('패배로는 만나지 않고 첫 승리에서 구경꾼을 제자로 세지 않는다', () => {
    const s = fixture('defeat');
    expect(chapterCount(s)).toBe(0);
    s.skills.swordArt = 8;
    G.challenge(s);
    G.advance(s, 30);
    expect(chapterCount(s)).toBe(1);
    expect(G.totalDisciples(s)).toBe(0);
    expect(G.silverRate(s)).toBe(0);
    s.fame = s.qi = 1e12;
    for (let i = 0; i < B.STAGE_SECT; i++) G.breakthrough(s);
    expect(chapterCount(s)).toBe(2);
    expect(G.totalDisciples(s)).toBe(1);
    expect(G.silverRate(s)).toBe(1);
    expect(chapterFact(s, 1)).toContain('은자 +1');
  });

  it('첫 환골탈태의 인원과 근골은 이후에 영입하고 다시 시작해도 그대로다', () => {
    const s = fixture('peak');
    expect(chapterCount(s)).toBe(2);
    expect(rebirthChoice(s)).toContain('103명');
    const money = s.silver;
    G.rebirth(s);
    expect(chapterCount(s)).toBe(3);
    expect(s.silver).toBe(money);
    expect(G.totalDisciples(s)).toBe(103);
    s.silver = 1e9;
    G.recruit(s, 0, 10);
    expect(G.totalDisciples(s)).toBe(113);
    expect(chapterFact(deserialize(serialize(s))!, 2)).toBe('제자 103명 유지 · 근골 ×1 → ×2.5');
  });

  it('예전 저장의 지난 장은 열되 지금 인원을 당시 인원으로 적지 않는다', () => {
    expect(chapterCount(fixture('return'))).toBe(1);
    const s = fixture('ending');
    expect(chapterCount(s)).toBe(3);
    expect(chapterFact(s, 2)).toContain('현재 제자');
    expect(chapterFact(s, 2)).not.toContain('유지');
  });

  it('대회 도중에 환골탈태하면 남은 판을 포기한다는 안내가 있다', () => {
    const s = fixture('peak');
    s.duel!.tour = true;
    expect(rebirthChoice(s)).toContain('이긴 판으로 정산');
  });
});

describe('환골탈태와 수련 계속', () => {
  it('두 부족분과 다음 경지, 돌파 가능 여부를 지금의 진행에서 계산한다', () => {
    const s = fixture('peak');
    const req = G.breakRequirement(s.stage)!;
    s.qi = req.qi - 0.5;
    s.fame = req.fame - 15;
    expect(keepTraining(s)).toEqual({ goal: '초절정 숙련', detail: '내공 1 · 명성 15 부족', target: 'realm-row' });
    s.qi = req.qi;
    expect(keepTraining(s)?.detail).toBe('명성 15 부족');
    s.fame = req.fame;
    expect(keepTraining(s)?.detail).toBe('지금 돌파 가능');
    G.rebirth(s);
    expect(keepTraining(s)).toBeNull();
  });

  it('마지막 경지와 등선 가능 상태를 구별하고 등선 뒤에는 숨긴다', () => {
    const s = fixture('peak');
    s.stage = s.peak = B.STAGE_LAST;
    expect(keepTraining(s)?.goal).toBe('천하제일');
    s.summitAt = 100;
    expect(keepTraining(s)?.target).toBe('summit-row');
    G.ascend(s);
    expect(keepTraining(s)).toBeNull();
  });
});

describe('비동까지의 동선', () => {
  it('열린 계층 중 다음 한 명이 가장 저렴한 곳으로 안내하고 영입 전에는 은자를 쓰지 않는다', () => {
    const s = fixture('cave-short');
    const before = structuredClone(s);
    const plan = caveRecruitment(s)!;
    expect(plan.missing).toBe(1);
    expect(plan.cost).toBe(Math.min(...s.disciples.map((n, i) => G.discipleCost(i, n))));
    expect(s).toEqual(before);
    s.silver = plan.cost - 1;
    expect(caveRecruitment(s)?.note).toContain('은자 1 더 필요');
    s.silver++;
    G.recruit(s, plan.tier);
    expect(caveRecruitment(s)).toBeNull();
    expect(G.canExplore(s)).toBe(true);
    expect(s.exploring).toBe(false);
    G.startExplore(s);
    expect(caveRecruitment(s)).toBeNull();
  });

  it('문파가 작아도 잠긴 계층을 추천하지 않고 마지막 층 뒤에도 제자 수를 확인한다', () => {
    const s = fixture('cave-short');
    s.disciples = [100, 0, 0, 0];
    expect(caveRecruitment(s)?.tier).toBe(1);
    expect(caveDestination(s)).toBe('비동 1층');
    s.relics = 1;
    expect(springSource(s)).toContain('유물 7점');
    s.relics = B.RELICS.length;
    expect(caveDestination(s)).toBe('비동 심층');
    expect(caveRecruitment(s)?.missing).toBe(G.exploreDisciples(s) - 100);
    expect(springSource(s)).toContain('비동 심층');
    expect(caveRecruitment(fixture('peak'))).toBeNull();
  });
});

describe('이번 생 전체와 복귀 시간', () => {
  it('출발 경지가 초절정보다 높으면 그 경지에 다시 닿는 순간에만 기록한다', () => {
    const s = fixture('peak');
    s.stage = s.peak = B.STAGE_REBIRTH + 1;
    const before = s.lifeTime;
    G.rebirth(s);
    expect(s.runs[0].seconds).toBe(before);
    s.qi = s.fame = 1e15;
    for (let i = 0; i < B.STAGE_REBIRTH; i++) G.breakthrough(s);
    expect(s.runs[0].returnSeconds).toBeUndefined();
    expect(climbReport(s)).toContain('초절정 숙련 복귀 중');
    const loaded = deserialize(serialize(s))!;
    loaded.time += 317;
    loaded.lifeTime = 317;
    G.breakthrough(loaded);
    loaded.time += 600;
    loaded.lifeTime += 600;
    G.breakthrough(loaded);
    expect(loaded.runs[0].returnSeconds).toBe(317);
    expect(climbReport(loaded)).toBe('최근 복귀 · 초절정 숙련까지 5분 17초');
    expect(runHistoryHtml(loaded.runs)).toContain('복귀 5분 17초');
    expect(deserialize(serialize(loaded))!.runs).toEqual(loaded.runs);
  });

  it('폐관 중 자동 돌파는 정산이 끝난 시각까지 기다리지 않고 이미 돌아온 순간을 남긴다', () => {
    const s = fixture('peak');
    s.peak = B.STAGE_AUTOMATION;
    G.rebirth(s);
    s.qi = s.fame = 1e16;
    G.setAutoBreak(s, true);
    G.seclude(s, 42300);
    expect(s.runs[0].returnSeconds).toBeCloseTo(B.TICK);
    expect(s.lifeTime).toBeCloseTo(42300);
  });

  it('이전 기록에 누락되거나 깨진 부가 값이 있어도 지난 생의 길이는 보존한다', () => {
    const s = fixture('peak');
    expect(climbReport(s)).not.toMatch(/\d/);
    G.rebirth(s);
    const raw = JSON.parse(serialize(s));
    raw.state.runs[0].keptDisciples = -1;
    raw.state.runs[0].returnSeconds = '모름';
    const loaded = deserialize(JSON.stringify(raw))!;
    expect(loaded.runs[0].seconds).toBe(s.runs[0].seconds);
    expect(loaded.runs[0].keptDisciples).toBeUndefined();
    expect(loaded.runs[0].returnSeconds).toBeUndefined();
    expect(runHistoryHtml(loaded.runs)).not.toContain('복귀');
  });
});
