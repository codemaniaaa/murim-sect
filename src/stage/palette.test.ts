import { describe, expect, it } from 'vitest';
import * as B from '../core/balance';
import { AURA, auraOf, IMMORTAL_PALETTE, MORTAL_PALETTE, stagePalette } from './palette';

describe('무대 세계별 먹 팔레트 (2-1)', () => {
  it('하계 팔레트의 값이 기존 무대 상수와 한 글자도 다르지 않다', () => {
    const p = stagePalette(false);
    expect(p).toBe(MORTAL_PALETTE);
    expect(p.ink).toBe('#26231f');
    expect(p.inkRgb).toBe('38, 35, 31');
    expect(p.inkSoft).toBe('rgba(38, 35, 31, 0.45)');
    expect(p.inkFaint).toBe('rgba(38, 35, 31, 0.12)');
    expect(p.paper).toBe('#f2ede0');
    expect(p.paperRgb).toBe('242, 237, 224');
    expect(p.mote).toBe('rgb(70, 64, 56)');
    expect(p.moteRgb).toBe('70, 64, 56');
    expect(p.ringRgb).toBe('38, 35, 31');
    expect(p.ringAlpha).toBe(0.5);
    expect(p.glareRgb).toBe('250, 247, 238');
    expect(p.goldRgb).toBe('186, 138, 32');
    expect(p.gold).toBe('rgb(186, 138, 32)');
  });

  it('선계 팔레트는 청묵·금니·옥지·옥백을 돌려준다', () => {
    const p = stagePalette(true);
    expect(p).toBe(IMMORTAL_PALETTE);
    expect(p.ink).toBe('#2c3a54');
    expect(p.inkRgb).toBe('44, 58, 84');
    expect(p.mote).toBe('rgb(180, 138, 52)');
    expect(p.ringRgb).toBe('180, 138, 52');
    expect(p.ringAlpha).toBe(0.45);
    expect(p.paper).toBe('#ebf2ee');
    expect(p.glareRgb).toBe('244, 250, 246');
  });

  it('두 세계의 핵심 색은 서로 갈린다', () => {
    const m = stagePalette(false);
    const im = stagePalette(true);
    expect(im.ink).not.toBe(m.ink);
    expect(im.mote).not.toBe(m.mote);
    expect(im.paper).not.toBe(m.paper);
    expect(im.glareRgb).not.toBe(m.glareRgb);
    expect(im.ringRgb).not.toBe(m.ringRgb);
  });
});

describe('선계 경지 기운색 사다리 (2-2)', () => {
  it('하계 여덟 경지와 선계 아홉 경지 모두 저마다의 기운색을 갖는다', () => {
    const total = B.REALM_NAMES.length + B.IMMORTAL_REALM_NAMES.length;
    expect(AURA).toHaveLength(total);
    // 기존 하계 여덟 경지와 연기·축기의 값은 그대로 유지된다
    expect(auraOf(0)).toBe('120, 116, 108');
    expect(auraOf(7)).toBe('54, 48, 66');
    expect(auraOf(8)).toBe('86, 168, 208');
    expect(auraOf(9)).toBe('150, 124, 204');
    // 선계 아홉 경지는 모두 서로 다른 색이다
    const immortalColors = AURA.slice(B.REALM_NAMES.length);
    expect(new Set(immortalColors).size).toBe(B.IMMORTAL_REALM_NAMES.length);
  });

  it('모든 기운색은 유효한 RGB 세 수이고, 범위를 넘기면 끝 값으로 막는다', () => {
    for (const rgb of AURA) {
      const parts = rgb.split(',').map((s) => Number(s.trim()));
      expect(parts).toHaveLength(3);
      for (const n of parts) {
        expect(Number.isInteger(n)).toBe(true);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(255);
      }
    }
    expect(auraOf(-3)).toBe(AURA[0]);
    expect(auraOf(99)).toBe(AURA[AURA.length - 1]);
  });
});
