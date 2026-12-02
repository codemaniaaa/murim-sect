/**
 * 문파 책갈피 맨 아래의 '문파의 셈'. 초당 은자(선계에서는 향화)와 내공 생산이 어디서 오는지 줄마다 적는다.
 * 주인공 책갈피의 '내공 생산의 셈'과 같은 꼴이다. 1배인 줄은 빼서 진행 초반에는 짧다
 */
import * as B from '../core/balance';
import * as G from '../core/game';
import { formatMultiplier, formatRate } from '../core/format';

/** 셈의 한 줄. value는 이미 적은 글이다. note는 오른쪽 값 옆에 옅게 붙는 덧말이다 */
export interface SectLine {
  label: string;
  value: string;
  note?: string;
  sum?: boolean;
}

/** 숫자를 적는 법. 화면의 숫자 표기를 따르도록 밖에서 받는다 */
type Fmt = (n: number) => string;

const differs = (m: number) => Math.abs(m - 1) > 1e-9;

export function sectLines(s: G.GameState, fmt: Fmt): SectLine[] {
  const lines: SectLine[] = [];
  B.DISCIPLE_TIERS.forEach((tier, i) => {
    const count = s.disciples[i];
    if (count <= 0) return;
    const label = `${tier.name} ${fmt(count)}명`;
    if (s.ascended) lines.push({ label, value: `초당 바탕 향화 ${formatRate(count / B.INCENSE_DIVISOR)}` });
    // 제자 카드가 '한 명당 문파 배수 +0.01'이라고 적는다. 같은 이름과 단위로 적어야 카드의 값에 제자 수를 곱한 것임이 보인다
    else lines.push({ label, value: `은자 ${fmt(count * tier.income)}`, note: `문파 배수 +${formatRate(count * tier.bonus)}` });
  });
  if (s.ascended) {
    if (s.rivals > 0) lines.push({ label: `복속한 문파 ${s.rivals}곳`, value: `제자마다 향화 ×${1 + s.rivals}` });
    const branch = G.branchMult(s);
    if (differs(branch)) lines.push({ label: '하계 분파', value: `향화 ${formatMultiplier(branch)}` });
    lines.push({ label: '초당 향화', value: formatRate(G.incenseRate(s)), sum: true });
    lines.push({ label: '초당 은자', value: fmt(G.silverRate(s)), sum: true });
    return lines;
  }
  const training = G.trainingMult(s);
  if (differs(training)) lines.push({ label: `연무장 ${s.halls.trainingGround}레벨`, value: `은자 ${formatMultiplier(training)}` });
  const escort = G.escortIncome(s);
  if (escort > 0) lines.push({ label: `표국 ${s.halls.escortAgency}레벨`, value: `은자 +${fmt(escort)}` });
  const relic = G.relicMult(s, 'silver');
  if (differs(relic)) lines.push({ label: '비고의 유물', value: `은자 ${formatMultiplier(relic)}` });
  const tribute = G.tributeSilverMult(s);
  if (differs(tribute)) lines.push({ label: `복속한 문파 ${s.rivals}곳의 조공`, value: `은자 ${formatMultiplier(tribute)}` });
  lines.push({ label: '초당 은자', value: fmt(G.silverRate(s)), sum: true });
  lines.push({ label: '문파 배수', value: formatMultiplier(G.sectMult(s)), note: '내공 생산에 곱한다', sum: true });
  return lines;
}

/**
 * 맞수 문파 하나를 복속시켜 얻는 것. rivals는 복속시킨 뒤의 문파 수다.
 * 등선한 뒤에는 조공이 내공 생산에 닿지 않고 제자가 올리는 향화를 늘린다. 전에는 선계에서도 '내공 생산'이라고 적었다.
 * 하계 분파의 줄('향화 생산 ×1 → ×1.5')과 같은 꼴로 적는다. '제자마다 향화'로 적으면 좁은 창에서 세 줄이 된다
 */
export function tributeGain(ascended: boolean, rivals: number): string {
  const silver = `은자 수입 ×${B.WAR_SILVER_MULT}`;
  if (!ascended) return `${silver} · 내공 생산 ×${B.WAR_QI_MULT}`;
  return `${silver} · 향화 생산 ×${rivals} → ×${rivals + 1}`;
}
