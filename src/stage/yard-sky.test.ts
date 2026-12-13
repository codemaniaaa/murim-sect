import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { skyWeights } from './yard-light';
import { createYardSky, yardFile, yardHourAt, yardHours, yardOriginals } from './yard-sky';

const [dawn, noon, rain, dusk, night] = yardHours;
const spring = 'yard-spring.webp';

function setup() {
  const requests: string[] = [];
  class Picture {
    complete = false;
    naturalWidth = 0;
    private path = '';
    set src(value: string) {
      requests.push(value);
      this.path = value;
      this.complete = false;
      this.naturalWidth = 0;
    }
    getAttribute(name: string) { return name === 'src' ? this.path : null; }
  }
  const images: Picture[] = [];
  vi.stubGlobal('Image', class extends Picture {
    constructor() { super(); images.push(this); }
  });
  function finish(index: number, ok = true) {
    images[index].complete = true;
    images[index].naturalWidth = ok ? 1530 : 0;
  }
  return { ...createYardSky(), requests, finish };
}

afterEach(() => { vi.unstubAllGlobals(); });

describe('산문의 낮과 밤', () => {
  it('누적 수련 시간 24초마다 풍경이 바뀌고 2분마다 처음으로 돌아온다', () => {
    expect([0, 23.99, 24, 48, 72, 96, 119.99, 120, 12048].map(yardHourAt))
      .toEqual([dawn, dawn, noon, rain, dusk, night, night, dawn, rain]);
  });

  it('계절별로 원화 한 장을 재사용하고, 스무 풍경과 다섯 환경음이 모두 있다', () => {
    const files = Object.keys(yardOriginals).flatMap(base => {
      const names = yardHours.map(hour => yardFile(base, hour.id));
      expect(names).toContain(base);
      return names;
    });
    expect(new Set(files).size).toBe(20);
    for (const file of files) expect(existsSync('public/assets/' + file), file).toBe(true);
    for (const hour of yardHours) expect(existsSync(`public/assets/afterword/amb-${hour.sound}.mp3`)).toBe(true);
  });

  it('다음 그림을 기다렸다가 3초 동안 그림과 빛을 함께 바꾼다', () => {
    const { view, requests, finish } = setup();
    expect(requests).toHaveLength(0);
    view(spring, dawn, 0, true, false);
    finish(0);
    expect(view(spring, noon, 50, true, false).current.hour).toBe(dawn);
    finish(1);
    expect(view(spring, noon, 100, true, false).mix).toBe(0);
    const half = view(spring, noon, 1600, true, false);
    expect(skyWeights(half)).toEqual({ dawn: .5, noon: .5, rain: 0, dusk: 0, night: 0 });
    expect(view(spring, noon, 3100, true, false).previous).toBeUndefined();
    expect(requests).toHaveLength(2);
  });

  it('연달아 선택하면 마지막 풍경만 0.95초에 걸쳐 표시하고 닫으면 선택을 비운다', () => {
    const { view, finish, clear } = setup();
    view(spring, dusk, 0, false, false);
    finish(0);
    view(spring, rain, 30, false, false);
    view(spring, night, 40, false, false);
    finish(1);
    expect(view(spring, night, 50, false, false).current.hour).toBe(dusk);
    finish(2);
    expect(view(spring, night, 60, false, false).previous?.hour).toBe(dusk);
    expect(view(spring, night, 1010, false, false).mix).toBe(1);
    clear();
    expect(view(spring, dawn, 1020, true, false).previous).toBeUndefined();
  });

  it('연출 줄이기를 켜면 진행 중인 전환도 끝낸다', () => {
    const { view, finish } = setup();
    view(spring, noon, 0, false, false);
    finish(0);
    view(spring, rain, 10, false, false);
    finish(1);
    view(spring, rain, 20, false, false);
    expect(view(spring, rain, 40, false, true).mix).toBe(1);
    expect(view(spring, rain, 50, false, false).previous).toBeUndefined();
  });

  it('새 그림을 받지 못하면 원래 계절 그림을 한 번만 요청하고 비는 유지한다', () => {
    const { view, requests, finish } = setup();
    view(spring, rain, 0, false, true);
    finish(0, false);
    view(spring, rain, 10, false, true);
    expect(requests[1]).toMatch(/\/assets\/yard-spring\.webp$/);
    finish(0);
    expect(skyWeights(view(spring, rain, 20, false, true)).rain).toBe(1);
    expect(requests).toHaveLength(2);
  });
});
