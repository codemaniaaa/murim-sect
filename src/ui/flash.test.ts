import { describe, expect, it } from 'vitest';
import { createFlash, type FlashClock, type FlashNode } from './flash';

/** 알림의 대역. 붙은 이름과 숨김만 안다 */
function fakeNode(): FlashNode & { names: Set<string>; reflows: number } {
  const names = new Set<string>();
  const node = {
    hidden: true,
    names,
    reflows: 0,
    classList: {
      add: (name: string) => void names.add(name),
      remove: (name: string) => void names.delete(name),
    },
    get offsetWidth(): number {
      node.reflows++;
      return 0;
    },
  };
  return node;
}

/** 손으로 돌리는 시계. 타이머 하나가 돌 때마다 화면이 한 번 그려진다고 보고 그때의 모습을 살핀다 */
function fakeClock(seen: () => void): FlashClock & { advance(ms: number): void; pending(): number } {
  let now = 0;
  let serial = 0;
  const timers = new Map<number, { due: number; run: () => void }>();
  return {
    setTimeout(run, ms) {
      timers.set(++serial, { due: now + ms, run });
      return serial;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    advance(ms) {
      now += ms;
      for (const [id, timer] of [...timers].sort((a, b) => a[1].due - b[1].due)) {
        if (timer.due > now || !timers.has(id)) continue;
        timers.delete(id);
        timer.run();
        seen();
      }
    },
    pending: () => timers.size,
  };
}

describe('잠깐 떴다가 걷히는 알림(createFlash)', () => {
  it('걷힐 때 연출의 이름을 떼는 것과 숨기는 것이 한 타이머에서 함께 일어난다', () => {
    const node = fakeNode();
    // 연출의 이름이 떨어졌는데 숨지 않은 모습이 한 번이라도 그려지면 그것이 번쩍임이다
    let flashed = false;
    const clock = fakeClock(() => {
      if (!node.hidden && !node.names.has('show')) flashed = true;
    });
    const flash = createFlash(node, 'show', clock);

    flash.show(2600);
    expect(node.hidden).toBe(false);
    expect(node.names.has('show')).toBe(true);

    clock.advance(2599);
    expect(node.hidden).toBe(false);
    expect(node.names.has('show')).toBe(true);

    clock.advance(1);
    expect(node.hidden).toBe(true);
    expect(node.names.has('show')).toBe(false);
    expect(flashed).toBe(false);
    expect(clock.pending()).toBe(0);
  });

  it('떠 있는 중에 다시 띄우면 연출이 처음부터 돌고, 앞의 타이머가 새 알림을 중간에 걷지 않는다', () => {
    const node = fakeNode();
    const clock = fakeClock(() => {});
    const flash = createFlash(node, 'show', clock);

    flash.show(1600);
    clock.advance(1000);
    flash.show(2600);
    // 이름을 뗐다 붙이는 사이에 배치를 다시 셈해야 연출이 처음부터 돈다
    expect(node.reflows).toBe(2);
    expect(clock.pending()).toBe(1);

    clock.advance(600);
    expect(node.hidden).toBe(false);
    expect(node.names.has('show')).toBe(true);

    clock.advance(2000);
    expect(node.hidden).toBe(true);
    expect(node.names.has('show')).toBe(false);
  });

  it('바로 걷으면 숨고 이름이 떨어지며 남은 타이머가 없다', () => {
    const node = fakeNode();
    const clock = fakeClock(() => {});
    const flash = createFlash(node, 'show', clock);

    flash.show(2600);
    flash.hide();
    expect(node.hidden).toBe(true);
    expect(node.names.has('show')).toBe(false);
    expect(clock.pending()).toBe(0);
  });
});
