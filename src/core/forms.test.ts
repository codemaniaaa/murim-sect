import { describe, expect, it } from 'vitest';
import * as B from './balance';
import * as G from './game';
import { deserialize, serialize } from './save';

function rich(): G.GameState {
  const s = G.createState();
  s.qi = 1e300;
  s.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
  return s;
}

describe('초식', () => {
  it('무공마다 여섯이고 이름이 겹치지 않는다', () => {
    const names: string[] = [];
    for (const id of B.SKILL_ORDER) {
      expect(B.FORMS[id].length).toBe(B.FORM_MILESTONES.length);
      expect(B.IMMORTAL_FORMS[id].length).toBe(B.FORM_MILESTONES.length);
      names.push(...B.FORMS[id]);
    }
    expect(new Set(names).size).toBe(names.length);
    // 비급과 유물의 이름과도 겹치지 않는다
    for (const other of [...B.MANUALS, ...B.RELICS]) expect(names).not.toContain(other.name);
  });

  it('마일스톤에 닿으면 그 무공의 초식을 차례로 깨친다', () => {
    const s = rich();
    const seen = G.buySkill(s, 'swordArt', B.MILESTONES[1] - 1);
    const forms = seen.filter((e) => e.type === 'milestone');
    expect(forms).toEqual([
      { type: 'milestone', skill: 'swordArt', level: B.MILESTONES[0], form: B.FORMS.swordArt[0], first: true },
      { type: 'milestone', skill: 'swordArt', level: B.MILESTONES[1], form: B.FORMS.swordArt[1], first: true },
    ]);
    expect(s.forms.swordArt).toBe(2);
    expect(s.forms.footwork).toBe(0);
  });

  it('다음에 깨칠 초식을 미리 알려 준다', () => {
    expect(G.nextForm('footwork', 1)).toBe(B.FORMS.footwork[0]);
    expect(G.nextForm('footwork', B.MILESTONES[0])).toBe(B.FORMS.footwork[1]);
    expect(G.nextForm('footwork', B.MILESTONES[B.MILESTONES.length - 1])).toBeNull();
  });

  it('마지막 초식을 깨친 뒤로는 50레벨마다 그 초식의 성이 오른다', () => {
    const last = B.FORM_MILESTONES[B.FORM_MILESTONES.length - 1];
    expect(B.MILESTONES.slice(B.FORM_MILESTONES.length, B.FORM_MILESTONES.length + 3)).toEqual([last + 50, last + 100, last + 150]);
    expect(B.MILESTONES[B.MILESTONES.length - 1]).toBe(last + B.MASTERY_STEP * (B.MASTERY_MAX - 1));
    expect(G.nextForm('swordArt', last)).toBe(`${B.FORMS.swordArt[5]} 2성`);
    expect(G.nextForm('swordArt', last + 50)).toBe(`${B.FORMS.swordArt[5]} 3성`);
    expect(G.nextForm('swordArt', last, true)).toBe(`${B.IMMORTAL_FORMS.swordArt[5]} 2성`);
    expect(G.formName('mentalArt', B.MILESTONES.length - 1)).toBe(`${B.FORMS.mentalArt[5]} ${B.MASTERY_MAX}성`);
    // 성이 오를 때도 효과가 두 배가 된다
    expect(G.skillEffect(last + 50) / G.skillEffect(last + 49)).toBeCloseTo((2 * (last + 50)) / (last + 49));

    const s = rich();
    const seen = G.buySkill(s, 'swordArt', last + 49).filter((e) => e.type === 'milestone');
    expect(seen[seen.length - 1]).toEqual({ type: 'milestone', skill: 'swordArt', level: last + 50, form: `${B.FORMS.swordArt[5]} 2성`, first: true });
    expect(s.forms.swordArt).toBe(B.FORM_MILESTONES.length + 1);
  });

  it('환골탈태한 뒤 다시 오르는 길에서는 새로 깨쳤다고 알리지 않는다', () => {
    const s = rich();
    s.fame = 1e300;
    while (s.stage < B.STAGE_REBIRTH) G.breakthrough(s);
    G.buySkill(s, 'swordArt', B.MILESTONES[2]);
    expect(s.forms.swordArt).toBe(3);
    s.lifeQi = 1e30;
    G.rebirth(s);
    expect(s.skills.swordArt).toBe(1);
    expect(s.forms.swordArt).toBe(3);

    s.qi = 1e300;
    const again = G.buySkill(s, 'swordArt', B.MILESTONES[3]).filter((e) => e.type === 'milestone');
    expect(again.map((e) => (e.type === 'milestone' ? e.first : null))).toEqual([false, false, false, true]);
    expect(s.forms.swordArt).toBe(4);
  });

  it('깨친 초식의 수가 저장된다', () => {
    const s = rich();
    G.buySkill(s, 'bodyGuard', 60);
    const loaded = deserialize(serialize(s))!;
    expect(loaded.forms).toEqual(s.forms);
    expect(loaded.forms.bodyGuard).toBe(3);
  });

  it('초식을 적기 전의 저장은 지금 레벨로, 환골탈태한 적이 있으면 올라 본 경지로 셈한다', () => {
    const s = rich();
    s.skills = { mentalArt: 120, swordArt: 60, footwork: 30, bodyGuard: 5 };
    const old = JSON.parse(serialize(s)) as { state: Record<string, unknown> };
    delete old.state.forms;
    expect(deserialize(JSON.stringify(old))!.forms).toEqual({ mentalArt: 4, swordArt: 3, footwork: 2, bodyGuard: 0 });

    // 초절정까지 올랐다가 막 환골탈태한 몸. 무공은 1레벨이지만 초식은 이미 깨쳤다
    const reborn = rich();
    reborn.skills = { mentalArt: 1, swordArt: 1, footwork: 1, bodyGuard: 1 };
    reborn.rebirths = 3;
    reborn.peak = B.STAGE_LIBRARY;
    const older = JSON.parse(serialize(reborn)) as { state: Record<string, unknown> };
    delete older.state.forms;
    const count = G.milestoneCount(B.REFERENCE_LEVELS[B.STAGE_LIBRARY].swordArt);
    expect(count).toBeGreaterThan(3);
    expect(deserialize(JSON.stringify(older))!.forms).toEqual({ mentalArt: count, swordArt: count, footwork: count, bodyGuard: count });
  });
});
