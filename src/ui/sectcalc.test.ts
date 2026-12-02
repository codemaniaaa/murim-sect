import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import * as G from '../core/game';
import { sectLines } from './sectcalc';

const fmt = (n: number) => String(Math.round(n * 100) / 100);

describe('문파의 셈', () => {
  it('제자가 없는 계층과 1배인 줄은 빼서 처음에는 짧다', () => {
    const s = G.createState();
    s.disciples[0] = 3;
    const lines = sectLines(s, fmt);
    expect(lines.map((l) => l.label)).toEqual(['삼대 제자 3명', '초당 은자', '내공 생산']);
  });

  it('하계에서는 끝줄이 초당 은자와 내공 생산이다. 은자는 위의 줄들을 셈한 값과 같다', () => {
    const s = G.createState();
    s.disciples[0] = 10;
    s.disciples[1] = 4;
    s.halls.trainingGround = 2;
    s.halls.escortAgency = 1;
    const lines = sectLines(s, fmt);
    const sums = lines.filter((l) => l.sum);
    expect(sums.map((l) => l.label)).toEqual(['초당 은자', '내공 생산']);
    expect(sums[0].value).toBe(fmt(G.silverRate(s)));
    expect(sums[1].value).toBe(`×${G.sectMult(s).toFixed(2)}`);
    expect(lines.find((l) => l.label.startsWith('연무장'))?.value).toBe(`은자 ×${G.trainingMult(s).toFixed(2)}`);
    expect(lines.find((l) => l.label.startsWith('표국'))?.value).toBe(`은자 +${fmt(G.escortIncome(s))}`);
  });

  it('제자 줄에는 은자와 내공에 보태는 몫을 함께 적는다', () => {
    const s = G.createState();
    s.disciples[1] = 5;
    const line = sectLines(s, fmt)[0];
    expect(line.value).toBe(`은자 ${fmt(5 * B.DISCIPLE_TIERS[1].income)}`);
    expect(line.note).toBe(`내공 +${Math.round(5 * B.DISCIPLE_TIERS[1].bonus * 100)}%`);
  });

  it('분파 세 곳과 복속 문파 세 곳에서 제자 한 명의 몫이 실제 수입 증가량과 같다', () => {
    const s = G.createState();
    s.ascended = true;
    s.rivals = s.branches = 3;
    const before = G.incenseRate(s);
    s.disciples[0]++;
    expect(G.incensePerDisciple(s)).toBeCloseTo(0.10);
    expect(G.incenseRate(s) - before).toBeCloseTo(G.incensePerDisciple(s));
  });

  it('선계에서는 향화를 셈하고 끝줄이 초당 향화와 초당 은자다', () => {
    const s = G.createState();
    s.ascended = true;
    s.disciples[0] = 100;
    s.rivals = 2;
    const lines = sectLines(s, fmt);
    expect(lines.filter((l) => l.sum).map((l) => l.label)).toEqual(['초당 향화', '초당 은자']);
    expect(lines.find((l) => l.label === '초당 향화')?.value).toBe(fmt(G.incenseRate(s)));
    expect(lines.some((l) => l.label === '복속한 문파 2곳')).toBe(true);
  });
});
