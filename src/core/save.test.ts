import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { EXPORT_PREFIX, SAVE_APP, SAVE_VERSION, deserialize, exportSave, importSave, savedAtOf, serialize } from './save';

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
