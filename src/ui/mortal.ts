/**
 * 등선한 뒤에 하계의 것이 듣는가. 선계의 몸에는 하계의 병기와 비급, 유물이 닿지 않는다(`heroStats`, `steadyQiRate`).
 * 화면은 등선한 뒤에도 '병기의 공격 ×8', '내공 생산 ×2'처럼 듣지 않는 효과를 그대로 적고 있었다.
 * 폐관실이 '선계에서는 폐관실 효과 없음'이라고 적는 것과 같은 말로 맞춘다
 */
import type { RelicKind } from '../core/balance';

/** 듣지 않는 효과의 자리에 적는 글. what은 '병기'처럼 무엇의 효과인지 적는 말이다 */
export function dormantText(what = ''): string {
  // '효과'와 '없음'은 붙여 둔다. 진열판의 좁은 칸에서 '선계에서는 효과 / 없음'으로 갈렸다
  return `선계에서는 ${what ? `${what} ` : ''}효과\u00a0없음`;
}

/** 유물이 지금 듣는가. 은자 수입을 올리는 유물만 등선한 뒤에도 듣는다. 하계의 문파는 그대로 은자를 번다 */
export function relicWorks(kind: RelicKind, ascended: boolean): boolean {
  return !ascended || kind === 'silver';
}
