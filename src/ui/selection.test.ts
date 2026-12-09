import { describe, expect, it } from 'vitest';
import { guardSelection, isEditableTarget, isSelectAllKey, shouldBlockSelectAll } from './selection';

const key = (
  extra: Partial<{ key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }> = {},
) => ({
  key: 'a',
  code: 'KeyA',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...extra,
});

describe('글자 선택·전체 선택 차단', () => {
  it('글자를 입력하는 칸과 일반 요소를 가려낸다', () => {
    expect(isEditableTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'text' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(
      isEditableTarget({ nodeType: 3, parentElement: { tagName: 'DIV', isContentEditable: true } } as unknown as EventTarget),
    ).toBe(true);

    expect(isEditableTarget({ tagName: 'INPUT', type: 'checkbox' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'range' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'INPUT', type: 'file' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ tagName: 'P' } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget({ nodeType: 3, parentElement: { tagName: 'SPAN' } } as unknown as EventTarget)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });

  it('Ctrl+A·Cmd+A와 한글 입력 상태의 Ctrl+ㅁ만 전체 선택으로 본다', () => {
    expect(isSelectAllKey(key({ ctrlKey: true }))).toBe(true);
    expect(isSelectAllKey(key({ metaKey: true }))).toBe(true);
    expect(isSelectAllKey(key({ ctrlKey: true, key: 'A' }))).toBe(true);
    expect(isSelectAllKey(key({ ctrlKey: true, key: 'ㅁ', code: 'KeyA' }))).toBe(true);

    expect(isSelectAllKey(key())).toBe(false);
    expect(isSelectAllKey(key({ ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isSelectAllKey(key({ ctrlKey: true, altKey: true }))).toBe(false);
    expect(isSelectAllKey(key({ altKey: true }))).toBe(false);
    expect(isSelectAllKey(key({ ctrlKey: true, key: 'c', code: 'KeyC' }))).toBe(false);
  });

  it('입력 칸 바깥의 Ctrl+A만 막고, 저장 내용 칸에서는 그대로 둔다', () => {
    const body = { tagName: 'BODY' } as unknown as EventTarget;
    const textarea = { tagName: 'TEXTAREA' } as unknown as EventTarget;
    const checkbox = { tagName: 'INPUT', type: 'checkbox' } as unknown as EventTarget;

    expect(shouldBlockSelectAll(key({ ctrlKey: true }), body, body)).toBe(true);
    expect(shouldBlockSelectAll(key({ ctrlKey: true }), checkbox, checkbox)).toBe(true);
    expect(shouldBlockSelectAll(key({ ctrlKey: true }), textarea, textarea)).toBe(false);
    expect(shouldBlockSelectAll(key({ ctrlKey: true }), body, textarea)).toBe(false);
  });

  it('문서에 건 차단이 selectstart·dragstart·Ctrl+A를 막고 해제 시 모두 내려간다', () => {
    const listeners = new Map<string, Set<(e: Event) => void>>();
    const body = { tagName: 'BODY' } as unknown as Element;
    const textarea = { tagName: 'TEXTAREA' } as unknown as Element;
    const doc = {
      activeElement: body,
      addEventListener(type: string, fn: (e: Event) => void) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(type: string, fn: (e: Event) => void) {
        listeners.get(type)?.delete(fn);
      },
    } as unknown as Document;

    const fire = (type: string, extra: Record<string, unknown>) => {
      let prevented = false;
      const event = { ...extra, preventDefault: () => { prevented = true; } } as unknown as Event;
      for (const fn of listeners.get(type) ?? []) fn(event);
      return prevented;
    };

    const unguard = guardSelection(doc);
    expect(fire('keydown', { ...key({ ctrlKey: true }), target: body })).toBe(true);
    expect(fire('selectstart', { target: body })).toBe(true);
    expect(fire('dragstart', { target: { tagName: 'IMG' } })).toBe(true);

    // 저장 입력 칸에서는 모두 허용한다
    (doc as { activeElement: Element }).activeElement = textarea;
    expect(fire('keydown', { ...key({ ctrlKey: true }), target: textarea })).toBe(false);
    expect(fire('selectstart', { target: textarea })).toBe(false);
    expect(fire('dragstart', { target: textarea })).toBe(false);

    unguard();
    (doc as { activeElement: Element }).activeElement = body;
    expect(fire('keydown', { ...key({ ctrlKey: true }), target: body })).toBe(false);
    expect(fire('selectstart', { target: body })).toBe(false);
    expect(fire('dragstart', { target: body })).toBe(false);
  });
});
