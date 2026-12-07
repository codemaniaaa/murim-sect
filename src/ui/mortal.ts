/**
 * 등선한 뒤에 하계의 것이 듣는가. 선계의 몸에는 하계의 병기와 비급, 유물이 닿지 않는다(`heroStats`, `steadyQiRate`).
 * 화면은 등선한 뒤에도 '병기의 공격 ×8', '내공 생산 ×2'처럼 듣지 않는 효과를 그대로 적고 있었다.
 * 폐관실이 '선계에서는 폐관실 효과 없음'이라고 적는 것과 같은 말로 맞춘다
 */
import * as B from '../core/balance';
import type { RelicKind } from '../core/balance';
import type { MortalLeftover } from '../core/game';

/** 듣지 않는 효과의 자리에 적는 글. what은 '병기'처럼 무엇의 효과인지 적는 말이다 */
export function dormantText(what = ''): string {
  // '효과'와 '없음'은 붙여 둔다. 진열판의 좁은 칸에서 '선계에서는 효과 / 없음'으로 갈렸다
  return `선계에서는 ${what ? `${what} ` : ''}효과\u00a0없음`;
}

/** 유물이 지금 듣는가. 은자 수입을 올리는 유물만 등선한 뒤에도 듣는다. 하계의 문파는 그대로 은자를 번다 */
export function relicWorks(kind: RelicKind, ascended: boolean): boolean {
  return !ascended || kind === 'silver';
}

/** 못다 한 수집 하나. 얼마나 이뤘는지를 함께 적어서 무엇이 모자란지 보이게 한다 */
function leftoverLabel(item: MortalLeftover): string {
  if (item.kind === 'weapon') return `${B.WEAPONS[item.need - 1].name}(지금 ${B.WEAPONS[item.have - 1].name})`;
  if (item.kind === 'manuals') return `비급 ${item.have}/${item.need}권`;
  return `무림대회 ${item.have}/${item.need}연승`;
}

/**
 * 등선의 문에 적는 말. 못다 한 수집이 없으면 빈 글이라 줄이 보이지 않는다.
 * 전에는 두 번 누르는 확인 어디에도 등선하면 대장간과 새 해독, 무림대회가 닫힌다는 말이 없어서,
 * 넘고 나서야 그 업적과 화첩을 얻을 길이 없어진 것을 알았다
 */
export function ascendWarning(items: readonly MortalLeftover[]): string {
  if (items.length === 0) return '';
  return `하계에 못다 한 수집: ${items.map(leftoverLabel).join(' · ')}. 등선하면 하계에서는 더 채우지 못하고, 그 업적과 화첩은 선계의 문을 연 뒤에야 거둔다`;
}
