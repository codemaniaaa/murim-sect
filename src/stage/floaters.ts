/**
 * 무대 위에 떠올랐다 사라지는 글. 비무의 결과(승, 패), 검이 닿을 때의 피해, 절초와 초식의 이름이다.
 * 무엇을 새로 띄우면 앞의 것을 어떻게 할지만 여기서 정한다. 그리는 것은 무대(stage.ts)가 한다.
 */
export interface Floater {
  text: string;
  x: number;
  y: number;
  born: number;
  color: string;
  size: number;
  /** result는 비무의 결과, hit는 검이 닿을 때의 피해다. 둘은 겹치지 않게 다룬다 */
  kind?: 'result' | 'hit';
}

/** 피해 숫자가 이보다 짧은 틈(밀리초)으로 잇따라 뜨면 앞의 것을 걷는다. 한 번 때릴 때 0.5초쯤 걸린다 */
export const HIT_GAP_MS = 250;
/** 한 번에 떠 있을 수 있는 글의 수 */
export const FLOATER_MAX = 24;

/**
 * 글을 하나 더 띄운다.
 * 결과(승, 패)는 하나만 남긴다. 비무가 1초 안에 잇따라 끝나면 '승'과 '패'가 같은 자리에 포개져 읽히지 않았다.
 * 피해 숫자는 앞의 숫자가 막 떴을 때(HIT_GAP_MS 안) 걷는다. 새 비무가 시작되는 틈에 두 숫자가 같은 높이에 포개졌다
 */
export function addFloater(list: Floater[], next: Floater): Floater[] {
  const kept = list.filter((f) => {
    if (next.kind === 'result' && f.kind === 'result') return false;
    if (next.kind === 'hit' && f.kind === 'hit' && next.born - f.born < HIT_GAP_MS) return false;
    return true;
  });
  kept.push(next);
  return kept.length > FLOATER_MAX ? kept.slice(kept.length - FLOATER_MAX) : kept;
}
