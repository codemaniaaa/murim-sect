import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 정해진 단계까지 올린 상태. 자동화는 꺼 두고, 시험마다 필요한 것만 켠다 */
function at(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e120;
  while (s.stage < stage) {
    s.qi = 1e120;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  s.autoDuel = false;
  s.autoBreak = false;
  s.autoExplore = false;
  s.autoWar = false;
  return s;
}

describe('현경', () => {
  it('현경은 일곱째 경지이고 표의 길이가 단계 수와 맞는다', () => {
    expect(G.stageName(B.STAGE_WAR)).toBe('현경 초입');
    expect(G.stageName(B.STAGE_LAST)).toBe('현경 대성');
    expect(B.STAGE_COUNT).toBe(21);
    expect(B.REFERENCE_LEVELS.length).toBe(B.STAGE_COUNT);
    expect(B.BREAK_RANK_TARGET.length).toBe(B.STAGE_COUNT - 1);
    expect(B.BREAK_QI_STEPS.length).toBe(B.STAGE_COUNT - 2);
    expect(G.breakRequirement(B.STAGE_LAST)).toBeNull();
    expect(G.breakRequirement(B.STAGE_LAST - 1)).not.toBeNull();
  });

  it('소단계마다 문파 대전, 자동 돌파와 자동 탐험, 자동 출정이 차례로 열린다', () => {
    const s = G.createState();
    const next = () => {
      s.qi = 1e120;
      s.fame = 1e120;
      return G.breakthrough(s);
    };
    while (s.stage < B.STAGE_WAR - 1) next();
    expect(G.warUnlocked(s)).toBe(false);
    expect(next()).toContainEqual({ type: 'unlock', what: 'war' });
    expect(G.warUnlocked(s)).toBe(true);
    expect(G.automationUnlocked(s)).toBe(false);

    expect(next()).toContainEqual({ type: 'unlock', what: 'automation' });
    expect(G.automationUnlocked(s)).toBe(true);
    // 자동화는 열리면서 켜진다
    expect(s.autoBreak).toBe(true);
    expect(s.autoExplore).toBe(true);
    expect(s.autoWar).toBe(false);

    const last = next();
    expect(last).toContainEqual({ type: 'unlock', what: 'autoWar' });
    expect(last).toContainEqual({ type: 'unlock', what: 'contentEnd' });
    expect(s.autoWar).toBe(true);
  });

  it('열리기 전에는 자동화를 켤 수 없다', () => {
    const s = at(B.STAGE_WAR);
    G.setAutoBreak(s, true);
    G.setAutoExplore(s, true);
    G.setAutoWar(s, true);
    expect([s.autoBreak, s.autoExplore, s.autoWar]).toEqual([false, false, false]);
    const later = at(B.STAGE_AUTOMATION);
    G.setAutoBreak(later, true);
    G.setAutoWar(later, true);
    expect([later.autoBreak, later.autoWar]).toEqual([true, false]);
  });
});

describe('문파 대전', () => {
  it('문파 전력은 제자와 연무장, 무림대회의 기록으로 정해진다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [10, 5, 2, 1];
    const base = 10 * 1 + 5 * 3 + 2 * 10 + 1 * 30;
    expect(G.disciplePower(s)).toBe(base);
    expect(G.sectPower(s)).toBe(base);
    s.halls.trainingGround = 4;
    expect(G.disciplePower(s)).toBeCloseTo(base * G.trainingMult(s), 9);
    s.tourBest = 50;
    expect(G.renownMult(s)).toBeCloseTo(1 + 50 * B.WAR_RENOWN_PER_WIN, 9);
    expect(G.sectPower(s)).toBeCloseTo(base * G.trainingMult(s) * G.renownMult(s), 6);
  });

  it('열리기 전에는 출정할 수 없다', () => {
    const s = at(B.STAGE_WAR - 1);
    s.disciples = [100, 100, 100, 100];
    expect(G.canMarch(s)).toBe(false);
    expect(G.march(s)).toEqual([]);
  });

  it('출정하면 전력만큼 병력을 깎고, 다 깎으면 복속시킨다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [0, 0, 0, 1000];
    const power = G.sectPower(s);
    const seconds = B.RIVALS[0].strength / power;
    expect(G.warSecondsLeft(s)).toBeCloseTo(seconds, 6);
    expect(G.march(s)).toEqual([{ type: 'warStart', rival: 0 }]);
    expect(G.canMarch(s)).toBe(false);

    const seen: G.GameEvent[] = [];
    G.advance(s, seconds / 2, (e) => seen.push(e));
    expect(s.warring).toBe(true);
    expect(s.warProgress / B.RIVALS[0].strength).toBeCloseTo(0.5, 2);
    expect(G.warSecondsLeft(s)).toBeCloseTo(seconds / 2, 0);

    G.advance(s, seconds / 2 + 1, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'conquest', rival: 0 });
    expect(s.rivals).toBe(1);
    expect(s.warring).toBe(false);
    // 자동 출정이 없으면 다음 문파는 직접 나서야 한다
    expect(G.nextRival(s)).toBe(B.RIVALS[1]);
    expect(G.canMarch(s)).toBe(true);
  });

  it('전력이 두 배면 절반의 시간에 끝난다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [0, 0, 0, 500];
    const slow = G.warSecondsLeft(s);
    s.disciples = [0, 0, 0, 1000];
    expect(G.warSecondsLeft(s)).toBeCloseTo(slow / 2, 6);
  });

  it('공략하는 동안 문파가 커지면 그만큼 빨라진다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [0, 0, 0, 500];
    G.march(s);
    G.advance(s, 10);
    const before = G.warSecondsLeft(s);
    s.disciples = [0, 0, 0, 1000];
    expect(G.warSecondsLeft(s)).toBeCloseTo(before / 2, 6);
  });

  it('복속시킨 문파마다 은자 수입과 내공 생산이 곱해진다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [50, 30, 20, 10];
    const silver = G.silverRate(s);
    const qi = G.steadyQiRate(s);
    s.rivals = 3;
    expect(G.tributeSilverMult(s)).toBe(B.WAR_SILVER_MULT ** 3);
    expect(G.silverRate(s) / silver).toBeCloseTo(B.WAR_SILVER_MULT ** 3, 9);
    expect(G.steadyQiRate(s) / qi).toBeCloseTo(B.WAR_QI_MULT ** 3, 9);
  });

  it('맞수는 뒤로 갈수록 병력이 많고, 모두 복속시키면 나설 곳이 없다', () => {
    for (let i = 1; i < B.RIVALS.length; i++) {
      expect(B.RIVALS[i].strength).toBeGreaterThan(B.RIVALS[i - 1].strength);
    }
    const s = at(B.STAGE_WAR);
    s.disciples = [0, 0, 0, 100];
    s.rivals = B.RIVALS.length;
    expect(G.nextRival(s)).toBeNull();
    expect(G.canMarch(s)).toBe(false);
    expect(G.warSecondsLeft(s)).toBe(0);
  });

  it('공략과 복속한 문파는 환골탈태해도 남는다', () => {
    const s = at(B.STAGE_WAR);
    s.disciples = [0, 0, 0, 100];
    s.rivals = 2;
    G.march(s);
    G.advance(s, 5);
    const progress = s.warProgress;
    s.lifeQi = 1e60;
    G.rebirth(s);
    expect(s.rivals).toBe(2);
    expect(s.warring).toBe(true);
    expect(s.warProgress).toBe(progress);
    expect(G.warUnlocked(s)).toBe(true);
  });
});

describe('자동화', () => {
  it('자동 돌파는 조건이 차는 대로 경지를 넘는다', () => {
    const s = at(B.STAGE_AUTOMATION);
    s.lifeQi = 1e60;
    G.rebirth(s);
    // 근골을 지워서 틱마다 쌓이는 내공이 결과를 바꾸지 않게 한다
    s.bone = 0;
    s.fame = G.breakRequirement(0)!.fame;
    s.qi = G.breakRequirement(0)!.qi;
    G.tick(s);
    expect(s.stage).toBe(0);

    G.setAutoBreak(s, true);
    const seen = G.tick(s);
    expect(seen).toContainEqual({ type: 'breakthrough', stage: 1 });
    expect(s.stage).toBe(1);
    // 내공과 명성이 넉넉하면 한 번에 여러 단계를 넘는다
    s.fame = 1e120;
    s.qi = G.breakRequirement(5)!.qi * 2;
    G.tick(s);
    expect(s.stage).toBeGreaterThanOrEqual(6);
  });

  it('자동 돌파는 명성이 모자라면 기다린다', () => {
    const s = at(B.STAGE_AUTOMATION);
    s.lifeQi = 1e60;
    G.rebirth(s);
    s.bone = 0;
    G.setAutoBreak(s, true);
    s.qi = 1e30;
    s.fame = 0;
    G.tick(s);
    expect(s.stage).toBe(0);
  });

  it('자동 탐험은 돌아오는 대로 다음 탐험대를 보낸다', () => {
    const s = at(B.STAGE_AUTOMATION);
    s.disciples = [10_000, 0, 0, 0];
    s.relics = B.RELICS.length - 1;
    G.setAutoExplore(s, true);
    const seen: G.GameEvent[] = [];
    G.advance(s, B.RELICS[B.RELICS.length - 1].seconds + B.DEEP_CAVE_SECONDS + 5, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'relic', relic: B.RELICS.length - 1 });
    expect(seen).toContainEqual({ type: 'spring', count: 1 });
    // 세 번째 탐험대가 벌써 나가 있다
    expect(s.exploring).toBe(true);
    expect(seen.filter((e) => e.type === 'exploreStart').length).toBe(3);
  });

  it('자동 탐험은 제자가 모자라면 보내지 않는다', () => {
    const s = at(B.STAGE_AUTOMATION);
    s.disciples = [10, 0, 0, 0];
    G.setAutoExplore(s, true);
    G.advance(s, 5);
    expect(s.exploring).toBe(false);
  });

  it('자동 출정은 복속시키는 대로 다음 문파로 나선다', () => {
    const s = at(B.STAGE_AUTO_WAR);
    s.disciples = [0, 0, 0, 1_000_000];
    G.setAutoWar(s, true);
    const seen: G.GameEvent[] = [];
    const seconds = (B.RIVALS[0].strength + B.RIVALS[1].strength) / G.sectPower(s);
    G.advance(s, seconds + 2, (e) => seen.push(e));
    expect(seen).toContainEqual({ type: 'conquest', rival: 0 });
    expect(seen).toContainEqual({ type: 'conquest', rival: 1 });
    expect(s.rivals).toBe(2);
    expect(s.warring).toBe(true);
  });
});

describe('폐관 수련과 자동화', () => {
  it('오래 자리를 비워도 탐험과 공략이 이어진다', () => {
    const s = at(B.STAGE_AUTO_WAR);
    s.disciples = [0, 0, 0, 400];
    s.relics = B.RELICS.length;
    G.setAutoExplore(s, true);
    G.setAutoWar(s, true);
    const power = G.sectPower(s);
    // 여덟 시간. 앞의 한 시간은 틱으로 돌고 나머지는 한꺼번에 셈한다
    const seconds = 8 * 3600;
    const report = G.seclude(s, seconds);
    // 틱으로 도는 동안에는 돌아온 다음 틱에 떠나므로 하나쯤 모자랄 수 있다
    const most = Math.floor(seconds / B.DEEP_CAVE_SECONDS);
    expect(report.springs).toBeGreaterThanOrEqual(most - 1);
    expect(report.springs).toBeLessThanOrEqual(most);
    expect(s.exploring).toBe(true);

    // 전력은 그대로이므로 깎은 병력의 합이 전력 × 시간과 같다
    let cut = s.warProgress;
    for (let i = 0; i < s.rivals; i++) cut += B.RIVALS[i].strength;
    expect(cut / (power * seconds)).toBeCloseTo(1, 3);
    expect(report.rivals).toBe(s.rivals);
    expect(s.rivals).toBeGreaterThan(0);
  });

  it('자동 탐험이 꺼져 있으면 나가 있던 탐험대만 돌아온다', () => {
    const s = at(B.STAGE_AUTO_WAR);
    s.disciples = [0, 0, 0, 400];
    s.relics = B.RELICS.length;
    G.startExplore(s);
    const report = G.seclude(s, 8 * 3600);
    expect(report.springs).toBe(1);
    expect(s.exploring).toBe(false);
    // 출정하지 않았으면 공략도 없다
    expect(report.rivals).toBe(0);
  });

  it('쌓인 내공으로 넘을 수 있는 경지는 자동 돌파가 넘는다', () => {
    const s = at(B.STAGE_AUTOMATION);
    s.lifeQi = 1e60;
    G.rebirth(s);
    G.setAutoBreak(s, true);
    s.fame = G.breakRequirement(2)!.fame;
    G.seclude(s, 8 * 3600);
    // 명성이 닿는 데까지만 오른다
    expect(s.stage).toBe(3);
  });
});

describe('저장', () => {
  it('문파 대전, 영천수, 자동화의 상태가 저장된다', () => {
    const s = at(B.STAGE_AUTO_WAR);
    s.disciples = [0, 0, 0, 100];
    s.rivals = 3;
    s.springs = 7;
    G.march(s);
    G.advance(s, 3);
    G.setAutoBreak(s, true);
    G.setAutoWar(s, true);
    const loaded = deserialize(serialize(s));
    expect(loaded).not.toBeNull();
    expect(loaded!.rivals).toBe(3);
    expect(loaded!.springs).toBe(7);
    expect(loaded!.warring).toBe(true);
    expect(loaded!.warProgress).toBe(s.warProgress);
    expect([loaded!.autoBreak, loaded!.autoExplore, loaded!.autoWar]).toEqual([true, false, true]);
  });

  it('앞선 판의 저장을 읽으면 새 항목은 처음 값으로 채운다', () => {
    const s = at(B.STAGE_TOURNAMENT);
    const old = JSON.parse(serialize(s)) as { state: Record<string, unknown> };
    for (const key of ['springs', 'rivals', 'warring', 'warProgress', 'autoBreak', 'autoExplore', 'autoWar']) delete old.state[key];
    const loaded = deserialize(JSON.stringify(old));
    expect(loaded).not.toBeNull();
    expect(loaded!.rivals).toBe(0);
    expect(loaded!.springs).toBe(0);
    expect(loaded!.warring).toBe(false);
    expect(loaded!.autoBreak).toBe(false);
  });
});
