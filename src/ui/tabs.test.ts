import { describe, expect, it } from 'vitest';
import { tabStates } from './tabs';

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
