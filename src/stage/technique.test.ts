import { describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { IMMORTAL_REALM_NAMES, REALM_NAMES } from '../core/balance';
import { DuelMotion } from './duel-motion';
import { hitPosition } from './floaters';
import { drawTechnique, techniqueFor, techniqueFrame } from './technique';

describe('경지별 공격의 궤적', () => {
  it('강호와 선계에서 세 경지씩 검기와 장풍을 쓰고 마지막 구간은 기공을 쓴다', () => {
    const styles = [...REALM_NAMES, ...IMMORTAL_REALM_NAMES].map((_, i) => techniqueFor(i));
    expect(styles).toEqual([
      'sword', 'sword', 'sword', 'palm', 'palm', 'palm', 'qi', 'qi',
      'sword', 'sword', 'sword', 'palm', 'palm', 'palm', 'qi', 'qi', 'qi',
    ]);
  });

  it.each([20, 60, 120])('%i fps에서 두 사람이 가까워져도 타격 전에 상대를 넘지 않는다', fps => {
    const clock = new DuelMotion();
    const duel = { foe: 0, repeat: false, heroHp: 100, foeHp: 100, elapsed: 0 };
    let contacts = 0;
    for (let i = 0; i < fps * 3; i++) {
      const { hero, heroShift, foeShift } = clock.advance(duel, 1 / fps, 10, 4, 134, 0.6, false)!;
      const right = 134 - foeShift;
      const frame = techniqueFrame(hero.phase, heroShift, right, 0.6);
      if (hero.hit) {
        contacts++;
        expect(frame!.head).toBeCloseTo(right);
        expect(frame!.alpha).toBeGreaterThan(0.6);
      }
      if (!frame) continue;
      expect(frame.head).toBeLessThanOrEqual(right + 1e-9);
      expect(frame.head - frame.length).toBeGreaterThan(heroShift);
      if (hero.phase < 0.2) expect(frame.head).toBeLessThan(right);
    }
    expect(contacts).toBe(6);
  });

  it.each([0.6, 1])('무대 배율 %s에서 다른 높이의 손에서 시작해 상대의 같은 자리에 닿는다', fit => {
    for (const [move, style, x, y] of [
      ['strike', 'sword', 49, 101], ['strike', 'palm', 63, 101],
      ['strike', 'qi', 47, 105], ['counter', 'qi', 84, 82],
    ] as const) {
      const at = (phase: number) => techniqueFrame(phase, 100, 320, fit, move, style)!;
      const start = at(0.075);
      expect(start.head).toBeCloseTo(100 + x * fit);
      expect(start.height).toBeCloseTo(y * fit);
      const hit = at(0.2);
      expect(hit.head).toBeCloseTo(320);
      expect(hit.height).toBeCloseTo(92 * fit);
      expect(hit.head - hit.length * Math.cos(hit.angle)).toBeCloseTo(start.head);
      expect(hit.height + hit.length * Math.sin(hit.angle)).toBeCloseTo(start.height);
    }
  });

  it('꼬리가 옅어지며 줄어들고 다음 수를 준비하기 전에 사라진다', () => {
    const at = (phase: number) => techniqueFrame(phase, 200, 470, 1);
    expect(at(0.07)).toBeNull();
    expect(at(0.2)).toMatchObject({ head: 470, alpha: 1 });
    expect(at(0.42)!.length).toBeLessThan(at(0.25)!.length);
    expect(at(0.42)!.alpha).toBeLessThan(at(0.25)!.alpha);
    expect(at(0.48)).toBeNull();
    expect(techniqueFrame(0.17, 350, 350, 1)).toBeNull();
  });

  it('붓 그림이 없으면 같은 박자의 기본 궤적으로 그린다', () => {
    const clock = new DuelMotion();
    const duel = { foe: 0, repeat: false, heroHp: 100, foeHp: 100, elapsed: 0 };
    const advance = () => clock.advance(duel, 0.05, 2, 1, 300, 1, false)!;
    advance();
    advance();
    advance();
    const { hero } = advance();
    const fill = vi.fn();
    const ctx = new Proxy({ fill }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
    drawTechnique(ctx as unknown as CanvasRenderingContext2D, hero, 200, 500, 282, 1, 6, () => null);
    expect(fill).toHaveBeenCalledOnce();
  });

  it.each(['sword', 'palm', 'qi', 'burst'])('게임용 %s 붓에 먹과 투명한 여백이 있다', async mark => {
    const image = sharp(`public/assets/duel-ink-${mark}.webp`);
    expect(await image.metadata()).toMatchObject({ width: 320, height: 320, hasAlpha: true });
    const { data } = await image.extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    expect(data.some(n => n === 255)).toBe(true);
    expect(data[0]).toBe(0);
    expect(data[data.length - 1]).toBe(0);
  });

  it('강타 한 줄이 좁은 무대의 두 얼굴과 체력창을 피하고 화면 안에 남는다', () => {
    for (const width of [320, 390, 500, 619, 620, 768, 1460]) {
      const fit = Math.max(0.6, Math.min(1, width / 620));
      const foe = width * (fit < 1 ? 0.76 : 0.72);
      const { x, y } = hitPosition(width, foe, 282, fit, true);
      expect(x - 66).toBeGreaterThan(0);
      expect(x + 66).toBeLessThan(width);
      expect(y - 21 - 40).toBeGreaterThanOrEqual(65);
      if (width < 620) {
        expect(y).toBe(126);
        expect(hitPosition(width, foe, 282, fit, false)).toEqual({ x, y });
      } else expect(x).toBeGreaterThan(foe + 95);
    }
  });
});
