/** 큰 수를 만, 억, 조 같은 한국어 단위로 적는다 */
const UNITS: [number, string][] = [
  [1e68, '무량대수'],
  [1e64, '불가사의'],
  [1e60, '나유타'],
  [1e56, '아승기'],
  [1e52, '항하사'],
  [1e48, '극'],
  [1e44, '재'],
  [1e40, '정'],
  [1e36, '간'],
  [1e32, '구'],
  [1e28, '양'],
  [1e24, '자'],
  [1e20, '해'],
  [1e16, '경'],
  [1e12, '조'],
  [1e8, '억'],
  [1e4, '만'],
];

function withCommas(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  const n = Math.max(0, value);
  for (const [size, unit] of UNITS) {
    if (n >= size) {
      const v = n / size;
      // 나눗셈의 오차로 7.00이 6.99로 내려가지 않게 아주 작은 값을 더한다
      const w = v * (1 + 1e-12);
      if (w < 10) return `${(Math.floor(w * 100) / 100).toFixed(2)}${unit}`;
      if (w < 100) return `${(Math.floor(w * 10) / 10).toFixed(1)}${unit}`;
      return `${withCommas(Math.floor(w))}${unit}`;
    }
  }
  if (n < 100 && !Number.isInteger(n)) return (Math.floor(n * 10) / 10).toFixed(1);
  return withCommas(Math.floor(n));
}

/**
 * 속도를 적는다. 1.00과 1.80처럼 작을 때는 소수 둘째 자리가 차이를 보여 준다.
 * 커지면 소수가 뜻이 없고 자리만 늘어서 다른 수처럼 쉼표를 찍고 줄인다(4321.00 → 4,321).
 */
export function formatSpeed(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  const n = Math.max(0, value);
  if (n < 100) return n.toFixed(2);
  if (n < 1000) return n.toFixed(1);
  return withCommas(Math.floor(n));
}

/** 초를 '12분 30초'처럼 적는다 */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  // 딱 떨어지는 시간은 뒤의 0을 적지 않는다
  if (m < 60) return s % 60 === 0 ? `${m}분` : `${m}분 ${s % 60}초`;
  const h = Math.floor(m / 60);
  return m % 60 === 0 ? `${h}시간` : `${h}시간 ${m % 60}분`;
}
