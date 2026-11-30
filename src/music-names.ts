/**
 * 음악이 따르는 세계. 강호와 선계에 곡이 따로 있다.
 * 게임과 가공 스크립트(tools/sfx/music.ts)가 함께 쓴다.
 */
export const WORLDS = ['mortal', 'immortal'] as const;
export type World = (typeof WORLDS)[number];
