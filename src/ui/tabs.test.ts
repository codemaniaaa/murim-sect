import { describe, expect, it } from 'vitest';
import { tabStates, unlockProgress } from './tabs';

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
