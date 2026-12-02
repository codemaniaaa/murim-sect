import { describe, expect, it } from 'vitest';
import { dots, tidy } from './wrap';

const NBSP = ' ';

describe('줄이 넘어갈 때 떨어지면 안 되는 자리', () => {
  it('가운뎃점은 앞말에 붙어서 다음 줄 머리에 오지 않는다', () => {
    expect(tidy('병력 6.29억 · 복속시키면 은자 수입 ×2 · 내공 생산 ×1.5')).toBe(
      `병력 6.29억${NBSP}· 복속시키면 은자 수입${NBSP}×2${NBSP}· 내공 생산${NBSP}×1.5`,
    );
  });

  it('배수와 더한 값은 앞말과 함께 넘어간다', () => {
    expect(tidy('무림대회를 81연승으로 마쳤다. 최고 기록이다. 은자 +24.7억')).toBe(`무림대회를 81연승으로 마쳤다. 최고 기록이다. 은자${NBSP}+24.7억`);
    expect(tidy('향화 생산 ×1.5 → ×2')).toBe(`향화 생산${NBSP}×1.5${NBSP}→${NBSP}×2`);
    expect(tidy('영입 +10 · 은자 5.76억')).toBe(`영입${NBSP}+10${NBSP}· 은자 5.76억`);
  });

  it('붙일 자리가 없는 글은 그대로다', () => {
    expect(tidy('지금 겨루면 이긴다')).toBe('지금 겨루면 이긴다');
    expect(tidy('3.79자 / 81.1양')).toBe('3.79자 / 81.1양');
    // 덧셈표 뒤에 수가 오지 않으면 값이 아니다
    expect(tidy('A + B')).toBe('A + B');
  });
});

describe('가운뎃점으로 이은 덧말', () => {
  it('가운뎃점 뒤에서만 줄이 넘어간다', () => {
    expect(dots('남은 병력 5,963만 · 지금 전력으로 20분 26초')).toBe(`남은${NBSP}병력${NBSP}5,963만${NBSP}· 지금${NBSP}전력으로${NBSP}20분${NBSP}26초`);
  });

  it('한 번 더 다듬어도 달라지지 않는다', () => {
    const once = dots('병력 6.29억 · 복속시키면 은자 수입 ×2 · 내공 생산 ×1.5');
    expect(tidy(once)).toBe(once);
  });

  it('가운뎃점이 없으면 한 토막으로 붙는다', () => {
    expect(dots('지금 전력으로 3분')).toBe(`지금${NBSP}전력으로${NBSP}3분`);
  });
});
