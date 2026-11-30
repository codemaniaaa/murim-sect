import { describe, expect, it } from 'vitest';
import { formatSpeed } from './format';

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
