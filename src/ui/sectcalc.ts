/**
 * 문파 책갈피 맨 아래의 '문파의 셈'. 초당 은자(선계에서는 향화)와 내공 생산이 어디서 오는지 줄마다 적는다.
 * 주인공 책갈피의 '내공 생산의 셈'과 같은 꼴이다. 1배인 줄은 빼서 진행 초반에는 짧다
 */
import * as B from '../core/balance';
import * as G from '../core/game';

/** 셈의 한 줄. value는 이미 적은 글이다. note는 오른쪽 값 옆에 옅게 붙는 덧말이다 */
export interface SectLine {
  label: string;
  value: string;
  note?: string;
  sum?: boolean;
}

/** 숫자를 적는 법. 화면의 숫자 표기를 따르도록 밖에서 받는다 */
type Fmt = (n: number) => string;

const times = (m: number, fmt: Fmt) => `×${m < 10 ? m.toFixed(2) : fmt(m)}`;
const differs = (m: number) => Math.abs(m - 1) > 1e-9;

export function sectLines(s: G.GameState, fmt: Fmt): SectLine[] {
  const lines: SectLine[] = [];
  const share = (1 + s.rivals) / B.INCENSE_DIVISOR;
  B.DISCIPLE_TIERS.forEach((tier, i) => {
    const count = s.disciples[i];
    if (count <= 0) return;
    const label = `${tier.name} ${count}명`;
    if (s.ascended) lines.push({ label, value: `향화 ${(count * share).toFixed(1)}` });
    else lines.push({ label, value: `은자 ${fmt(count * tier.income)}`, note: `내공 +${Math.round(count * tier.bonus * 100)}%` });
  });
  if (s.ascended) {
    if (s.rivals > 0) lines.push({ label: `복속한 문파 ${s.rivals}곳`, value: `제자마다 향화 ×${1 + s.rivals}` });
    const branch = G.branchMult(s);
    if (differs(branch)) lines.push({ label: '하계 분파', value: `향화 ${times(branch, fmt)}` });
    lines.push({ label: '초당 향화', value: fmt(G.incenseRate(s)), sum: true });
    lines.push({ label: '초당 은자', value: fmt(G.silverRate(s)), sum: true });
    return lines;
  }
  const training = G.trainingMult(s);
  if (differs(training)) lines.push({ label: `연무장 ${s.halls.trainingGround}레벨`, value: `은자 ${times(training, fmt)}` });
  const escort = G.escortIncome(s);
  if (escort > 0) lines.push({ label: `표국 ${s.halls.escortAgency}레벨`, value: `은자 +${fmt(escort)}` });
  const relic = G.relicMult(s, 'silver');
  if (differs(relic)) lines.push({ label: '비고의 유물', value: `은자 ${times(relic, fmt)}` });
  const tribute = G.tributeSilverMult(s);
  if (differs(tribute)) lines.push({ label: `복속한 문파 ${s.rivals}곳의 조공`, value: `은자 ${times(tribute, fmt)}` });
  lines.push({ label: '초당 은자', value: fmt(G.silverRate(s)), sum: true });
  lines.push({ label: '내공 생산', value: times(G.sectMult(s), fmt), sum: true });
  return lines;
}
