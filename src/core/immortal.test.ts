import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

/** 천하제일이 되어 문 앞에 선 상태. 문파는 제자 380명에 맞수 아홉 곳을 복속시켰다 */
function atGate(): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_LAST) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.autoUpgrade = false;
  s.autoDuel = false;
  s.autoBreak = false;
  s.autoExplore = false;
  s.autoWar = false;
  s.autoMeridian = false;
  s.autoTour = false;
  s.autoUlt = false;
  s.skills = { mentalArt: 500, swordArt: 480, footwork: 480, bodyGuard: 480 };
  s.rank = B.FOE_COUNT;
  s.summitAt = 1000;
  s.bone = 9.4e13;
  s.meridians = 9;
  s.manuals = B.MANUALS.length;
  s.relics = B.RELICS.length;
  s.springs = 40;
  s.tourBest = 99;
  s.rivals = 9;
  s.weapon = B.WEAPONS.length - 1;
  s.disciples = [120, 100, 85, 75];
  s.qi = 1e60;
  s.fame = 1e30;
  return s;
}

function ascended(): G.GameState {
  const s = atGate();
  G.ascend(s);
  return s;
}

describe('등선', () => {
  it('천하제일이 되기 전에는 문을 넘지 못한다', () => {
    const s = atGate();
    s.summitAt = 0;
    expect(G.canAscend(s)).toBe(false);
    expect(G.ascend(s)).toEqual([]);
    expect(s.ascended).toBe(false);
  });

  it('영근은 근골의 자릿수다', () => {
    expect(G.rootFor(0)).toBe(1);
    expect(G.rootFor(9)).toBe(1);
    expect(G.rootFor(10)).toBe(2);
    expect(G.rootFor(9e12)).toBe(13);
    expect(G.rootFor(9.4e13)).toBe(14);
  });

  it('하계의 몸이 사라지고 문파는 남는다', () => {
    const s = atGate();
    const events = G.ascend(s);
    expect(events).toEqual([{ type: 'ascend', root: 14 }]);
    expect(s.ascended).toBe(true);
    expect(s.qi).toBe(0);
    expect(s.fame).toBe(0);
    expect(s.bone).toBe(0);
    expect(s.meridians).toBe(0);
    expect(s.skills).toEqual({ mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 });
    expect(G.stageName(s.stage)).toBe('연기 초입');
    // 남는 것
    expect(s.disciples).toEqual([120, 100, 85, 75]);
    expect(s.manuals).toBe(B.MANUALS.length);
    expect(s.relics).toBe(B.RELICS.length);
    expect(s.rivals).toBe(9);
    expect(s.tourBest).toBe(99);
    // 한 번뿐이다
    expect(G.canAscend(s)).toBe(false);
  });

  it('열려 있던 하계의 기능은 닫히지 않는다', () => {
    const s = ascended();
    expect(G.sectUnlocked(s)).toBe(true);
    expect(G.caveUnlocked(s)).toBe(true);
    expect(G.warUnlocked(s)).toBe(true);
    expect(G.automationUnlocked(s)).toBe(true);
    expect(G.ultUnlocked(s)).toBe(true);
    expect(G.autoDuelUnlocked(s)).toBe(true);
  });

  it('환골탈태, 경맥, 무림대회, 영약은 없어진다', () => {
    const s = ascended();
    s.qi = 1e200;
    s.silver = 1e200;
    expect(G.rebirthUnlocked(s)).toBe(false);
    expect(G.canRebirth(s)).toBe(false);
    expect(G.meridianUnlocked(s)).toBe(false);
    expect(G.tourUnlocked(s)).toBe(false);
    expect(G.canEnterTour(s)).toBe(false);
    expect(G.canTakeElixir(s)).toBe(false);
  });
});

describe('영력', () => {
  it('하계의 배수가 닿지 않는다. 공법과 경지, 영근만 곱한다', () => {
    const s = ascended();
    expect(G.steadyQiRate(s)).toBeCloseTo(1 * (1 + B.ROOT_MULT_PER * 14));
    // 하계의 것을 더 쌓아도 달라지지 않는다
    s.springs = 400;
    s.tourBest = 300;
    s.disciples = [900, 900, 900, 900];
    expect(G.steadyQiRate(s)).toBeCloseTo(1 * (1 + B.ROOT_MULT_PER * 14));
    s.skills.mentalArt = 10;
    expect(G.steadyQiRate(s)).toBeCloseTo(10 * 2 * (1 + B.ROOT_MULT_PER * 14));
  });

  it('하계의 병기와 비급, 유물은 전투에 쓰이지 않는다', () => {
    const s = ascended();
    s.skills = { mentalArt: 1, swordArt: 10, footwork: 10, bodyGuard: 10 };
    const h = G.heroStats(s);
    expect(h.atk).toBeCloseTo(B.ATK_PER_EFFECT * 20);
    expect(h.hp).toBeCloseTo(B.HP_BASE + B.HP_PER_EFFECT * 20);
  });

  it('듣지 않는 병기와 폐관실에는 은자를 쓰지 못한다. 은자를 버는 전각은 그대로 올린다', () => {
    const s = ascended();
    s.weapon = 0;
    s.silver = 1e30;
    // 하계에서는 같은 은자로 벼리고 올릴 수 있었다
    const mortal = atGate();
    mortal.weapon = 0;
    mortal.silver = 1e30;
    expect(G.canForge(mortal)).toBe(true);
    expect(G.canUpgradeHall(mortal, 'seclusionRoom')).toBe(true);

    expect(G.canForge(s)).toBe(false);
    expect(G.forgeWeapon(s)).toEqual([]);
    expect(G.canUpgradeHall(s, 'seclusionRoom')).toBe(false);
    expect(G.upgradeHall(s, 'seclusionRoom')).toEqual([]);
    expect(s.weapon).toBe(0);
    expect(s.silver).toBe(1e30);
    // 연무장과 표국은 선계에서도 은자 수입과 문파 전력을 올린다
    expect(G.canUpgradeHall(s, 'trainingGround')).toBe(true);
    expect(G.canUpgradeHall(s, 'escortAgency')).toBe(true);
  });

  it('듣지 않는 비급은 새로 해독하지 못한다. 등선하기 전에 시작한 해독은 끝까지 간다', () => {
    const mortal = atGate();
    mortal.manuals = 0;
    mortal.silver = 1e30;
    expect(G.canStudy(mortal)).toBe(true);

    // 값을 치르고 시작한 해독은 등선해도 버리지 않는다
    G.startStudy(mortal);
    expect(mortal.studying).toBe(true);
    G.ascend(mortal);
    G.advance(mortal, B.MANUALS[0].seconds + 1);
    expect(mortal.studying).toBe(false);
    expect(mortal.manuals).toBe(1);

    // 그 뒤로는 은자가 있어도 새로 시작하지 못한다
    mortal.silver = 1e30;
    expect(G.canStudy(mortal)).toBe(false);
    expect(G.startStudy(mortal)).toEqual([]);
    expect(mortal.studying).toBe(false);
    expect(mortal.silver).toBe(1e30);
  });

  it('경지의 배수는 연기 초입부터 다시 센다', () => {
    expect(G.realmMult(B.IMMORTAL_STAGE)).toBe(1);
    expect(G.realmMult(B.IMMORTAL_STAGE + 2)).toBe(B.STAGE_MULT ** 2);
  });

  it('공법의 이름과 초식은 선계의 것이다', () => {
    const s = ascended();
    expect(G.artName(s, 'mentalArt')).toBe('태청결');
    s.qi = 1e30;
    const events = G.buySkill(s, 'swordArt', 9);
    expect(events).toContainEqual({ type: 'milestone', skill: 'swordArt', level: 10, form: '어검출초', first: true });
    expect(G.nextForm('swordArt', 10, true)).toBe('비검참요');
  });
});

describe('영근과 향화', () => {
  it('향화는 제자의 수와 복속시킨 문파의 수로 정해진다', () => {
    const s = atGate();
    expect(G.incenseRate(s)).toBe(0);
    G.ascend(s);
    expect(G.incenseRate(s)).toBeCloseTo((380 * 10) / B.INCENSE_DIVISOR);
    s.rivals = 10;
    expect(G.incenseRate(s)).toBeCloseTo((380 * 11) / B.INCENSE_DIVISOR);
  });

  it('틱마다 쌓이고 자리를 비운 동안에도 쌓인다', () => {
    const s = ascended();
    G.advance(s, 100);
    expect(s.incense).toBeCloseTo(3800, 0);
    const before = s.incense;
    G.seclude(s, 3600);
    expect(s.incense - before).toBeCloseTo(38 * 3600, -2);
  });

  it('향화를 바쳐 영근을 기른다. 값은 한 번마다 는다', () => {
    const s = ascended();
    expect(G.canGrowRoot(s)).toBe(false);
    s.incense = B.ROOT_COST_BASE;
    expect(G.growRoot(s)).toEqual([{ type: 'root', root: 15 }]);
    expect(s.incense).toBe(0);
    expect(G.rootCost(s)).toBe(Math.ceil(B.ROOT_COST_BASE * B.ROOT_COST_GROWTH));
    expect(G.rootMult(s)).toBeCloseTo(1 + B.ROOT_MULT_PER * 15);
  });
});

describe('선방', () => {
  it('백팔 위에서 시작하고 명성도 다시 센다', () => {
    const s = ascended();
    expect(s.rank).toBe(B.IMMORTAL_FOE);
    expect(G.foeName(s.rank)).toBe('선방 108위 요호');
    expect(G.foeName(99)).toBe('서열 1위 검신');
    expect(G.fameReward(B.IMMORTAL_FOE)).toBe(B.FAME_BASE);
    expect(G.foeStage(B.IMMORTAL_FOE + 3)).toBe(B.IMMORTAL_STAGE);
    expect(G.foeStage(B.IMMORTAL_FOE + 4)).toBe(B.IMMORTAL_STAGE + 1);
  });

  it('소단계의 네 명을 다 꺾고 영력이 차야 돌파한다', () => {
    const s = ascended();
    const req = G.breakRequirement(s.stage)!;
    expect(req.qi).toBe(B.IMMORTAL_BREAK_QI_BASE);
    expect(req.fame).toBe(G.immortalFameUpTo(4));
    s.qi = req.qi;
    s.fame = req.fame - 1;
    expect(G.canBreakthrough(s)).toBe(false);
    s.fame = req.fame;
    expect(G.breakthrough(s)[0]).toEqual({ type: 'breakthrough', stage: B.IMMORTAL_STAGE + 1 });
    expect(G.stageName(s.stage)).toBe('연기 숙련');
  });

  it('지금 만든 끝에서는 더 돌파하지 못한다', () => {
    expect(B.IMMORTAL_STAGE_END).toBeGreaterThan(B.STAGE_FURNACE);
    expect(B.IMMORTAL_BREAK_QI_STEPS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE - 1);
    expect(B.IMMORTAL_REFERENCE_LEVELS.length).toBe(B.IMMORTAL_STAGE_END - B.IMMORTAL_STAGE + 1);
    expect(G.breakRequirement(B.IMMORTAL_STAGE_END)).toBeNull();
    expect(G.breakRequirement(B.STAGE_LAST)).toBeNull();
  });

  it('선방의 상대를 아직 꺾지 못했으면 하계의 상대와 되풀이해 겨루지 않는다', () => {
    const s = ascended();
    s.autoDuel = true;
    expect(G.lastBeaten(s)).toBe(-1);
    G.advance(s, 30);
    expect(s.duel).toBeNull();
    expect(s.fame).toBe(0);
  });

  it('공법을 올리면 선방의 상대를 꺾고, 꺾은 상대와 되풀이해 겨룬다', () => {
    const s = ascended();
    s.autoDuel = true;
    s.skills = { mentalArt: 60, swordArt: 56, footwork: 56, bodyGuard: 56 };
    expect(G.canBeat(s, s.rank)).toBe(true);
    G.advance(s, 20);
    expect(s.rank).toBeGreaterThan(B.IMMORTAL_FOE);
    expect(s.fame).toBeGreaterThan(0);
    expect(G.lastBeaten(s)).toBe(s.rank - 1);
  });

  it('열두 명을 다 꺾으면 더 도전할 상대가 없다', () => {
    const s = ascended();
    s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT;
    expect(G.allFoesBeaten(s)).toBe(true);
  });
});

describe('등선한 뒤의 폐관과 저장', () => {
  it('오래 비워도 영력과 향화가 쌓이고 값이 깨지지 않는다', () => {
    const s = ascended();
    s.autoDuel = true;
    s.autoBreak = true;
    s.autoUpgrade = true;
    const report = G.seclude(s, 8 * 3600);
    expect(report.qi).toBeGreaterThan(0);
    expect(Number.isFinite(s.qi)).toBe(true);
    expect(Number.isFinite(s.fame)).toBe(true);
    expect(s.skills.mentalArt).toBeGreaterThan(50);
    expect(s.stage).toBeGreaterThanOrEqual(B.IMMORTAL_STAGE);
    expect(s.stage).toBeLessThanOrEqual(B.IMMORTAL_STAGE_END);
    // 폐관실은 하계에 있어서 덤이 붙지 않는다
    expect(report.bonusQi).toBe(0);
  });

  it('저장했다 읽어도 선계에 있다', () => {
    const s = ascended();
    s.incense = 1234;
    s.rootGrown = 3;
    const back = deserialize(serialize(s))!;
    expect(back.ascended).toBe(true);
    expect(back.root).toBe(14);
    expect(back.rootGrown).toBe(3);
    expect(back.incense).toBe(1234);
    expect(back.stage).toBe(B.IMMORTAL_STAGE);
  });

  it('등선이 없던 때의 저장은 하계에 있는 것으로 읽는다', () => {
    const s = atGate();
    const raw = JSON.parse(serialize(s)) as { state: Record<string, unknown> };
    for (const key of ['ascended', 'ascendedAt', 'root', 'rootGrown', 'incense']) delete raw.state[key];
    const back = deserialize(JSON.stringify(raw))!;
    expect(back.ascended).toBe(false);
    expect(back.root).toBe(0);
    expect(G.canAscend(back)).toBe(true);
  });
});

describe('오행 영맥', () => {
  it('연기 숙련에 오르면 열리고 영력으로 다섯 줄기를 차례로 정화한다', () => {
    const s = ascended();
    s.qi = 1e20;
    // 연기 초입에서는 아직 열리지 않는다
    expect(G.spiritVeinUnlocked(s)).toBe(false);
    expect(G.canPurifySpiritVein(s)).toBe(false);
    expect(G.purifySpiritVein(s)).toEqual([]);

    const req = G.breakRequirement(s.stage)!;
    s.fame = req.fame;
    const broke = G.breakthrough(s);
    expect(broke).toContainEqual({ type: 'unlock', what: 'spiritVein' });
    expect(G.spiritVeinUnlocked(s)).toBe(true);

    const rateBefore = G.steadyQiRate(s);
    for (let i = 0; i < B.SPIRIT_VEINS.length; i++) {
      const def = B.SPIRIT_VEINS[i];
      s.qi = def.cost - 1;
      expect(G.canPurifySpiritVein(s)).toBe(false);
      s.qi = def.cost;
      expect(G.canPurifySpiritVein(s)).toBe(true);
      expect(G.purifySpiritVein(s)).toEqual([{ type: 'spiritVein', index: i }]);
      expect(s.qi).toBe(0);
      expect(s.spiritVeins).toBe(i + 1);
    }
    expect(G.nextSpiritVein(s)).toBeNull();
    expect(G.canPurifySpiritVein(s)).toBe(false);
    expect(G.steadyQiRate(s)).toBeCloseTo(rateBefore * B.SPIRIT_VEIN_MULT ** B.SPIRIT_VEINS.length);
    const factor = G.qiBreakdown(s).factors.find((f) => f.label === '영맥');
    expect(factor?.mult).toBeCloseTo(B.SPIRIT_VEIN_MULT ** B.SPIRIT_VEINS.length);
  });

  it('정화한 오행 영맥은 천겁을 넘겨도 남고 저장을 오간다', () => {
    const s = ascended();
    s.fame = 1e200;
    while (s.stage < B.STAGE_TRIBULATION) {
      s.qi = 1e200;
      G.breakthrough(s);
    }
    s.qi = 1e20;
    G.purifySpiritVein(s);
    G.purifySpiritVein(s);
    expect(s.spiritVeins).toBe(2);

    // 체력과 영력을 넉넉히 주어 천겁을 넘긴다
    s.guard = true;
    s.skills = { mentalArt: 250, swordArt: 250, footwork: 250, bodyGuard: 250 };
    s.lifeQi = 1e22;
    expect(G.canTribulate(s)).toBe(true);
    G.tribulate(s);
    expect(s.stage).toBe(B.IMMORTAL_STAGE);
    expect(s.spiritVeins).toBe(2);

    // 저장했다 읽어도 남고, 옛 저장(항목 없음)은 0으로 읽는다
    const back = deserialize(serialize(s))!;
    expect(back.spiritVeins).toBe(2);
    const raw = JSON.parse(serialize(s)) as { state: Record<string, unknown> };
    delete raw.state.spiritVeins;
    const legacy = deserialize(JSON.stringify(raw))!;
    expect(legacy.spiritVeins).toBe(0);
  });
});
