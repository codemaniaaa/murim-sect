import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 등선해서 그 소단계까지 오른 상태. 자동화는 모두 꺼 둔다 */
function immortalAt(stage: number): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_LAST) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.rank = B.FOE_COUNT;
  s.summitAt = 1000;
  s.bone = 9.4e13;
  s.relics = B.RELICS.length;
  s.springs = 40;
  s.rivals = 9;
  s.disciples = [120, 100, 85, 75];
  G.ascend(s);
  while (s.stage < stage) {
    s.qi = 1e200;
    s.fame = 1e200;
    G.breakthrough(s);
  }
  s.qi = 0;
  s.fame = 0;
  s.autoUpgrade = false;
  s.autoDuel = false;
  s.autoBreak = false;
  s.autoExplore = false;
  s.autoWar = false;
  s.autoTour = false;
  s.autoBake = false;
  return s;
}

describe('법보', () => {
  it('축기 초입에 오르면 열린다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT - 1);
    expect(G.artifactUnlocked(s)).toBe(false);
    s.incense = 1e12;
    expect(G.canForgeArtifact(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'artifact' });
    expect(G.stageName(s.stage)).toBe('축기 초입');
    expect(G.artifactUnlocked(s)).toBe(true);
  });

  it('등선하기 전에는 열리지 않는다', () => {
    const s = G.createState();
    s.peak = B.STAGE_ARTIFACT;
    expect(G.artifactUnlocked(s)).toBe(false);
  });

  it('향화를 바쳐 정해진 차례로 벼린다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    const first = B.ARTIFACTS[0];
    s.incense = first.cost - 1;
    expect(G.forgeArtifact(s)).toEqual([]);
    s.incense = first.cost + 5;
    expect(G.forgeArtifact(s)).toEqual([{ type: 'artifact', artifact: 0 }]);
    expect(s.artifacts).toBe(1);
    expect(s.incense).toBe(5);
    expect(G.nextArtifact(s)).toBe(B.ARTIFACTS[1]);
  });

  it('공격 법보는 공격을, 영력 법보는 영력 생산을 곱한다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    const atk = G.heroStats(s).atk;
    const hp = G.heroStats(s).hp;
    const rate = G.steadyQiRate(s);
    s.artifacts = 1;
    expect(B.ARTIFACTS[0].kind).toBe('atk');
    expect(G.heroStats(s).atk).toBeCloseTo(atk * B.ARTIFACT_MULT);
    expect(G.heroStats(s).hp).toBeCloseTo(hp);
    expect(G.steadyQiRate(s)).toBeCloseTo(rate);
    s.artifacts = 2;
    expect(B.ARTIFACTS[1].kind).toBe('qi');
    expect(G.steadyQiRate(s)).toBeCloseTo(rate * B.ARTIFACT_MULT);
    expect(G.heroStats(s).atk).toBeCloseTo(atk * B.ARTIFACT_MULT);
  });

  it('다섯 점을 다 벼리면 더 벼릴 것이 없다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    s.incense = 1e12;
    for (let i = 0; i < B.ARTIFACTS.length; i++) expect(G.forgeArtifact(s).length).toBe(1);
    expect(G.nextArtifact(s)).toBeNull();
    expect(G.canForgeArtifact(s)).toBe(false);
    expect(G.forgeArtifact(s)).toEqual([]);
    expect(G.artifactMult(s, 'atk')).toBe(B.ARTIFACT_MULT ** 3);
    expect(G.artifactMult(s, 'qi')).toBe(B.ARTIFACT_MULT ** 2);
  });

  it('값은 뒤로 갈수록 비싸다', () => {
    for (let i = 1; i < B.ARTIFACTS.length; i++) expect(B.ARTIFACTS[i].cost).toBeGreaterThan(B.ARTIFACTS[i - 1].cost);
  });

  it('선방의 상대는 기준 성장의 공격 법보를 셈한다', () => {
    const plain = B.IMMORTAL_REFERENCE_LEVELS[3];
    const armed = B.IMMORTAL_REFERENCE_LEVELS[4];
    expect(plain.artifacts ?? 0).toBe(0);
    expect(armed.artifacts).toBe(1);
    // 축기 숙련의 기준 공격은 레벨과 경지 배수에 법보 한 점의 배수가 더 곱해진다
    const before = G.referenceStats(B.IMMORTAL_STAGE + 3).atk;
    const after = G.referenceStats(B.IMMORTAL_STAGE + 4).atk;
    const levels = G.skillEffect(armed.swordArt) / G.skillEffect(plain.swordArt);
    expect(after / before).toBeCloseTo(levels * B.STAGE_MULT * B.ARTIFACT_MULT);
  });

  it('축기 초입의 상대는 법보 없이도 기준 성장으로 꺾는다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    const ref = B.IMMORTAL_REFERENCE_LEVELS[3];
    s.skills = { mentalArt: 100, swordArt: ref.swordArt, footwork: ref.footwork, bodyGuard: ref.bodyGuard };
    for (let foe = B.IMMORTAL_FOE + 12; foe < B.IMMORTAL_FOE + 16; foe++) expect(G.forecast(s, foe)).toBe('win');
  });

  it('축기와 금단의 상대는 백 년, 천 년 묵은 것이다', () => {
    expect(G.foeName(B.IMMORTAL_FOE + 11)).toBe('선방 97위 야차');
    expect(G.foeName(B.IMMORTAL_FOE + 12)).toBe('선방 96위 백 년 요호');
    expect(G.foeName(B.IMMORTAL_FOE + 24)).toBe('선방 84위 천 년 요호');
    // 좁은 자리에는 어느 서열인지를 빼고 적는다
    expect(G.foeShortName(B.IMMORTAL_FOE + 24)).toBe('84위 천 년 요호');
    expect(G.foeShortName(59)).toBe(G.foeName(59).replace('서열 ', ''));
    expect(G.foeName(B.IMMORTAL_FOE + 35)).toBe('선방 73위 천 년 야차');
  });

  it('금단의 마지막 상대는 선방 73위다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    expect(G.foeLimit(s)).toBe(B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT);
    expect(G.foeStage(B.IMMORTAL_FOE + 35)).toBe(B.STAGE_FURNACE + 2);
    expect(G.foeRank(B.IMMORTAL_FOE + 35)).toBe(73);
  });
});

describe('연단로', () => {
  it('금단 초입에 오르면 불이 들어온 채로 열린다', () => {
    const s = immortalAt(B.STAGE_FURNACE - 1);
    expect(G.furnaceUnlocked(s)).toBe(false);
    expect(G.canBake(s)).toBe(false);
    s.qi = 1e200;
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'furnace' });
    expect(G.stageName(s.stage)).toBe('금단 초입');
    expect(s.autoBake).toBe(true);
    // 다음 틱에 저절로 굽기 시작한다
    expect(G.tick(s)).toContainEqual({ type: 'bakeStart' });
    expect(s.baking).toBe(true);
  });

  it('영천수 한 병으로 한 시간에 한 알을 굽는다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    expect(G.springStock(s)).toBe(40);
    expect(G.startBake(s)).toEqual([{ type: 'bakeStart' }]);
    expect(s.bakeLeft).toBe(B.PILL_SECONDS);
    // 굽는 동안에는 또 넣지 못한다
    expect(G.startBake(s)).toEqual([]);
    const seen: G.GameEvent[] = [];
    G.advance(s, B.PILL_SECONDS - 1, (e) => seen.push(e));
    expect(s.pills).toBe(0);
    G.advance(s, 1, (e) => seen.push(e));
    expect(s.pills).toBe(1);
    expect(seen).toContainEqual({ type: 'pill', count: 1 });
    expect(s.baking).toBe(false);
    expect(G.springStock(s)).toBe(39);
    // 길어 온 영천수의 수는 그대로다. 쓴 것은 단약의 수로 센다
    expect(s.springs).toBe(40);
  });

  it('단약 한 알마다 영력 생산이 5%씩 는다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    const rate = G.steadyQiRate(s);
    s.pills = 10;
    expect(G.pillMult(s)).toBeCloseTo(1.5);
    expect(G.steadyQiRate(s)).toBeCloseTo(rate * 1.5);
  });

  it('영천수가 없으면 굽지 못한다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    s.pills = 40;
    expect(G.springStock(s)).toBe(0);
    expect(G.canBake(s)).toBe(false);
    expect(G.startBake(s)).toEqual([]);
    s.springs = 41;
    expect(G.canBake(s)).toBe(true);
  });

  it('이어 굽기를 켜 두면 다 구운 뒤 다음 알을 넣는다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    G.setAutoBake(s, true);
    G.advance(s, B.PILL_SECONDS * 2 + 10);
    expect(s.pills).toBe(2);
    expect(s.baking).toBe(true);
  });

  it('이어 굽기를 꺼 두면 한 알만 굽고 멈춘다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    G.startBake(s);
    G.advance(s, B.PILL_SECONDS * 2 + 10);
    expect(s.pills).toBe(1);
    expect(s.baking).toBe(false);
  });

  it('자리를 비운 동안에도 구워진다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    G.setAutoBake(s, true);
    const report = G.seclude(s, 10 * 3600);
    // 처음 10분은 틱으로, 나머지는 구간으로 셈한다. 열 시간이면 아홉 알이나 열 알이다
    expect(report.pills).toBeGreaterThanOrEqual(9);
    expect(report.pills).toBeLessThanOrEqual(10);
    expect(s.pills).toBe(report.pills);
  });

  it('자리를 비운 동안 영천수가 떨어지면 거기서 멈춘다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    G.setAutoBake(s, true);
    s.pills = 37;
    const report = G.seclude(s, 10 * 3600);
    expect(report.pills).toBe(3);
    expect(G.springStock(s)).toBe(0);
    expect(s.baking).toBe(false);
  });

  it('자리를 비운 동안 길어 온 영천수로 이어서 굽는다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    G.setAutoBake(s, true);
    s.autoExplore = true;
    s.pills = 40;
    const report = G.seclude(s, 10 * 3600);
    // 탐험대가 30분마다 한 병을 길어 오므로 굽는 속도(한 시간에 한 알)를 대고도 남는다
    expect(report.springs).toBeGreaterThanOrEqual(19);
    expect(report.pills).toBeGreaterThanOrEqual(8);
    expect(G.springStock(s)).toBeGreaterThan(5);
  });

  it('등선하기 전의 영천수는 내공 생산을 늘리고, 등선한 뒤에는 단약의 재료가 된다', () => {
    const mortal = G.createState();
    mortal.springs = 10;
    expect(G.springMult(mortal)).toBeCloseTo(1 + B.DEEP_CAVE_BONUS * 10);
    const s = immortalAt(B.STAGE_FURNACE);
    const rate = G.steadyQiRate(s);
    s.springs += 50;
    expect(G.steadyQiRate(s)).toBeCloseTo(rate);
  });
});

describe('2부의 저장', () => {
  it('법보와 단약, 굽던 것이 저장을 오간다', () => {
    const s = immortalAt(B.STAGE_FURNACE);
    s.artifacts = 3;
    s.pills = 7;
    G.setAutoBake(s, true);
    G.startBake(s);
    G.advance(s, 100);
    const back = deserialize(serialize(s))!;
    expect(back.artifacts).toBe(3);
    expect(back.pills).toBe(7);
    expect(back.baking).toBe(true);
    expect(back.bakeLeft).toBeCloseTo(B.PILL_SECONDS - 100);
    expect(back.autoBake).toBe(true);
    expect(G.steadyQiRate(back)).toBeCloseTo(G.steadyQiRate(s));
  });

  it('1부에서 축기 초입에 닿아 있던 저장은 법보가 열린 채로 이어진다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    const raw = JSON.parse(serialize(s));
    delete raw.state.artifacts;
    delete raw.state.pills;
    delete raw.state.baking;
    delete raw.state.bakeLeft;
    delete raw.state.autoBake;
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.artifacts).toBe(0);
    expect(back.pills).toBe(0);
    expect(back.baking).toBe(false);
    expect(G.artifactUnlocked(back)).toBe(true);
    expect(G.breakRequirement(back.stage)).not.toBeNull();
  });

  it('다시 등선할 수는 없지만, 등선하는 순간 법보와 단약은 0에서 시작한다', () => {
    const s = G.createState();
    s.fame = 1e200;
    while (s.stage < B.STAGE_LAST) {
      s.qi = 1e200;
      G.breakthrough(s);
    }
    s.rank = B.FOE_COUNT;
    s.summitAt = 1;
    s.artifacts = 2;
    s.pills = 9;
    s.baking = true;
    G.ascend(s);
    expect(s.artifacts).toBe(0);
    expect(s.artifactRefines).toBe(0);
    expect(s.pills).toBe(0);
    expect(s.baking).toBe(false);
  });
});

describe('법보 연마', () => {
  it('축기 숙련에 오르면 열린다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT);
    expect(G.artifactRefineUnlocked(s)).toBe(false);
    s.artifacts = 1;
    s.qi = 1e20;
    expect(G.canRefineArtifact(s)).toBe(false);
    s.fame = 1e200;
    const events = G.breakthrough(s);
    expect(events).toContainEqual({ type: 'unlock', what: 'artifactRefine' });
    expect(G.stageName(s.stage)).toBe('축기 숙련');
    expect(G.artifactRefineUnlocked(s)).toBe(true);
  });

  it('벼리지 않은 법보는 영력이 충분해도 연마하지 못한다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT_REFINE);
    s.qi = 1e30;
    expect(s.artifacts).toBe(0);
    expect(G.canRefineArtifact(s)).toBe(false);
    expect(G.refineArtifact(s)).toEqual([]);
    s.artifacts = 1;
    expect(G.canRefineArtifact(s)).toBe(true);
    expect(G.refineArtifact(s)).toEqual([{ type: 'artifactRefine', artifact: 0 }]);
    expect(s.artifactRefines).toBe(1);
    // 두 번째 법보를 아직 벼리지 않았으므로 더 연마하지 못한다
    expect(G.canRefineArtifact(s)).toBe(false);
  });

  it('연마할 때마다 영력 생산에 배수가 곱해지고 셈에도 적힌다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT_REFINE);
    s.artifacts = B.ARTIFACTS.length;
    const base = G.steadyQiRate(s);
    s.qi = 1e30;
    for (let i = 0; i < B.ARTIFACTS.length; i++) {
      expect(G.refineArtifact(s)).toEqual([{ type: 'artifactRefine', artifact: i }]);
      expect(G.artifactRefineMult(s)).toBeCloseTo(B.ARTIFACT_REFINE_MULT ** (i + 1));
      expect(G.steadyQiRate(s)).toBeCloseTo(base * B.ARTIFACT_REFINE_MULT ** (i + 1));
    }
    expect(G.nextArtifactRefine(s)).toBeNull();
    expect(G.canRefineArtifact(s)).toBe(false);
    const factor = G.qiBreakdown(s).factors.find((f) => f.label === '법보 연마');
    expect(factor?.mult).toBeCloseTo(B.ARTIFACT_REFINE_MULT ** B.ARTIFACTS.length);
  });

  it('천겁을 넘겨도 남고, 봉보 금제가 걸려 있으면 효력이 멎는다', () => {
    const s = immortalAt(B.STAGE_TRIBULATION);
    s.artifacts = 3;
    s.artifactRefines = 3;
    s.guard = true;
    s.lifeQi = 1e20;
    s.skills = { mentalArt: 220, swordArt: 220, footwork: 220, bodyGuard: 220 };
    expect(G.tribulate(s).some((e) => e.type === 'tribulation')).toBe(true);
    expect(s.artifactRefines).toBe(3);
    expect(G.artifactRefineMult(s)).toBeCloseTo(B.ARTIFACT_REFINE_MULT ** 3);
    // 봉보(1번 금제) 상태에서는 법보와 함께 연마 효력도 멎는다
    s.seals = 1;
    s.sealing = true;
    expect(G.sealed(s, 'artifact')).toBe(true);
    expect(G.artifactRefineMult(s)).toBe(1);
  });

  it('저장을 오가고 벼린 법보보다 큰 연마 수는 저장 복원 시 바로잡힌다', () => {
    const s = immortalAt(B.STAGE_ARTIFACT_REFINE);
    s.artifacts = 2;
    s.artifactRefines = 2;
    const back = deserialize(serialize(s))!;
    expect(back.artifactRefines).toBe(2);

    const raw = JSON.parse(serialize(s));
    raw.state.artifacts = 1;
    raw.state.artifactRefines = 4;
    const clamped = deserialize(JSON.stringify(raw))!;
    expect(clamped.artifactRefines).toBe(1);
  });
});
