import { describe, expect, it } from 'vitest';
import { ladderProgress, stepProgress, tabStates, unlockProgress } from './tabs';

const ORDER = ['train', 'duel', 'sect', 'halls'] as const;

describe('책갈피의 상태', () => {
  it('처음 시작하면 주인공만 열리고, 바로 다음 하나만 드러나고 나머지는 가린다', () => {
    const states = tabStates(ORDER, (id) => id === 'train');
    expect([...states.values()]).toEqual(['open', 'next', 'sealed', 'sealed']);
  });

  it('다음 차례는 열린 것 바로 뒤의 하나다', () => {
    const states = tabStates(ORDER, (id) => id === 'train' || id === 'duel');
    expect(states.get('sect')).toBe('next');
    expect(states.get('halls')).toBe('sealed');
  });

  it('다 열렸으면 가린 것이 없다', () => {
    const states = tabStates(ORDER, () => true);
    expect([...states.values()].every((s) => s === 'open')).toBe(true);
  });

  it('미리 보이면 안 되는 책갈피는 다음 차례여도 가리고, 그 뒤의 것도 드러내지 않는다', () => {
    const states = tabStates(ORDER, (id) => id === 'train', (id) => id !== 'duel');
    expect(states.get('duel')).toBe('sealed');
    expect(states.get('sect')).toBe('sealed');
  });
});

describe('다음 목표의 진행 막대', () => {
  it('지금 값을 여는 값으로 나눈다', () => {
    expect(unlockProgress(5, 10)).toBe(0.5);
    expect(unlockProgress(10, 10)).toBe(1);
    expect(unlockProgress(15, 10)).toBe(1);
  });

  it('조금이라도 다가갔으면 아주 짧게라도 보이고, 아직 0이면 비어 있다', () => {
    expect(unlockProgress(1, 100)).toBe(0.04);
    expect(unlockProgress(0, 100)).toBe(0);
    expect(unlockProgress(-3, 100)).toBe(0);
  });

  it('여는 값이 0이면 다 찬 것으로 본다', () => {
    expect(unlockProgress(0, 0)).toBe(1);
  });
});

describe('경지 사다리 진행 막대(ladderProgress)', () => {
  it('지난 마디와 지금 마디의 영력·명성 몫 평균(선형)을 전체 마디로 나눈다', () => {
    // 연기 초입(0/3)에서 명성 1/4 달성(선방 1명 격파) → (0 + 0.125) / 3 = 1/24 ≈ 0.04167
    expect(ladderProgress(0, 3, 0, 30_000_000, 1, 4)).toBeCloseTo(1 / 24, 5);
    // 연기 숙련(1/3)에서 영력 50%, 명성 50% → (1 + 0.5) / 3 = 0.5
    expect(ladderProgress(1, 3, 50, 100, 50, 100)).toBeCloseTo(0.5, 5);
    // 연기 대성(2/3)에서 영력 100%, 명성 0% → (2 + 0.5) / 3 = 5/6
    expect(ladderProgress(2, 3, 100, 100, 0, 100)).toBeCloseTo(5 / 6, 5);
  });

  it('조금이라도 찼으면 최소 0.04로 보이고, 전혀 차지 않았으면 0이다', () => {
    expect(ladderProgress(0, 3, 0, 30_000_000, 0, 67)).toBe(0);
    expect(ladderProgress(0, 3, 41_200, 30_000_000, 0, 67)).toBe(0.04);
  });

  it('한쪽 요구량이 0이면 나머지 한쪽의 몫만으로 진척을 잰다', () => {
    expect(stepProgress(0, 100, 0, 0)).toBe(0);
    expect(stepProgress(50, 100, 0, 0)).toBe(0.5);
    expect(ladderProgress(0, 6, 0, 100, 0, 0)).toBe(0);
    expect(ladderProgress(0, 6, 60, 100, 0, 0)).toBeCloseTo(0.1, 5);
  });

  it('목표에 도달했거나 초과하면 1로 막는다', () => {
    expect(ladderProgress(3, 3, 0, 100, 0, 100)).toBe(1);
    expect(ladderProgress(5, 3, 0, 100, 0, 100)).toBe(1);
    expect(ladderProgress(2, 3, 999, 100, 999, 100)).toBe(1);
    expect(ladderProgress(0, 0, 0, 100, 0, 100)).toBe(1);
  });
});
