/**
 * 환경음의 이름. 무대의 배경을 따라 하나가 계속 깔린다.
 * 게임과 가공 스크립트(tools/sfx/ambience.ts)가 함께 쓴다.
 */
export const AMBIENCES = ['hill', 'cloud', 'night', 'storm'] as const;
export type AmbienceName = (typeof AMBIENCES)[number];
