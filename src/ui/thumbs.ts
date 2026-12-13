/**
 * 줄인 그림. 강호 화첩의 칸과 연대기의 그림 띠는 그림을 손톱만 하게 쓰는데, 원본(배경 한 장이 190KB쯤)을 그대로 받으면
 * 그 갈래를 처음 열 때 그림이 한참 뒤에 떴다(사용자가 짚었다). 원본이 큰 것만 줄여 두고 작은 자리에는 그것을 쓴다.
 * 줄인 그림은 tools/art/thumbs.ts가 public/assets에 낸다. 이 파일은 화면과 그 스크립트가 함께 읽으므로 다른 것을 들이지 않는다
 */

/** 줄일 그림의 이름과 줄인 키(픽셀). 큰 순간의 그림은 연대기의 띠에서 넓게 놓여서 조금 더 크게 둔다 */
export const THUMB_RULES: readonly { match: RegExp; height: number }[] = [
  { match: /^scene-[a-z]+\.jpg$/, height: 256 },
  { match: /^bg-\d+(?:-dawn)?\.jpg$/, height: 192 },
  { match: /^portrait-\d+\.webp$/, height: 192 },
  { match: /^foe-final-\d+\.webp$/, height: 192 },
  { match: /^hall-[a-z]+\.webp$/, height: 192 },
];

/** 줄인 그림의 키. 줄이지 않는 그림이면 null이다 */
export function thumbHeight(file: string): number | null {
  return THUMB_RULES.find((rule) => rule.match.test(file))?.height ?? null;
}

/** 작은 자리에 쓸 그림의 이름. 병기나 법보처럼 원본이 이미 작은 것은 원본을 그대로 쓴다 */
export function thumbOf(file: string): string {
  return thumbHeight(file) === null ? file : `thumb-${file.replace(/\.[a-z]+$/, '')}.webp`;
}
