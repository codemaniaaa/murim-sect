import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { formatMultiplier, formatNumber } from '../core/format';
import { breakthroughArt, breakthroughEffect, hallArt, hallGain, hallOverview, manualArt, manualCover, nextManual, practiceHint, riseHistory, sectSeason, trainingGain } from './illustrations';

describe('수련 그림과 전각 현황', () => {
  it('입문 때 내공이 모자라면 올림하고 충분하면 실제 가능한 강화량을 알린다', () => {
    const s = G.createState();
    s.qi = G.skillCost('mentalArt', 1) - 0.01;
    expect(practiceHint(s)).toBe('내공 1 부족');
    s.qi = G.skillCost('mentalArt', 1);
    expect(practiceHint(s)).toBe('최대 +1 가능');
    s.qi = 1e6;
    expect(practiceHint(s)).toBe('검법 해금 가능');
    expect(s.skills.mentalArt).toBe(1);
  });

  it('실제 강화와 돌파 순서대로 다음 한 권만 미리 펼치고 마지막에는 거둔다', () => {
    const s = G.createState();
    s.qi = 1e6;
    G.buySkill(s, 'mentalArt', 23);
    expect(nextManual(s)).toMatchObject({ id: 'swordArt', remaining: '1레벨 남음', progress: 24 / 25 });
    G.buySkill(s, 'mentalArt', 1);
    s.fame = 10;
    expect(nextManual(s)).toMatchObject({ id: 'footwork', remaining: '명성 32 부족' });
    const req = G.breakRequirement(s.stage)!;
    s.qi = 0;
    s.fame = req.fame;
    expect(nextManual(s)).toMatchObject({ progress: 0.5, remaining: expect.stringContaining('내공') });
    s.qi = req.qi;
    expect(nextManual(s)).toMatchObject({ progress: 1, remaining: '돌파 가능' });
    G.breakthrough(s);
    expect(nextManual(s)?.id).toBe('bodyGuard');
    Object.assign(s, G.breakRequirement(s.stage));
    G.breakthrough(s);
    expect(nextManual(s)).toBeNull();
    s.stage = 0;
    expect(nextManual(s)).toBeNull();
  });

  it('네 무공의 표지를 따로 둔다', () => {
    expect(new Set(B.SKILL_ORDER.map((id) => manualArt[id])).size).toBe(B.SKILL_ORDER.length);
  });

  it('등선 전과 후에 책등과 초식 이름, 표지를 바꾸고 생산 자원도 구별한다', () => {
    const books = B.SKILL_ORDER.flatMap(id => [manualCover(id, false), manualCover(id, true)]);
    expect(new Set(books.map(book => book.file)).size).toBe(8);
    expect(manualCover('mentalArt', false)).toMatchObject({ name: '심법', role: '내공 생산' });
    expect(manualCover('mentalArt', true)).toMatchObject({ name: '태청결', role: '영력 생산' });
    expect(B.SKILL_ORDER.map(id => manualCover(id, true).name)).toEqual(['태청결', '어검술', '둔술', '금신결']);
  });

  it('첫 초식을 익힌 무공서 여덟 권에 새 그림과 같은 세계의 대체 표지를 둔다', () => {
    const files = new Set<string>();
    for (const id of B.SKILL_ORDER) {
      for (const immortal of [false, true]) {
        const before = manualCover(id, immortal, 9);
        const after = manualCover(id, immortal, 10);
        expect(before.awake).toBe(false);
        expect(after).toMatchObject({ awake: true, fallback: before.file });
        expect(after.file).toBe(manualCover(id, immortal, 950).file);
        files.add(before.file);
        files.add(after.file);
      }
    }
    expect(files.size).toBe(16);
  });

  it('손으로 올린 레벨만 합산하고 중간에 대리 강화로 배운 초식은 세지 않는다', () => {
    const first = trainingGain(7, 9);
    expect(first).toEqual({ levels: 2, forms: 0 });
    expect(trainingGain(10, 12, first)).toEqual({ levels: 4, forms: 0 });
    expect(trainingGain(9, 10, first)).toEqual({ levels: 3, forms: 1 });
  });

  it('여러 초식과 성을 건너뛰는 일괄 강화도 실제 문턱만큼 센다', () => {
    expect(trainingGain(9, 51)).toEqual({ levels: 42, forms: 3 });
    expect(trainingGain(400, 450)).toEqual({ levels: 50, forms: 1 });
  });

  it('산문은 영입이 열려도 그대로이고 새 계층을 맞으면 계절이 바뀐다', () => {
    const s = G.createState();
    s.peak = B.STAGE_HALLS;
    s.silver = 1e12;
    s.disciples[0] = 1;
    const files = ['sect-spring.webp', 'sect-summer.webp', 'chapter-sect.webp', 'sect-winter.webp'];
    for (let i = 1; i < B.DISCIPLE_TIERS.length; i++) {
      s.disciples[i - 1] = B.DISCIPLE_TIERS[i].unlockAt;
      expect(G.tierUnlocked(s, i)).toBe(true);
      expect(sectSeason(s.disciples).file).toBe(files[i - 1]);
      G.recruit(s, i);
      expect(sectSeason(s.disciples).file).toBe(files[i]);
    }
    G.recruit(s, 0, 10);
    expect(sectSeason(s.disciples).file).toBe(files[3]);
  });

  it('전각마다 다른 그림을 쓰고 실제 증축으로 달라진 값 두 개를 보인다', () => {
    const s = G.createState();
    s.peak = B.STAGE_SECLUSION;
    s.silver = 1e12;
    expect(new Set(Object.values(hallArt)).size).toBe(B.HALL_ORDER.length);
    const read = {
      trainingGround: () => formatMultiplier(G.trainingMult(s)),
      escortAgency: () => formatNumber(G.escortIncome(s)),
      seclusionRoom: () => `+${Math.round(G.seclusionBonus(s) * 100)}%`,
    };
    for (const id of B.HALL_ORDER) {
      for (let i = 0; i < 6; i++) {
        const old = read[id]();
        G.upgradeHall(s, id);
        expect(s.halls[id]).toBe(i + 1);
        expect(hallGain(s, id, i)).toContain(`${old} → ${read[id]()}`);
      }
    }
  });

  it('연속 증축을 한 번에 보여 줘도 보유 은자나 전각 레벨은 변하지 않는다', () => {
    const s = G.createState();
    s.halls = { trainingGround: 5, escortAgency: 3, seclusionRoom: 2 };
    const copy = structuredClone(s);
    expect(hallGain(s, 'trainingGround', 1)).toBe('×1.25 → ×2.25');
    expect(hallGain(s, 'escortAgency', 0)).toBe('초당 0 → 1,800');
    expect(hallGain(s, 'seclusionRoom', 0)).toBe('+0% → +50%');
    expect(s).toEqual(copy);
  });

  it('입문과 등선을 빼고 강호의 일곱 경지와 선계의 여덟 경지에 서로 다른 그림을 둔다', () => {
    expect(breakthroughArt(0)).toBeNull();
    expect(breakthroughArt(3)).toBe('break-realm-1.webp');
    expect(breakthroughArt(B.IMMORTAL_STAGE)).toBeNull();
    expect(breakthroughArt(B.IMMORTAL_STAGE + 3)).toBe('break-realm-9.webp');
    expect(breakthroughArt(1)).toBeNull();
    expect(breakthroughArt(B.IMMORTAL_STAGE + 2)).toBeNull();
    expect(riseHistory(2)).toEqual([]);
    expect(riseHistory(7)).toEqual([3, 6]);
    expect(riseHistory(B.IMMORTAL_STAGE)).toHaveLength(7);
    const all = riseHistory(B.IMMORTAL_STAGE_END);
    expect(new Set(all.map(stage => breakthroughArt(stage))).size).toBe(15);
    expect(all.at(-1)).toBe(48);
  });

  it('연속 돌파는 도착한 경지 한 곳을 남기고 같은 경지 안에서만 오르면 그림을 펴지 않는다', () => {
    expect(breakthroughArt(5, 2)).toBeNull();
    expect(breakthroughArt(5, 3)).toBe(breakthroughArt(3));
    expect(breakthroughArt(13, 9)).toBe(breakthroughArt(12));
    expect(breakthroughArt(50, 3)).toBe('break-realm-16.webp');
  });

  it('경지 배수와 세계의 재화 이름을 쓴다', () => {
    for (const stage of [1, B.IMMORTAL_STAGE + 3]) {
      expect(breakthroughEffect(stage)).toContain(G.immortalStage(stage) ? '영력' : '내공');
      expect(breakthroughEffect(stage)).toContain(`×${G.realmMult(stage) / G.realmMult(stage - 1)}`);
    }
  });

  it('대장간만 열렸으면 다음 전각을, 한 곳만 증축할 수 있으면 이름을 알려 준다', () => {
    const s = G.createState();
    s.peak = B.STAGE_WEAPON;
    expect(hallOverview(s)).toEqual({ count: 1, note: '일류 대성에 약방과 연무장 개방' });
    s.peak = B.STAGE_HALLS;
    expect(hallOverview(s)).toEqual({ count: 3, note: '증축 가능 0곳' });
    s.silver = G.hallCost('trainingGround', 0);
    expect(hallOverview(s)).toEqual({ count: 3, note: '연무장 증축 가능' });
  });

  it('등선하면 약방을 빼고 하계 폐관실의 증축을 세지 않는다', () => {
    const s = G.createState();
    s.peak = B.STAGE_COUNT - 1;
    s.silver = 1e12;
    expect(hallOverview(s)).toEqual({ count: 6, note: '증축 가능 3곳' });
    s.ascended = true;
    s.peak = B.IMMORTAL_STAGE;
    expect(hallOverview(s)).toEqual({ count: 5, note: '증축 가능 2곳' });
  });
});
