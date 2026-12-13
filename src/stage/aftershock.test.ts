import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { aftershockFrame, chipAt, drawAftershock, type Strike } from './aftershock';

describe('무공의 잔상과 발밑 충격파', () => {
  it('평타는 잔상과 옅은 먼지만 남기고 결정타에는 앞선 무공의 꼬리가 섞이지 않는다', () => {
    const light = aftershockFrame(80, 'light')!;
    const heavy = aftershockFrame(80, 'heavy')!;
    const end = aftershockFrame(80, 'finisher')!;
    expect(light.trail).toBeGreaterThan(0);
    expect(light.dust).toBeGreaterThan(0);
    expect(light.dust).toBeLessThan(heavy.dust);
    expect(light.wave).toBe(0);
    expect(light.chips).toBe(0);
    expect(heavy.wave).toBeGreaterThan(0);
    expect(heavy.chips).toBeGreaterThan(0);
    expect(end.chips).toBeGreaterThan(heavy.chips);
    expect(end.radius).toBeGreaterThan(heavy.radius);
    expect(end.trail).toBe(0);
  });

  it.each([20, 60, 120])('%i fps에서 퍼지는 방향은 같고 다음 수가 닿기 전에 끝난다', fps => {
    for (const weight of ['light', 'heavy', 'finisher'] as const) {
      expect(aftershockFrame(-1, weight)).toBeNull();
      expect(aftershockFrame(0, weight)).toMatchObject({ wave: 0, dust: 0, trail: 0 });
      let radius = 0;
      for (let i = 0; i <= fps / 2; i++) {
        const frame = aftershockFrame(i * 1000 / fps, weight);
        if (!frame) break;
        expect(frame.radius).toBeGreaterThanOrEqual(radius);
        radius = frame.radius;
        for (const alpha of [frame.trail, frame.dust, frame.wave]) {
          expect(alpha).toBeGreaterThanOrEqual(0);
          expect(alpha).toBeLessThanOrEqual(1);
        }
      }
      expect(aftershockFrame(500, weight)).toBeNull();
    }
  });

  it('조각은 양쪽으로 흩어지고 지면을 뚫지 않는다. 두 번째 정점이 처음보다 낮다', () => {
    for (let i = 0; i < aftershockFrame(100, 'finisher')!.chips; i++) {
      let distance = 0;
      const peaks: number[] = [];
      let prev = chipAt(i, 0);
      for (let n = 1; n <= 100; n++) {
        const chip = chipAt(i, n / 100);
        expect(chip.y).toBeLessThanOrEqual(0);
        expect(chip.y).toBeGreaterThan(-64);
        expect(chip.x * (i % 2 ? -1 : 1)).toBeGreaterThanOrEqual(distance);
        if (prev.y < chip.y && prev.y < chipAt(i, (n - 2) / 100).y) peaks.push(-prev.y);
        distance = Math.abs(chip.x);
        prev = chip;
      }
      expect(peaks).toHaveLength(2);
      expect(peaks[1] / peaks[0]).toBeCloseTo(.09, 2);
      expect(prev.alpha).toBe(0);
    }
  });

  it.each(['sword','palm','qi'] as const)('%s의 붓을 받기 전에도 무대 배율을 되돌리고 접점을 유지한다', style => {
    const hit: Strike = { born: 0, weight: 'heavy', style, turn: 1, counter: false, from: .38, to: .72 };
    const translate = vi.fn(), save = vi.fn(), restore = vi.fn();
    const ctx = new Proxy({ translate, save, restore, createLinearGradient: () => ({ addColorStop() {} }) },
      { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
    for (const w of [320, 950]) {
      translate.mockClear();
      drawAftershock(ctx as unknown as CanvasRenderingContext2D, hit, aftershockFrame(70, 'heavy')!,
        w, 282, w === 320 ? .6 : 1, false, () => null);
      expect(translate).toHaveBeenNthCalledWith(1, w * hit.to, 282);
      expect(save.mock.calls.length).toBe(restore.mock.calls.length);
    }
  });

  it('먼지 원화의 기준선에 먹이 있고 여백은 투명하다', async () => {
    const dust = sharp('public/assets/duel-dust.webp');
    expect(await dust.metadata()).toMatchObject({ width: 480, height: 320, hasAlpha: true });
    const a = await dust.extractChannel('alpha').raw().toBuffer();
    expect(a.subarray(215 * 480, 235 * 480).some(v => v > 200)).toBe(true);
    expect(a.subarray(0, 60 * 480).some(v => v > 30)).toBe(false);
    expect(a.subarray(280 * 480).some(v => v > 30)).toBe(false);
  });
});
