import { describe, expect, it } from 'vitest';
import { formatExp, formatMultiplier, formatNumber, formatRate, formatSpeed, setNotation } from './format';

describe('생산과 배수의 표기', () => {
  it('제자 한 명의 초당 향화와 분파 보너스를 표시한다', () => {
    expect(formatRate(0.01)).toBe('0.01');
    expect(formatRate(0.015)).toBe('0.015');
  });

  it('정수 배수는 짧게 적고 작은 증가분과 큰 수의 단위를 보존한다', () => {
    expect(formatMultiplier(2)).toBe('×2');
    expect(formatMultiplier(1.02)).toBe('×1.02');
    expect(formatMultiplier(1e4)).toBe('×1.00만');
  });
});

describe('속도의 표기', () => {
  it('작을 때는 소수 둘째 자리까지 적는다. 1.00과 1.80이 다르게 보여야 한다', () => {
    expect(formatSpeed(1)).toBe('1.00');
    expect(formatSpeed(0.8)).toBe('0.80');
    expect(formatSpeed(43.21)).toBe('43.21');
  });

  it('커지면 소수를 줄이고 쉼표를 찍는다. 다른 수와 모양을 맞춘다', () => {
    expect(formatSpeed(508.2)).toBe('508.2');
    expect(formatSpeed(4321)).toBe('4,321');
    expect(formatSpeed(12345.67)).toBe('12,345');
  });

  it('잘못된 값에도 깨지지 않는다', () => {
    expect(formatSpeed(-1)).toBe('0.00');
    expect(formatSpeed(Infinity)).toBe('∞');
  });
});

describe('큰 수의 표기', () => {
  // 다른 시험이 기본값을 쓰므로 끝나면 되돌린다
  const each = (fn: () => void) => () => {
    try {
      fn();
    } finally {
      setNotation('units');
    }
  };

  it('기본은 만·억·조 단위다', () => {
    expect(formatNumber(1.96e24)).toBe('1.96자');
    expect(formatNumber(12345)).toBe('1.23만');
  });

  it('무량대수의 다음 단위부터는 지수와 한글 단위를 겹쳐 쓰지 않는다', () => {
    expect(formatNumber(9.999e71)).toBe('9,999무량대수');
    expect(formatNumber(1e72)).toBe('1.00e72');
    expect(formatNumber(1e100)).toBe('1.00e100');
  });

  it(
    '조까지만 단위로 적으면 경부터는 지수다',
    each(() => {
      setNotation('mixed');
      expect(formatNumber(9.99e15)).toBe('9,990조');
      expect(formatNumber(1e16)).toBe('1.00e16');
      expect(formatNumber(1.96e24)).toBe('1.96e24');
    }),
  );

  it(
    '지수로 적으면 백만부터 지수다. 그 아래는 쉼표를 찍는다',
    each(() => {
      setNotation('exp');
      expect(formatNumber(999999)).toBe('999,999');
      expect(formatNumber(1e6)).toBe('1.00e6');
      expect(formatNumber(4.5e30)).toBe('4.50e30');
    }),
  );

  it('지수의 앞자리는 버림하고 자리가 어긋나지 않는다', () => {
    expect(formatExp(9.999e5)).toBe('9.99e5');
    expect(formatExp(1e100)).toBe('1.00e100');
    expect(formatExp(1000)).toBe('1.00e3');
  });
});
