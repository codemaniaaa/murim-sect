/**
 * 수치의 글자 위계: 협주(4-6).
 * formatNumber가 만든 문자열에서 숫자와 한글 단위(만, 억, 조 등)를 가른다.
 */

export interface SplitNumber {
  /** 숫자 부분(예: '4.12', '1,234', '1.23e24', '∞') */
  num: string;
  /** 한글 단위 부분(예: '만', '억', '무량대수'). 단위가 없으면 빈 문자열 */
  unit: string;
}

/** 숫자와 뒤따르는 한글 단위를 나눈다. 지수 표기('1.23e24')나 단위 없는 수는 그대로 num에 둔다 */
export function splitNumberUnit(formatted: string): SplitNumber {
  const match = /^([0-9,.\-+∞]+)([가-힣]+)$/.exec(formatted);
  if (!match) return { num: formatted, unit: '' };
  return { num: match[1], unit: match[2] };
}
