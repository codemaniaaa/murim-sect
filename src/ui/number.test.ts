import { describe, expect, it } from 'vitest';
import { formatNumber, getNotation, setNotation } from '../core/format';
import { splitNumberUnit } from './number';

describe('수치 협주 분리(splitNumberUnit)', () => {
  it('숫자와 한글 단위(만·억·조·무량대수)를 정확히 나눈다', () => {
    expect(splitNumberUnit('4.12만')).toEqual({ num: '4.12', unit: '만' });
    expect(splitNumberUnit('2.4억')).toEqual({ num: '2.4', unit: '억' });
    expect(splitNumberUnit('1,234조')).toEqual({ num: '1,234', unit: '조' });
    expect(splitNumberUnit('1.00무량대수')).toEqual({ num: '1.00', unit: '무량대수' });
  });

  it('단위가 없는 수, 무한대, 지수 표기는 나누지 않고 num에 그대로 둔다', () => {
    expect(splitNumberUnit('0')).toEqual({ num: '0', unit: '' });
    expect(splitNumberUnit('9,999')).toEqual({ num: '9,999', unit: '' });
    expect(splitNumberUnit('12.5')).toEqual({ num: '12.5', unit: '' });
    expect(splitNumberUnit('∞')).toEqual({ num: '∞', unit: '' });
    expect(splitNumberUnit('1.23e24')).toEqual({ num: '1.23e24', unit: '' });
  });

  it('formatNumber의 실제 출력과 맞물린다', () => {
    const prev = getNotation();
    try {
      setNotation('units');
      expect(splitNumberUnit(formatNumber(41_200))).toEqual({ num: '4.12', unit: '만' });
      expect(splitNumberUnit(formatNumber(240_000_000))).toEqual({ num: '2.40', unit: '억' });
      setNotation('exp');
      expect(splitNumberUnit(formatNumber(1e24))).toEqual({ num: '1.00e24', unit: '' });
    } finally {
      setNotation(prev);
    }
  });
});
