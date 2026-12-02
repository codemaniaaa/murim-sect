import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { formLadder } from './forms';

describe('깨친 초식', () => {
  it('아직 하나도 깨치지 못했으면 점이 비고 첫 초식만 이름이 보인다', () => {
    const ladder = formLadder('mentalArt', 1, 0);
    expect(ladder.got).toBe(0);
    expect(ladder.current).toBeNull();
    expect(ladder.mult).toBe(1);
    expect(ladder.rows.map((row) => row.state)).toEqual(['next', 'later', 'later', 'later', 'later', 'later']);
    expect(ladder.rows.map((row) => row.name)).toEqual(['토납법', null, null, null, null, null]);
  });

  it('깨친 만큼 점이 차고 마지막으로 깨친 것이 지금 쓰는 초식이다', () => {
    // 사용자가 보낸 화면의 심법 50레벨. 10, 25, 50레벨의 셋을 깨쳤다
    const ladder = formLadder('mentalArt', 50, 3);
    expect(ladder.got).toBe(3);
    expect(ladder.current).toBe('대주천');
    expect(ladder.mult).toBe(8);
    expect(ladder.rows.map((row) => row.state)).toEqual(['done', 'done', 'done', 'next', 'later', 'later']);
    expect(ladder.rows.map((row) => row.name)).toEqual(['토납법', '소주천', '대주천', '삼화취정', null, null]);
    expect(ladder.rows.map((row) => row.level)).toEqual(B.FORM_MILESTONES);
  });

  it('마일스톤 바로 앞의 레벨에서는 아직 깨친 것이 아니다', () => {
    expect(formLadder('swordArt', 49, 2).current).toBe('발초심사');
    expect(formLadder('swordArt', 50, 3).current).toBe('선인지로');
  });

  it('환골탈태해서 레벨이 돌아가도 깨쳐 본 초식의 이름은 가리지 않는다', () => {
    const ladder = formLadder('bodyGuard', 12, 5);
    expect(ladder.got).toBe(1);
    expect(ladder.current).toBe('동피철골');
    expect(ladder.rows.map((row) => row.state)).toEqual(['done', 'next', 'later', 'later', 'later', 'later']);
    expect(ladder.rows.map((row) => row.name)).toEqual(['동피철골', '금종조', '도창불입', '수화불침', '만독불침', null]);
  });

  it('본 수가 적혀 있지 않은 옛 저장에서도 지금 깨친 초식의 이름은 보인다', () => {
    const ladder = formLadder('footwork', 100, 0);
    expect(ladder.rows.map((row) => row.name)).toEqual(['연자초수', '초상비', '등평도수', '팔보간선', '이형환위', null]);
  });

  it('여섯을 다 깨친 뒤로는 마지막 초식의 성이 오르고 효과에 그대로 곱한다', () => {
    const first = formLadder('mentalArt', 400, 6);
    expect(first.got).toBe(6);
    expect(first.mastery).toBe(1);
    expect(first.current).toBe('반박귀진');
    expect(first.masteryNext).toBe(450);
    expect(first.masterySpan).toBeNull();
    expect(first.mult).toBe(64);

    const third = formLadder('mentalArt', 500, 8);
    expect(third.got).toBe(6);
    expect(third.mastery).toBe(3);
    expect(third.current).toBe('반박귀진 3성');
    expect(third.masteryNext).toBe(550);
    // 450레벨에 2성, 500레벨에 3성에 이르렀다
    expect(third.masterySpan).toEqual([450, 500]);
    expect(third.mult).toBe(256);
    expect(third.rows.every((row) => row.state === 'done')).toBe(true);
  });

  it('십이성이 끝이라 그 뒤로는 다음 성이 없다', () => {
    const top = B.MILESTONES[B.MILESTONES.length - 1];
    const ladder = formLadder('swordArt', top + 30, B.MILESTONES.length);
    expect(ladder.mastery).toBe(B.MASTERY_MAX);
    expect(ladder.current).toBe(`검기종횡 ${B.MASTERY_MAX}성`);
    expect(ladder.masteryNext).toBeNull();
  });

  it('곱하는 값은 코어가 무공의 효과에 쓰는 것과 같다', () => {
    for (const level of [1, 9, 10, 26, 137, 400, 449, 450, 950, 1200]) {
      expect(formLadder('mentalArt', level, 0).mult * level).toBe(G.skillEffect(level));
    }
  });

  it('선계에서는 공법의 초식 이름을 쓴다', () => {
    const ladder = formLadder('swordArt', 30, 2, true);
    expect(ladder.current).toBe('비검참요');
    expect(ladder.rows[2].name).toBe('검광분영');
  });
});
