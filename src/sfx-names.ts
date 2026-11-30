/**
 * 소리의 이름. 게임과 효과음 가공 스크립트가 함께 쓴다.
 * 받은 효과음 파일의 이름이기도 하다(gong.wav, hit-1.wav).
 */
export type Patch = 'tap' | 'hit' | 'ult' | 'gong' | 'bigGong' | 'bell' | 'chime' | 'drum' | 'pluck' | 'note' | 'thud' | 'thunder' | 'ascend' | 'forge' | 'page';
export const PATCHES: Patch[] = ['tap', 'hit', 'ult', 'gong', 'bigGong', 'bell', 'chime', 'drum', 'pluck', 'note', 'thud', 'thunder', 'ascend', 'forge', 'page'];
