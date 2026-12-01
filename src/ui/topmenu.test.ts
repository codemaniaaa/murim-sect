import { describe, expect, it } from 'vitest';
import { foldMenu } from './topmenu';

describe('머리 줄의 메뉴를 접는다', () => {
  it('메뉴가 마지막 재화와 같은 줄에 있으면 이름을 단 채로 둔다', () => {
    // 사용자의 창(2048×983)에서 같은 줄일 때 메뉴의 위쪽이 재화의 위쪽보다 6픽셀 낮았다. 그래도 재화의 아래쪽보다는 위다
    expect(foldMenu(19, 45)).toBe(false);
  });

  it('메뉴만 다음 줄로 밀렸으면 이름을 숨긴다', () => {
    expect(foldMenu(52, 45)).toBe(true);
  });
});
