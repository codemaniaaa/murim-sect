import { describe, expect, it } from 'vitest';
import { dismissToast, pruneToasts, pushToast, TOAST_MAX, TOAST_MS, type ToastEntry } from './toast';

describe('미니 두루마리 알림 줄', () => {
  it('알림을 순서대로 쌓고 최대 개수를 넘으면 가장 오래된 것부터 비운다', () => {
    let list: ToastEntry[] = [];
    for (let i = 1; i <= TOAST_MAX + 2; i++) {
      list = pushToast(list, { badge: '式', title: `초식 ${i}` }, i * 100, i);
    }
    expect(list).toHaveLength(TOAST_MAX);
    expect(list.map((t) => t.title)).toEqual(['초식 3', '초식 4', '초식 5']);
  });

  it('같은 열쇠를 가진 알림은 중복 쌓기 대신 새 내용으로 갈아 끼운다', () => {
    let list: ToastEntry[] = [];
    list = pushToast(list, { badge: '緣', title: '기연 출현', key: 'fortune' }, 1000, 1);
    list = pushToast(list, { badge: '脈', title: '임맥 타통', key: 'meridian' }, 1200, 2);
    list = pushToast(list, { badge: '緣', title: '기연 다시 출현', key: 'fortune' }, 1500, 3);
    expect(list).toHaveLength(2);
    expect(list[1].title).toBe('기연 다시 출현');
    expect(list[1].until).toBe(1500 + TOAST_MS);
  });

  it('시간이 지난 알림은 거르고, 열쇠로 특정 알림만 즉시 닫는다', () => {
    let list: ToastEntry[] = [];
    list = pushToast(list, { badge: '緣', title: '기연', key: 'fortune', durationMs: 2000 }, 1000, 1);
    list = pushToast(list, { badge: '丹', title: '단약', key: 'pill', durationMs: 4000 }, 1000, 2);
    expect(pruneToasts(list, 3500).map((t) => t.key)).toEqual(['pill']);
    expect(dismissToast(list, 'fortune').map((t) => t.key)).toEqual(['pill']);
  });
});
