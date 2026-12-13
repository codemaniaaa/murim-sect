import type { SkillId } from './core/balance';
import type { GameEvent } from './core/game';

type Milestone = Extract<GameEvent, { type: 'milestone' }>;

/** 일괄 강화에서 처음 익힌 단계만 센다. 기록은 모두 남기되 무대와 표지에는 맨 끝의 이름만 띄운다. */
export function awakenings(events: readonly GameEvent[]) {
  const learned = new Map<SkillId, { last: Milestone; count: number }>();
  for (const event of events) {
    if (event.type === 'rebirth' || event.type === 'ascend' || event.type === 'tribulation') {
      learned.clear();
    } else if (event.type === 'milestone' && event.first) {
      learned.set(event.skill, { last: event, count: (learned.get(event.skill)?.count ?? 0) + 1 });
    }
  }
  return learned;
}
