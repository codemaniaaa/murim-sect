/** 큰 수를 만, 억, 조 같은 한국어 단위로 적는다. 도움말의 단위표도 이것으로 만든다 */
export const UNITS: [number, string][] = [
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

/**
 * 큰 수를 적는 방식. 해(10²⁰) 위의 단위는 거의 아무도 모르므로 고를 수 있게 한다.
 * - units: 만, 억, 조 같은 단위로 적는다. 처음부터 쓰던 방식이다
 * - mixed: 조까지는 단위로 적고, 경(10¹⁶)부터는 지수로 적는다. 만·억·조는 누구나 안다
 * - exp: 백만부터 모두 지수로 적는다
 * 고른 것은 화면이 정하고 여기에 알려 준다. 게임의 규칙과는 상관이 없고 적는 모양만 바뀐다
 */
export type Notation = 'units' | 'mixed' | 'exp';

/** short는 설정의 단추에 적는 짧은 이름이다. 단추 셋이 한 줄에 들어가야 한다 */
export const NOTATIONS: { id: Notation; label: string; short: string }[] = [
  { id: 'units', label: '만·억·조 단위', short: '만·억·조' },
  { id: 'mixed', label: '조까지 한글 단위, 경부터 지수', short: '조까지만' },
  { id: 'exp', label: '지수 (1.23e24)', short: '지수' },
];

let notation: Notation = 'units';

/** 큰 수를 적는 방식을 바꾼다 */
export function setNotation(next: Notation): void {
  notation = next;
}

/** 지금 큰 수를 적는 방식 */
export function getNotation(): Notation {
  return notation;
}

/** 지수로 적는다. 1.96e24처럼 앞의 수는 소수 둘째 자리까지 버림한다. 단위로 적을 때와 같이 올려 적지 않는다 */
export function formatExp(value: number): string {
  let e = Math.floor(Math.log10(value));
  let m = value / 10 ** e;
  // 로그의 오차로 자리가 하나 어긋나는 것을 바로잡는다
  if (m >= 10) {
    m /= 10;
    e += 1;
  } else if (m < 1) {
    m *= 10;
    e -= 1;
  }
  const w = m * (1 + 1e-12);
  return `${(Math.floor(w * 100) / 100).toFixed(2)}e${e}`;
}

function withCommas(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '∞';
  const n = Math.max(0, value);
  if (notation === 'exp' && n >= 1e6) return formatExp(n);
  if (notation === 'mixed' && n >= 1e16) return formatExp(n);
  // 무량대수의 다음 단위부터는 큰 글자에서도 재화와 강화 비용을 한 줄에 담는다.
  if (n >= 1e72) return formatExp(n);
  // 지수로 적기로 했으면 백만 아래는 단위 없이 쉼표만 찍는다
  const units = notation === 'exp' ? [] : UNITS;
  for (const [size, unit] of units) {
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

/** 초당 향화와 배수의 작은 차이를 보존하고, 큰 값은 선택한 숫자 표기를 따른다. */
export function formatRate(value: number): string {
  return value >= 0 && value < 100 ? String(Number(value.toFixed(3))) : formatNumber(value);
}

export function formatMultiplier(value: number): string {
  return `×${formatRate(value)}`;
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
