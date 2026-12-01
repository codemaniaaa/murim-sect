import { describe, expect, it } from 'vitest';
import sprites from './sprites.json';
import { crowdPose } from './stage';

describe('앞마당 제자의 자세', () => {
  it('앉은 줄은 내리칠 때가 와도 좌선한다', () => {
    expect(crowdPose(true, true, true)).toBe('disciple-sit');
  });

  it('선 줄은 치켜들었다가 내리친다', () => {
    expect(crowdPose(false, false, true)).toBe('disciple-raise');
    expect(crowdPose(false, true, true)).toBe('disciple-strike');
  });

  it('두 자세의 그림을 읽지 못했으면 전에 쓰던 그림 한 장으로 선다', () => {
    expect(crowdPose(false, true, false)).toBe('disciple-train');
  });

  it('두 자세는 같은 축척으로 잘려 있어 키를 견줄 수 있다', () => {
    // 무대는 받은 그림의 키 비로 내리친 자세를 줄인다. 같은 장에서 같은 배율로 잘라야 비가 맞다
    const raise = sprites.disciple['disciple-raise'];
    const strike = sprites.disciple['disciple-strike'];
    expect(raise.height / raise.sourceHeight).toBeCloseTo(strike.height / strike.sourceHeight, 2);
    expect(strike.height).toBeLessThan(raise.height);
  });
});
