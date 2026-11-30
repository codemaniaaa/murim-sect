/**
 * 책갈피의 상태. 책갈피는 처음부터 모두 보인다(A안). 열린 것은 그대로 쓰고,
 * 바로 다음에 열릴 하나는 이름과 여는 조건을 보이고(자물쇠), 그 뒤의 것은 '？？？'로 가린다(부적).
 * 무엇이 남았는지는 보이되, 무엇인지는 하나씩 드러난다
 */
export type TabState = 'open' | 'next' | 'sealed';

/**
 * 책갈피마다의 상태. order는 열리는 차례다.
 * canTease가 false인 책갈피는 다음 차례여도 가린다. 선부는 이름만으로 선계가 있다는 것이 드러나서,
 * 등선의 문이 열리기 전까지는 다음 차례여도 '？？？'로 둔다
 */
export function tabStates<T extends string>(order: readonly T[], open: (id: T) => boolean, canTease: (id: T) => boolean = () => true): Map<T, TabState> {
  const states = new Map<T, TabState>();
  let teased = false;
  for (const id of order) {
    if (open(id)) {
      states.set(id, 'open');
    } else if (!teased) {
      teased = true;
      states.set(id, canTease(id) ? 'next' : 'sealed');
    } else {
      states.set(id, 'sealed');
    }
  }
  return states;
}
