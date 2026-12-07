import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { EXPORT_PREFIX, SAVE_APP, SAVE_VERSION, branchOf, deserialize, exportSave, importSave, savedAtOf, serialize, unseenOf } from './save';
import { SAVE_V3_IMMORTAL } from './save-fixture';

/** 꽤 진행한 상태. 저장에 들어가는 값이 고루 채워져 있다 */
function played(): G.GameState {
  const s = G.createState();
  s.fame = 1e200;
  while (s.stage < B.STAGE_AUTO_WAR) {
    s.qi = 1e200;
    G.breakthrough(s);
  }
  s.qi = 1.25e31;
  s.fame = 3.5e20;
  s.skills = { mentalArt: 441, swordArt: 409, footwork: 409, bodyGuard: 408 };
  s.disciples = [120, 103, 85, 67];
  s.halls = { trainingGround: 19, escortAgency: 16, seclusionRoom: 3 };
  s.bone = 128_264_109_342;
  s.rebirths = 55;
  s.manuals = 8;
  s.relics = 8;
  s.springs = 7;
  s.rivals = 6;
  s.tourBest = 89;
  s.time = 75_720.3;
  // 손으로 채운 값(환골탈태 횟수)에 맞춰 강호 기록도 채운다
  G.fillAnnals(s);
  return s;
}

/**
 * 2판(임시 저장 때)의 저장 한 벌. 그때 없던 값(영천수, 문파 대전, 자동화, 천하제일)이 빠져 있다.
 * 형식을 바꿀 때 이 글자가 계속 읽히는지 본다.
 */
const SAVE_V2 = JSON.stringify({
  version: 2,
  savedAt: 1_795_000_000_000,
  state: {
    time: 34_200,
    qi: 4.4e21,
    fame: 3.1e13,
    stage: 17,
    peak: 17,
    skills: { mentalArt: 321, swordArt: 289, footwork: 289, bodyGuard: 289 },
    rank: 71,
    duel: null,
    rest: 0,
    autoDuel: true,
    breath: 0,
    silver: 5.2e9,
    disciples: [106, 89, 71, 53],
    weapon: 3,
    halls: { trainingGround: 12, escortAgency: 13, seclusionRoom: 2 },
    elixir: 0,
    meridians: 8,
    autoUpgrade: true,
    autoUpgradeTimer: 0.4,
    fortuneActive: false,
    fortuneTimer: 133,
    fortuneSpot: 0.31,
    bone: 19_666_219,
    rebirths: 13,
    lifeQi: 9e22,
    pastQi: 7.7e22,
    lifeTime: 5_100,
    manuals: 7,
    studying: true,
    studyLeft: 4_000,
    relics: 5,
    exploring: false,
    exploreLeft: 0,
    ultCooldown: 12,
    autoUlt: true,
    tourWins: 74,
    tourBest: 75,
    tourCooldown: 200,
    seed: 123_456_789,
  },
});

/** 선방을 끝까지 꺾은 선계의 상태. 서열은 선방의 끝(208)이고 선계의 문이 열려 있다 */
function immortalDone(): G.GameState {
  const s = deserialize(SAVE_V3_IMMORTAL)!;
  s.duel = null;
  s.stage = B.IMMORTAL_STAGE_END;
  s.peak = B.IMMORTAL_STAGE_END;
  s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT;
  s.trueAt = 498_000;
  s.seals = 2;
  s.sealing = false;
  s.annals = {};
  G.fillAnnals(s);
  return s;
}

/** 저장한 글자의 상태를 손으로 고친다. 깨진 저장과 손으로 고친 저장을 흉내 낸다 */
function tampered(base: G.GameState, patch: (state: Record<string, any>) => void): string {
  const data = JSON.parse(serialize(base)) as { state: Record<string, any> };
  patch(data.state);
  return JSON.stringify(data);
}

/** 읽어 들인 진행이 첫 화면의 셈과 첫 틱, 다시 저장하기를 통과하는가 */
function expectPlayable(s: G.GameState): void {
  const hero = G.heroStats(s);
  expect([hero.atk, hero.hp, hero.spd, G.qiRate(s), G.combatPower(s)].every(Number.isFinite)).toBe(true);
  G.tick(s);
  expect(Number.isFinite(s.qi)).toBe(true);
  // 다시 저장한 것을 읽으면 틱을 돌린 그대로다. 숫자가 깨졌으면 null로 적혀서 달라진다
  expect(deserialize(serialize(s))).toEqual(s);
}

describe('저장 형식', () => {
  it('저장에는 게임의 표시와 버전, 저장한 때가 붙는다', () => {
    const data = JSON.parse(serialize(played(), 1_800_000_000_000)) as Record<string, unknown>;
    expect(data.app).toBe(SAVE_APP);
    expect(data.version).toBe(SAVE_VERSION);
    expect(data.savedAt).toBe(1_800_000_000_000);
    expect(savedAtOf(serialize(played(), 1_800_000_000_000))).toBe(1_800_000_000_000);
  });

  it('저장한 것을 되돌리면 같은 상태가 된다', () => {
    const s = played();
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('앞선 판의 저장을 옮겨 읽는다. 그때 없던 값은 처음 값으로 채운다', () => {
    const s = deserialize(SAVE_V2);
    expect(s).not.toBeNull();
    expect(G.stageName(s!.stage)).toBe('화경 대성');
    expect(s!.skills.mentalArt).toBe(321);
    expect(s!.disciples).toEqual([106, 89, 71, 53]);
    expect(s!.bone).toBe(19_666_219);
    expect(s!.studying).toBe(true);
    expect(s!.tourBest).toBe(75);
    expect(s!.seed).toBe(123_456_789);
    // 2판에 없던 값
    expect(s!.springs).toBe(0);
    expect(s!.rivals).toBe(0);
    expect(s!.autoBreak).toBe(false);
    expect(s!.summitAt).toBe(0);
    expect(savedAtOf(SAVE_V2)).toBe(1_795_000_000_000);
  });

  it('옮겨 읽은 저장은 그대로 이어서 돌아간다', () => {
    const s = deserialize(SAVE_V2)!;
    const qi = s.qi;
    G.advance(s, 60);
    expect(s.qi).toBeGreaterThan(qi);
    expect(Number.isFinite(s.qi)).toBe(true);
    // 다시 저장하면 지금 판이 된다
    expect((JSON.parse(serialize(s)) as { version: number }).version).toBe(SAVE_VERSION);
  });

  it('빈 상태와 다른 게임의 저장은 다음 후보에 자리를 넘긴다', () => {
    const data = JSON.parse(serialize(played()));
    for (const state of [{}, { qi: 1 }, { time: 1 }, []]) {
      expect(deserialize(JSON.stringify({ ...data, state }))).toBeNull();
    }
    expect(deserialize(JSON.stringify({ ...data, app: 'other' }))).toBeNull();
  });

  it('표에 없는 병기로도 저장을 복구해 첫 화면의 능력치를 계산한다', () => {
    for (const weapon of [-1, 0.5, B.WEAPONS.length]) {
      const s = played();
      s.weapon = weapon;
      const restored = deserialize(serialize(s))!;
      expect(restored.weapon).toBe(0);
      expect(Number.isFinite(G.heroStats(restored).atk)).toBe(true);
    }
  });

  it('상태가 깨진 저장은 읽지 않는다', () => {
    const broken = JSON.parse(serialize(played())) as { state: Record<string, unknown> };
    broken.state.qi = null;
    expect(deserialize(JSON.stringify(broken))).toBeNull();
    expect(deserialize(JSON.stringify({ version: SAVE_VERSION, state: 7 }))).toBeNull();
    expect(deserialize(JSON.stringify({ version: '3', state: {} }))).toBeNull();
    expect(deserialize('{"version":')).toBeNull();
  });

  it('깨진 값은 처음 값으로 되돌려 읽는다', () => {
    // JSON은 NaN과 무한을 null로 적고, 손으로 고친 글자에는 글자가 섞인다. 그대로 들이면 규칙 곳곳에 번지고 멀쩡한 저장을 덮는다
    const broken = JSON.parse(serialize(played())) as { state: Record<string, unknown> };
    const skills = broken.state.skills as Record<string, unknown>;
    const halls = broken.state.halls as Record<string, unknown>;
    broken.state.silver = null;
    broken.state.fame = 'abc';
    broken.state.autoDuel = 'yes';
    broken.state.duel = { foe: 3, heroHp: null, foeHp: 10, elapsed: 0, repeat: false };
    broken.state.disciples = [120, null, 85, 'x'];
    broken.state.annals = { 'realm-0': 0, rebirth: null };
    skills.swordArt = null;
    halls.trainingGround = 'ten';
    const s = deserialize(JSON.stringify(broken));
    expect(s).not.toBeNull();
    expect(s!.silver).toBe(0);
    expect(s!.fame).toBe(0);
    expect(s!.autoDuel).toBe(false);
    expect(s!.duel).toBeNull();
    expect(s!.disciples).toEqual([120, 0, 85, 0]);
    expect(s!.skills.swordArt).toBe(0);
    expect(s!.skills.mentalArt).toBe(441);
    expect(s!.halls.trainingGround).toBe(0);
    expect(Object.values(s!.annals).every((at) => Number.isFinite(at))).toBe(true);
    // 고친 값으로 한 틱을 돌려도 숫자가 깨지지 않는다
    G.tick(s!);
    expect(Number.isFinite(s!.qi)).toBe(true);
    expect(Number.isFinite(s!.silver)).toBe(true);
  });

  it('멀쩡한 저장은 고치지 않는다', () => {
    const s = played();
    expect(deserialize(serialize(s))).toEqual(s);
  });
});

describe('복구한 저장의 범위', () => {
  it('3판의 선계 저장을 깎지 않고 읽는다. 그때 없던 값은 채운다', () => {
    const s = deserialize(SAVE_V3_IMMORTAL);
    expect(s).not.toBeNull();
    const saved = (JSON.parse(SAVE_V3_IMMORTAL) as { state: Record<string, unknown> }).state;
    // 적혀 있던 값은 하나도 달라지지 않는다. 강호 기록의 때를 모르는 줄(-1)도 그대로다
    expect(s).toMatchObject(saved);
    expect(G.stageName(s!.stage)).toBe('화신 숙련');
    expect(G.stageName(s!.peak)).toBe('도겁 숙련');
    expect(G.foeName(s!.rank)).toBe('선방 55위 십만 년 야차');
    // 3판 초기에 없던 값
    expect(s!.runs).toEqual([]);
    expect(s!.codexClaimed).toBe(0);
    expect(s!.achievements).toContain('ascend');
    expect(s!.achievements).toContain('kalpa-first');
    expect(s!.achievements).not.toContain('true-summit');
    expectPlayable(s!);
  });

  it('옮겨 읽은 2판의 저장도 첫 화면과 첫 틱, 다시 저장하기를 통과한다', () => {
    expectPlayable(deserialize(SAVE_V2)!);
  });

  // 규칙이 실제로 내는 끝자리 값들이다. 범위 검사가 이것을 깎으면 멀쩡한 진행이 줄어든다
  it('생사현관까지 뚫은 아홉 맥은 깎지 않는다', () => {
    const s = played();
    s.stage = B.STAGE_DEATH_GATE;
    s.peak = B.STAGE_DEATH_GATE;
    s.meridians = B.MERIDIANS.length + 1;
    G.fillAnnals(s);
    const restored = deserialize(serialize(s))!;
    expect(restored.meridians).toBe(9);
    expect(restored).toEqual(s);
    expectPlayable(restored);
  });

  it('환골탈태한 직후에는 최고 경지가 지금 경지보다 높다. 그대로 둔다', () => {
    const s = played();
    s.pastQi = 1e30;
    s.lifeQi = 1e31;
    expect(G.rebirth(s).some((e) => e.type === 'rebirth')).toBe(true);
    expect(s.stage).toBe(0);
    expect(s.peak).toBe(B.STAGE_AUTO_WAR);
    const restored = deserialize(serialize(s))!;
    expect(restored).toEqual(s);
    expect(restored.peak).toBeGreaterThan(restored.stage);
    expectPlayable(restored);
  });

  it('때를 모르는 강호 기록(-1)은 지우지도 0으로 올리지도 않는다', () => {
    const s = played();
    s.annals = { 'realm-0': 0, 'realm-1': -1, 'realm-2': -1, rebirth: -1 };
    G.fillAnnals(s);
    const restored = deserialize(serialize(s))!;
    expect(restored.annals['realm-1']).toBe(-1);
    expect(restored.annals.rebirth).toBe(-1);
    expect(restored.annals).toEqual(s.annals);
  });

  it('선방을 끝까지 꺾은 서열 208은 깎지 않는다', () => {
    const s = immortalDone();
    expect(s.rank).toBe(208);
    const restored = deserialize(serialize(s))!;
    expect(restored).toEqual(s);
    expect(G.allFoesBeaten(restored)).toBe(true);
    expect(G.trueSummitReached(restored)).toBe(true);
    expectPlayable(restored);
  });

  it('강호 서열이 끝난 뒤로 이어진 무림대회의 판은 끊지 않는다', () => {
    const s = played();
    const round = B.FOE_COUNT + 4;
    s.tourWins = round;
    s.tourBest = round;
    s.duel = { foe: round, heroHp: G.heroStats(s).hp, foeHp: G.tourFoeStats(round).hp, elapsed: 1.2, repeat: false, tour: true };
    const restored = deserialize(serialize(s))!;
    expect(restored.duel).toEqual(s.duel);
    expect(restored.tourWins).toBe(round);
    expect(G.tourActive(restored)).toBe(true);
    expect(G.tourFoeName(restored.duel!.foe)).toBe('은거 고수 5');
    expectPlayable(restored);
  });

  // 세계와 경지, 서열이 어긋난 저장은 고쳐 쓸 수 없다. 읽지 않고 다음 사본에 자리를 넘긴다
  it.each<[string, () => G.GameState, (state: Record<string, any>) => void]>([
    ['경지가 정수가 아니다', played, (s) => (s.stage = 1.5)],
    ['경지가 음수다', played, (s) => (s.stage = -1)],
    ['강호의 경지가 표를 넘는다', played, (s) => (s.stage = s.peak = B.STAGE_COUNT)],
    ['경지가 터무니없이 크다', played, (s) => (s.stage = s.peak = 1048)],
    ['최고 경지가 터무니없이 크다', played, (s) => (s.peak = 1e9)],
    ['최고 경지가 정수가 아니다', played, (s) => (s.peak = 20.5)],
    ['등선하지 않았는데 최고 경지가 선계다', played, (s) => (s.peak = B.IMMORTAL_STAGE + 3)],
    ['서열이 음수다', played, (s) => (s.rank = -5)],
    ['서열이 정수가 아니다', played, (s) => (s.rank = 1.5)],
    ['강호 서열이 끝을 넘는다', played, (s) => (s.rank = B.FOE_COUNT + 1)],
    ['등선하지 않았는데 등선했다고 적혀 있다', played, (s) => (s.ascended = true)],
    ['등선했는데 경지가 하계의 것이다', immortalDone, (s) => (s.stage = 0)],
    ['등선했는데 서열이 강호의 것이다', immortalDone, (s) => (s.rank = 3)],
    ['등선했는데 등선하지 않았다고 적혀 있다', immortalDone, (s) => (s.ascended = false)],
    ['선계의 경지가 표를 넘는다', immortalDone, (s) => (s.stage = s.peak = B.IMMORTAL_STAGE_END + 1)],
    ['선계의 최고 경지가 터무니없이 크다', immortalDone, (s) => (s.peak = 1e9)],
    ['선방의 서열이 끝을 넘는다', immortalDone, (s) => (s.rank = B.IMMORTAL_FOE + B.IMMORTAL_FOE_COUNT + 1)],
    ['금제의 수가 깨진 데다 경지도 깨졌다', immortalDone, (s) => ((s.seals = 1e9), (s.stage = null))],
    ['근골이 터무니없이 커서 내공 생산이 무한이 된다', played, (s) => (s.bone = 1e308)],
    ['연승 기록이 터무니없이 커서 내공 생산이 무한이 된다', played, (s) => (s.tourBest = 1e9)],
  ])('읽지 않는다: %s', (_name, base, patch) => {
    const text = tampered(base(), patch);
    expect(deserialize(text)).toBeNull();
    expect(importSave(text)).toBeNull();
  });

  // 진행 수와 양이 어긋난 저장은 규칙이 낼 수 있는 값으로 맞춰 읽는다
  it.each<[string, () => G.GameState, (state: Record<string, any>) => void, (s: G.GameState) => void]>([
    ['비급의 수가 음수', played, (s) => (s.manuals = -1), (s) => expect(s.manuals).toBe(0)],
    ['비급의 수가 표를 넘는다', played, (s) => (s.manuals = 99), (s) => expect(s.manuals).toBe(B.MANUALS.length)],
    ['비급의 수가 소수', played, (s) => (s.manuals = 3.7), (s) => expect(s.manuals).toBe(3)],
    ['다 읽은 장경각에서 해독하는 중', played, (s) => ((s.studying = true), (s.studyLeft = 5)), (s) => expect([s.studying, s.studyLeft, s.manuals]).toEqual([false, 0, 8])],
    ['유물의 수가 음수', played, (s) => (s.relics = -3), (s) => expect(s.relics).toBe(0)],
    ['유물의 수가 표를 넘는다', played, (s) => (s.relics = 1e9), (s) => expect(s.relics).toBe(B.RELICS.length)],
    ['복속 문파의 수가 음수', played, (s) => (s.rivals = -1), (s) => expect(s.rivals).toBe(0)],
    ['복속 문파의 수가 표를 넘는다', played, (s) => (s.rivals = 11), (s) => expect(s.rivals).toBe(B.RIVALS.length)],
    ['법보의 수가 음수', immortalDone, (s) => (s.artifacts = -1), (s) => expect(s.artifacts).toBe(0)],
    ['법보의 수가 표를 넘는다', immortalDone, (s) => (s.artifacts = 6), (s) => expect(s.artifacts).toBe(B.ARTIFACTS.length)],
    ['분파의 수가 음수', immortalDone, (s) => (s.branches = -1), (s) => expect(s.branches).toBe(0)],
    ['분파의 수가 표를 넘는다', immortalDone, (s) => (s.branches = 1e9), (s) => expect(s.branches).toBe(B.BRANCHES.length)],
    ['금제의 수가 터무니없이 크다', immortalDone, (s) => (s.seals = 1e9), (s) => expect([s.seals, Object.keys(s.annals).filter((k) => k.startsWith('seal-')).length]).toEqual([5, 5])],
    ['금제의 수가 음수', immortalDone, (s) => (s.seals = -2), (s) => expect(s.seals).toBe(0)],
    ['금제를 다 넘겼는데 금제를 건 채다', immortalDone, (s) => ((s.seals = 5), (s.sealing = true)), (s) => expect(s.sealing).toBe(false)],
    ['하계에서 금제를 걸었고 선계의 문이 열렸다', played, (s) => ((s.sealing = true), (s.trueAt = 77)), (s) => expect([s.sealing, s.trueAt, G.trueSummitReached(s)]).toEqual([false, 0, false])],
    ['경맥의 수가 음수', played, (s) => (s.meridians = -1), (s) => expect(s.meridians).toBe(0)],
    ['경맥의 수가 소수', played, (s) => (s.meridians = 2.7), (s) => expect(s.meridians).toBe(2)],
    ['생사경에 오르기 전인데 생사현관을 뚫었다', played, (s) => (s.meridians = 9), (s) => expect(s.meridians).toBe(B.MERIDIANS.length)],
    ['경맥의 수가 생사현관을 넘는다', played, (s) => ((s.stage = s.peak = B.STAGE_DEATH_GATE), (s.meridians = 12)), (s) => expect(s.meridians).toBe(9)],
    ['근골이 음수', played, (s) => (s.bone = -100), (s) => expect([s.bone, G.qiRate(s) > 0]).toEqual([0, true])],
    ['지난 생의 내공이 음수', played, (s) => (s.pastQi = -1e30), (s) => expect([s.pastQi, Number.isFinite(G.rebirthGain(s))]).toEqual([0, true])],
    ['내공과 시간이 음수', played, (s) => ((s.qi = -5), (s.time = -9)), (s) => expect([s.qi, s.time]).toEqual([0, 0])],
    ['쉬는 시간과 대기 시간이 음수', played, (s) => ((s.rest = -3), (s.tourCooldown = -1), (s.ultCooldown = -8)), (s) => expect([s.rest, s.tourCooldown, s.ultCooldown]).toEqual([0, 0, 0])],
    ['무공 레벨이 음수이거나 소수', played, (s) => ((s.skills.swordArt = -3), (s.skills.footwork = 12.9)), (s) => expect([s.skills.swordArt, s.skills.footwork]).toEqual([0, 12])],
    ['심법이 0레벨', played, (s) => (s.skills.mentalArt = 0), (s) => expect(s.skills.mentalArt).toBe(1)],
    ['깨친 초식의 수가 표를 넘는다', played, (s) => (s.forms.swordArt = 99), (s) => expect(s.forms.swordArt).toBe(B.MILESTONES.length)],
    ['제자의 수가 음수이거나 소수', played, (s) => (s.disciples = [-5, 2.5, 85, 67]), (s) => expect(s.disciples).toEqual([0, 2, 85, 67])],
    ['전각의 레벨이 음수', played, (s) => (s.halls.escortAgency = -4), (s) => expect(s.halls.escortAgency).toBe(0)],
    ['영수의 레벨이 음수', immortalDone, (s) => (s.beast = -1), (s) => expect(s.beast).toBe(1)],
    ['겨루던 상대의 번호가 음수', played, (s) => (s.duel = { foe: -1, heroHp: 10, foeHp: 10, elapsed: 0, repeat: false }), (s) => expect(s.duel).toBeNull()],
    ['겨루던 상대의 번호가 소수', played, (s) => (s.duel = { foe: 1.5, heroHp: 10, foeHp: 10, elapsed: 0, repeat: true }), (s) => expect(s.duel).toBeNull()],
    ['하계에서 선방의 상대와 겨루는 중', played, (s) => (s.duel = { foe: B.IMMORTAL_FOE + 2, heroHp: 10, foeHp: 10, elapsed: 0, repeat: false }), (s) => expect(s.duel).toBeNull()],
    ['선계에서 강호의 상대와 겨루는 중', immortalDone, (s) => (s.duel = { foe: 40, heroHp: 10, foeHp: 10, elapsed: 0, repeat: true }), (s) => expect([s.duel, s.rank]).toEqual([null, 208])],
    ['선계에서 무림대회를 치르는 중', immortalDone, (s) => (s.duel = { foe: 3, heroHp: 10, foeHp: 10, elapsed: 0, repeat: false, tour: true }), (s) => expect(s.duel).toBeNull()],
    ['선방의 끝을 넘은 상대와 겨루는 중', immortalDone, (s) => (s.duel = { foe: 208, heroHp: 10, foeHp: 10, elapsed: 0, repeat: true }), (s) => expect(s.duel).toBeNull()],
    ['겨룬 시간이 음수', played, (s) => (s.duel = { foe: 0, heroHp: 10, foeHp: 10, elapsed: -4, repeat: true }), (s) => expect(s.duel).toBeNull()],
    ['회차 기록의 경지가 표 밖', played, (s) => (s.runs = [{ kind: 'rebirth', num: 1, seconds: 10, gained: 5, stage: 1e9 }, { kind: 'rebirth', num: 2, seconds: 10, gained: 5, stage: 12 }, { kind: 'kalpa', num: 1, seconds: -1, gained: 5, stage: 45 }]), (s) => expect(s.runs).toEqual([{ kind: 'rebirth', num: 2, seconds: 10, gained: 5, stage: 12 }])],
  ])('맞춰 읽는다: %s', (_name, base, patch, check) => {
    const restored = deserialize(tampered(base(), patch));
    expect(restored).not.toBeNull();
    check(restored!);
    expectPlayable(restored!);
  });

  it('강호 기록은 범위를 본 뒤에 채운다. 터무니없는 수만큼 줄을 만들지 않는다', () => {
    const restored = deserialize(tampered(immortalDone(), (s) => ((s.seals = 1e9), (s.annals = {}))))!;
    // 적힐 수 있는 일에 등선하면서 오르는 연기(따로 적지 않는 줄) 하나를 더한 것이 끝이다
    expect(Object.keys(restored.annals).length).toBeLessThanOrEqual(G.annalTotal() + 1);
  });
});

describe('내보내기와 가져오기', () => {
  it('내보낸 글자를 가져오면 같은 상태가 된다', () => {
    const s = played();
    const text = exportSave(s, 1_800_000_000_000);
    expect(text.startsWith(EXPORT_PREFIX)).toBe(true);
    // 복사하다 깨지지 않게 영문자와 숫자, 기호 몇 가지로만 적는다
    expect(/^[A-Za-z0-9+/=-]+$/.test(text)).toBe(true);
    expect(importSave(text)).toEqual(s);
  });

  it('앞뒤의 빈칸과 중간의 줄바꿈은 무시한다', () => {
    const s = played();
    const text = exportSave(s);
    const wrapped = `\n  ${text.slice(0, 40)}\n${text.slice(40, 90)}\r\n${text.slice(90)}  \n`;
    expect(importSave(wrapped)).toEqual(s);
  });

  it('머리말 없이 저장 글자를 그대로 붙여 넣어도 읽는다', () => {
    const s = played();
    expect(importSave(serialize(s))).toEqual(s);
    expect(importSave(SAVE_V2)).not.toBeNull();
  });

  it('읽을 수 없는 글자는 받지 않는다', () => {
    const text = exportSave(played());
    expect(importSave('')).toBeNull();
    expect(importSave('   ')).toBeNull();
    expect(importSave('아무 글자')).toBeNull();
    expect(importSave(EXPORT_PREFIX)).toBeNull();
    expect(importSave(`${EXPORT_PREFIX}!!!`)).toBeNull();
    // 잘려서 붙은 글자
    expect(importSave(text.slice(0, Math.floor(text.length / 2)))).toBeNull();
  });
});

describe('겨루던 판과 서열', () => {
  const fight = (foe: number, repeat: boolean) => ({ foe, heroHp: 1e300, foeHp: 1e-9, elapsed: 0, repeat });
  /** 강호 서열에서 99명을 꺾고 검신만 남긴 하계의 상태 */
  function nearTop(): G.GameState {
    const s = played();
    s.duel = null;
    s.stage = B.STAGE_LAST;
    s.peak = B.STAGE_LAST;
    s.rank = B.FOE_COUNT - 1;
    s.autoDuel = false;
    s.autoTour = false;
    G.fillAnnals(s);
    return s;
  }

  it('새 상대에게 도전하는 판의 상대가 서열과 다르면 그 판만 거두고 서열은 지킨다', () => {
    // 전에는 이 사본을 그대로 읽어서 첫 틱에 이기는 순간 꺾은 수가 99에서 11로 돌아갔다
    const s = deserialize(tampered(nearTop(), (state) => (state.duel = fight(10, false))))!;
    expect(s).not.toBeNull();
    expect(s.duel).toBeNull();
    expect(s.rank).toBe(B.FOE_COUNT - 1);
    const seen: G.GameEvent[] = [];
    G.advance(s, 5, (e) => seen.push(e));
    expect(seen.some((e) => e.type === 'duelEnd')).toBe(false);
    expect(s.rank).toBe(B.FOE_COUNT - 1);
    expectPlayable(s);
  });

  it.each<[string, () => G.GameState, number, boolean]>([
    ['서열보다 앞의 상대에게 새로 도전하는 판', nearTop, B.FOE_COUNT - 2, false],
    ['아직 꺾지 않은 상대를 되풀이하는 판', nearTop, B.FOE_COUNT - 1, true],
    ['선방에서 서열보다 앞의 상대에게 새로 도전하는 판', immortalDone, B.IMMORTAL_FOE + 20, false],
  ])('%s은 거둔다', (_label, base, foe, repeat) => {
    const state = base();
    if (state.ascended) state.rank = B.IMMORTAL_FOE + 53;
    const s = deserialize(tampered(state, (data) => (data.duel = fight(foe, repeat))))!;
    expect(s).not.toBeNull();
    expect([s.duel, s.rank]).toEqual([null, state.rank]);
  });

  it.each<[string, () => G.GameState, (rank: number) => number, boolean]>([
    ['지금의 서열과 겨루는 판', nearTop, (rank) => rank, false],
    ['이미 꺾은 상대를 되풀이하는 판', nearTop, (rank) => rank - 1, true],
    ['가장 약한 상대를 되풀이하는 판', nearTop, () => 0, true],
    ['선방에서 지금의 서열과 겨루는 판', immortalDone, (rank) => rank, false],
    ['선방의 첫 상대를 되풀이하는 판', immortalDone, () => B.IMMORTAL_FOE, true],
  ])('%s은 그대로 읽는다', (_label, base, pick, repeat) => {
    const state = base();
    if (state.ascended) state.rank = B.IMMORTAL_FOE + 53;
    const duel = { ...fight(pick(state.rank), repeat), foeHp: 1e300, elapsed: 2.5 };
    const s = deserialize(tampered(state, (data) => (data.duel = duel)))!;
    expect(s).not.toBeNull();
    expect(s.duel).toEqual(duel);
    expect(s.rank).toBe(state.rank);
  });

  it('실제 3판의 선계 저장에 있던 판은 그대로 읽힌다', () => {
    const saved = (JSON.parse(SAVE_V3_IMMORTAL) as { state: { duel: unknown; rank: number } }).state;
    const s = deserialize(SAVE_V3_IMMORTAL)!;
    expect(s.duel).toEqual(saved.duel);
    expect(s.rank).toBe(saved.rank);
  });

  it('틱으로 돌린 진행의 판은 언제 저장해도 그대로 읽힌다', () => {
    // 규칙이 내는 판은 늘 이 검사를 지난다. 자동 비무로 새 상대와 되풀이를 오가며 틱마다 저장해 본다
    const s = G.createState();
    s.skills = { mentalArt: 30, swordArt: 30, footwork: 20, bodyGuard: 20 };
    s.peak = B.STAGE_AUTO_DUEL;
    s.autoDuel = true;
    const kinds = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      G.tick(s);
      if (!s.duel) continue;
      kinds.add(s.duel.repeat ? 'repeat' : 'new');
      expect(deserialize(serialize(s))!.duel).toEqual(s.duel);
    }
    expect([...kinds].sort()).toEqual(['new', 'repeat']);
  });
});

describe('사본에 덧붙여 적는 것', () => {
  it('읽어 보지 못한 저장소와 갈래를 적고 다시 읽는다. 진행은 그대로 읽힌다', () => {
    const text = serialize(G.createState(), 1_000, 6, { unseen: { db: { seq: 4, savedAt: 500 } }, branch: 'x1' });
    expect(unseenOf(text)).toEqual({ db: { seq: 4, savedAt: 500 } });
    expect(branchOf(text)).toBe('x1');
    expect(deserialize(text)).toEqual(G.createState());
  });

  it('적지 않은 사본에는 아무것도 붙지 않는다. 전의 사본과 글자가 같다', () => {
    // 덧붙인 것이 없을 때 글자가 달라지면 두 저장소의 같은 사본을 다른 것으로 본다
    const plain = serialize(G.createState(), 1_000, 6);
    expect(serialize(G.createState(), 1_000, 6, { unseen: {} })).toBe(plain);
    expect(Object.keys(JSON.parse(plain) as object)).toEqual(['app', 'version', 'savedAt', 'seq', 'state']);
    expect(branchOf(plain)).toBeNull();
    expect(branchOf('글자')).toBeNull();
    expect(branchOf(null)).toBeNull();
  });
});
