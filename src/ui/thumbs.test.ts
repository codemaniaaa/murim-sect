import { describe, expect, it } from 'vitest';
import { thumbHeight, thumbOf } from './thumbs';

describe('줄인 그림', () => {
  it('원본이 큰 그림은 줄인 것의 이름으로 바꾼다', () => {
    expect(thumbOf('bg-3.jpg')).toBe('thumb-bg-3.webp');
    expect(thumbOf('portrait-7.webp')).toBe('thumb-portrait-7.webp');
    expect(thumbOf('foe-final-0.webp')).toBe('thumb-foe-final-0.webp');
    expect(thumbOf('hall-forge.webp')).toBe('thumb-hall-forge.webp');
    expect(thumbOf('scene-tribulation.jpg')).toBe('thumb-scene-tribulation.webp');
  });

  it('원본이 이미 작은 그림은 그대로 쓴다', () => {
    for (const file of ['item-weapon-0.webp', 'item-relic-3.webp', 'item-artifact-5.webp', 'beast-sit.webp', 'nascent.webp']) expect(thumbOf(file)).toBe(file);
  });

  it('줄인 그림을 다시 줄이지 않는다(스크립트를 두 번 돌려도 thumb-thumb-가 생기지 않는다)', () => {
    expect(thumbHeight('thumb-bg-3.webp')).toBeNull();
    expect(thumbHeight('thumb-scene-ascend.webp')).toBeNull();
  });

  it('큰 순간의 그림은 띠에서 넓게 놓여서 더 크게 둔다', () => {
    expect(thumbHeight('scene-ascend.jpg')).toBeGreaterThan(thumbHeight('bg-1.jpg') ?? 0);
  });
});
