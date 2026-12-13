/**
 * 무대 위에 떠올랐다 사라지는 글. 검이 닿을 때의 피해, 절초와 초식의 이름이다. 승패는 비무첩이 따로 찍는다.
 * 무엇을 새로 띄우면 앞의 것을 어떻게 할지만 여기서 정한다. 그리는 것은 무대(stage.ts)가 한다.
 */
export interface Floater {
  text: string;
  x: number;
  y: number;
  born: number;
  color: string;
  size: number;
  /** 타격 박자마다 뜨는 피해 숫자만 따로 걷는다. */
  kind?: 'hit';
  heavy?: boolean;
}

/** 좁은 화면에서는 키가 큰 상대의 얼굴과 뿔을 피해 대결 띠 아래로 올린다. */
export function hitPosition(width: number, foeX: number, ground: number, fit: number, heavy: boolean) {
  if (fit < 1) return { x: width * (fit < 0.73 ? 0.67 : 0.55), y: 126 };
  return {
    x: Math.min(width - (heavy ? 68 : 42), foeX + (heavy ? 123 : 103) * fit),
    y: ground - 150 * fit,
  };
}

/** 피해 숫자가 이보다 짧은 틈(밀리초)으로 잇따라 뜨면 앞의 것을 걷는다. 한 번 때릴 때 0.5초쯤 걸린다 */
export const HIT_GAP_MS = 250;
/** 한 번에 떠 있을 수 있는 글의 수 */
export const FLOATER_MAX = 24;

/**
 * 글을 하나 더 띄운다.
 * 피해 숫자는 앞의 숫자가 막 떴을 때(HIT_GAP_MS 안) 걷는다. 새 비무가 시작되는 틈에 두 숫자가 같은 높이에 포개졌다
 */
export function addFloater(list: Floater[], next: Floater): Floater[] {
  const kept = list.filter(f => next.kind !== 'hit' || f.kind !== 'hit' || next.born - f.born >= HIT_GAP_MS);
  kept.push(next);
  return kept.length > FLOATER_MAX ? kept.slice(kept.length - FLOATER_MAX) : kept;
}
