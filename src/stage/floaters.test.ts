import { describe, expect, it } from 'vitest';
import { addFloater, FLOATER_MAX, HIT_GAP_MS, type Floater } from './floaters';

const result = (text: string, born: number): Floater => ({ text, x: 100, y: 130, born, color: '#000', size: 72, kind: 'result' });
const hit = (text: string, born: number): Floater => ({ text, x: 300, y: 200, born, color: '#000', size: 15, kind: 'hit' });

describe('무대에 뜨는 글', () => {
  it('비무의 결과는 하나만 남는다', () => {
    // 비무가 1초 안에 잇따라 끝나면 '승'과 '패'가 같은 자리에 포개져 읽히지 않았다
    let list = addFloater([], result('패', 0));
    list = addFloater(list, result('승', 400));
    expect(list.map((f) => f.text)).toEqual(['승']);
  });

  it('피해 숫자가 막 뜬 숫자에 바짝 붙어 뜨면 앞의 것을 걷는다', () => {
    let list = addFloater([], hit('10.2만', 0));
    list = addFloater(list, hit('10.2만', HIT_GAP_MS - 50));
    expect(list).toHaveLength(1);
  });

  it('보통의 박자로 때리면 피해 숫자가 차례로 쌓인다', () => {
    let list = addFloater([], hit('1', 0));
    list = addFloater(list, hit('2', 500));
    expect(list.map((f) => f.text)).toEqual(['1', '2']);
  });

  it('결과와 피해 숫자는 서로 걷지 않는다', () => {
    let list = addFloater([], hit('1', 0));
    list = addFloater(list, result('승', 10));
    expect(list).toHaveLength(2);
  });

  it('너무 많으면 오래된 것부터 버린다', () => {
    let list: Floater[] = [];
    for (let i = 0; i < FLOATER_MAX + 5; i++) list = addFloater(list, { ...hit(String(i), i * 1000), kind: undefined });
    expect(list).toHaveLength(FLOATER_MAX);
    expect(list[0].text).toBe('5');
  });
});
