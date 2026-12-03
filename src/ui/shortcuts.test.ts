import { describe, expect, it } from 'vitest';
import { resolveShortcut, stepTab } from './shortcuts';

const OPEN = { blocked: false, annalsOpen: false, inputFocused: false, controlFocused: false };
const key = (code: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat: boolean }> = {}) => ({
  code,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...extra,
});

describe('키보드 단축키 해석', () => {
  it('물리 키 코드에 맞는 행동을 돌려준다', () => {
    expect(resolveShortcut(key('Digit1'), OPEN)).toEqual({ type: 'skill', id: 'mentalArt' });
    expect(resolveShortcut(key('Digit4'), OPEN)).toEqual({ type: 'skill', id: 'bodyGuard' });
    expect(resolveShortcut(key('Space'), OPEN)).toEqual({ type: 'breath' });
    expect(resolveShortcut(key('KeyD'), OPEN)).toEqual({ type: 'challenge' });
    expect(resolveShortcut(key('KeyF'), OPEN)).toEqual({ type: 'ult' });
    expect(resolveShortcut(key('KeyB'), OPEN)).toEqual({ type: 'break' });
    expect(resolveShortcut(key('KeyQ'), OPEN)).toEqual({ type: 'tab', dir: -1 });
    expect(resolveShortcut(key('KeyE'), OPEN)).toEqual({ type: 'tab', dir: 1 });
    expect(resolveShortcut(key('KeyR'), OPEN)).toEqual({ type: 'annals' });
  });

  it('조합키·입력창 포커스·차단 상태에서는 무시하고, 강호 기록이 열렸을 때는 R만 닫기로 받는다', () => {
    expect(resolveShortcut(key('KeyR', { ctrlKey: true }), OPEN)).toBeNull();
    expect(resolveShortcut(key('Digit1'), { ...OPEN, inputFocused: true })).toBeNull();
    expect(resolveShortcut(key('KeyB'), { ...OPEN, blocked: true })).toBeNull();
    expect(resolveShortcut(key('Space'), { ...OPEN, controlFocused: true })).toBeNull();
    expect(resolveShortcut(key('KeyR'), { ...OPEN, annalsOpen: true })).toEqual({ type: 'annals' });
    expect(resolveShortcut(key('KeyB'), { ...OPEN, annalsOpen: true })).toBeNull();
  });

  it('책갈피 이동은 끝에서 반대쪽으로 순환한다', () => {
    const tabs = ['train', 'duel', 'sect'] as const;
    expect(stepTab(tabs, 'train', -1)).toBe('sect');
    expect(stepTab(tabs, 'sect', 1)).toBe('train');
    expect(stepTab(tabs, 'train', 1)).toBe('duel');
  });
});
