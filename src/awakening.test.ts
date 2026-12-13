import { describe, expect, it } from 'vitest';
import { awakenings } from './awakening';
import { buySkill, createState } from './core/game';

describe('무공서에 남기는 각성', () => {
  it('일괄 강화로 넘은 초식과 성을 무공마다 모으고 마지막 이름을 남긴다', () => {
    const s = createState();
    s.qi = 1e100;
    const events = [...buySkill(s, 'mentalArt', 49), ...buySkill(s, 'swordArt', 949)];
    const learned = awakenings(events);
    expect(learned.get('mentalArt')).toMatchObject({ count: 3, last: { form: '대주천' } });
    expect(learned.get('swordArt')).toMatchObject({ count: 17, last: { form: '검기종횡 12성' } });
    expect(events.filter(e => e.type === 'milestone')).toHaveLength(20);
  });

  it('환골탈태 뒤 이미 아는 두 초식은 다시 세지 않는다', () => {
    const s = createState();
    s.qi = 1e10;
    s.forms.mentalArt = 2;
    expect(awakenings(buySkill(s, 'mentalArt', 9)).size).toBe(0);
    expect(awakenings(buySkill(s, 'mentalArt', 40)).get('mentalArt')).toMatchObject({ count: 1, last: { form: '대주천' } });
  });

  it('등선 직전에 익힌 무공은 새 공법의 각성에 섞지 않는다', () => {
    const s = createState();
    s.qi = 1e10;
    const before = buySkill(s, 'mentalArt', 24);
    const next = createState();
    next.ascended = true;
    next.qi = 1e10;
    const after = buySkill(next, 'mentalArt', 9);
    expect(awakenings([...before, { type: 'ascend', root: 1 }, ...after]).get('mentalArt'))
      .toMatchObject({ count: 1, last: { form: '인기입체' } });
  });
});
