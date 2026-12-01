import { describe, expect, it } from 'vitest';
import { escapeHtml } from './escape';

describe('HTML에 넣을 글 거르기', () => {
  it('태그와 따옴표가 글자로 남는다', () => {
    expect(escapeHtml('<img src=x onerror="a()">.txt')).toBe('&lt;img src=x onerror=&quot;a()&quot;&gt;.txt');
    expect(escapeHtml("a&b'c")).toBe('a&amp;b&#39;c');
  });

  it('보통 글은 그대로다', () => {
    expect(escapeHtml('무림문파-20261201-1130.txt을 불러왔다')).toBe('무림문파-20261201-1130.txt을 불러왔다');
  });
});
