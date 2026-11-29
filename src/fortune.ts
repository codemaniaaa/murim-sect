/**
 * 기연이 무대의 어디에 나타나는가. 코어가 정한 값 하나(0과 1 사이)에서 가로와 세로를 뽑는다.
 * 화면의 버튼과 무대의 연출이 같은 자리를 쓰도록 한곳에 둔다. 돌려주는 값은 무대의 너비와 높이에 대한 비율이다.
 */
export function fortuneLeft(spot: number): number {
  return 0.1 + spot * 0.72;
}

export function fortuneTop(spot: number): number {
  return 0.12 + ((spot * 7) % 1) * 0.38;
}
