import { describe, expect, it } from 'vitest';
import { agoText, loadLog, LOG_LIMIT, pushLine, saveLog, tabColumns } from './logbook';

describe('기록에 한 줄 더하기', () => {
  it('새 줄은 맨 앞에 온다', () => {
    const lines = pushLine([{ text: '앞', at: 1 }], '새', 2);
    expect(lines.map((l) => l.text)).toEqual(['새', '앞']);
  });

  it('바로 앞의 줄과 같으면 거듭 적지 않는다', () => {
    const lines = pushLine([{ text: '기연이 사라졌다', at: 1 }], '기연이 사라졌다', 2);
    expect(lines).toEqual([{ text: '기연이 사라졌다', at: 1 }]);
  });

  it('남겨 두는 줄 수를 넘으면 오래된 것부터 버린다', () => {
    let lines = pushLine([], '0', 0);
    for (let i = 1; i <= LOG_LIMIT + 5; i++) lines = pushLine(lines, String(i), i);
    expect(lines).toHaveLength(LOG_LIMIT);
    expect(lines[0].text).toBe(String(LOG_LIMIT + 5));
  });
});

describe('얼마 전인지', () => {
  it('1분이 안 되면 방금이다', () => {
    expect(agoText(0)).toBe('방금');
    expect(agoText(59.9)).toBe('방금');
    expect(agoText(-3)).toBe('방금');
  });

  it('분, 시간, 날로 올라간다', () => {
    expect(agoText(60)).toBe('1분 전');
    expect(agoText(59 * 60 + 59)).toBe('59분 전');
    expect(agoText(3600)).toBe('1시간 전');
    expect(agoText(23 * 3600 + 3599)).toBe('23시간 전');
    expect(agoText(86400 * 3)).toBe('3일 전');
  });
});

describe('책갈피 한 줄의 수', () => {
  it('넷까지는 한 줄에 다 놓는다. 처음 시작할 때(하나)도 빈 줄이 없다', () => {
    expect([1, 2, 3, 4].map(tabColumns)).toEqual([1, 2, 3, 4]);
  });

  it('다섯부터는 두 줄로 나누고 위아래가 하나 넘게 다르지 않다', () => {
    for (let n = 5; n <= 8; n++) {
      const cols = tabColumns(n);
      expect(n - cols, `책갈피 ${n}`).toBeLessThanOrEqual(cols);
      expect(cols - (n - cols), `책갈피 ${n}`).toBeLessThanOrEqual(1);
    }
    expect(tabColumns(8)).toBe(4);
  });
});

describe('기록을 남기고 읽기', () => {
  const memory = () => {
    const store = new Map<string, string>();
    return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  };

  it('남긴 대로 읽힌다', () => {
    const storage = memory();
    const lines = [{ text: '하나', at: 5 }];
    saveLog(storage, lines);
    expect(loadLog(storage)).toEqual(lines);
  });

  it('없거나 망가졌으면 빈 기록이다', () => {
    expect(loadLog(memory())).toEqual([]);
    expect(loadLog(null)).toEqual([]);
    const broken = memory();
    broken.setItem('murim-sect-log', '{망가짐');
    expect(loadLog(broken)).toEqual([]);
    broken.setItem('murim-sect-log', JSON.stringify([{ text: 1 }, { text: '좋다', at: 2 }]));
    expect(loadLog(broken)).toEqual([{ text: '좋다', at: 2 }]);
  });
});
