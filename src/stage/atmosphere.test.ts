import { describe, expect, it } from 'vitest';
import {
  atmosphereKind,
  craneAt,
  fireflyAt,
  GOLD_LEAF_COUNT,
  meteorAt,
  petalAt,
  rainAt,
  SPIRIT_MOTE_COUNT,
  spiritMoteAt,
  stormFlashAlpha,
  sunbeams,
  WIND_STROKE_COUNT,
  windStrokeAt,
} from './atmosphere';

describe('무대 자연 환경 연출', () => {
  it('배경 번호마다 어울리는 환경 갈래를 돌려준다', () => {
    expect(atmosphereKind(0)).toBe('hill');
    expect(atmosphereKind(2)).toBe('hill');
    expect(atmosphereKind(3)).toBe('cloud');
    expect(atmosphereKind(4)).toBe('cloud');
    expect(atmosphereKind(5)).toBe('storm');
    expect(atmosphereKind(6)).toBe('night');
    expect(atmosphereKind(7)).toBe('glory');
    expect(atmosphereKind(8)).toBe('cloud');
  });

  it('햇살 줄기는 서광에서 산자락보다 더 밝고, 차분한 설정에서는 시간에 따라 흔들리지 않는다', () => {
    const hillCalmA = sunbeams('hill', 0, 800, true);
    const hillCalmB = sunbeams('hill', 5, 800, true);
    expect(hillCalmA).toEqual(hillCalmB);

    const gloryCalm = sunbeams('glory', 0, 800, true);
    expect(gloryCalm[0].alpha).toBeGreaterThan(hillCalmA[0].alpha);
  });

  it('꽃잎·영기·반딧불·빗줄기는 무대 안팎의 유한한 좌표를 돌려준다', () => {
    const p = petalAt(3, 12, 4.2, 800, 320);
    expect(Number.isFinite(p.x)).toBe(true);
    expect(p.alpha).toBeGreaterThanOrEqual(0);
    expect(p.alpha).toBeLessThanOrEqual(1);

    const m = spiritMoteAt(2, 14, 2.5, 800, 320);
    expect(m.y).toBeGreaterThanOrEqual(0);
    expect(m.y).toBeLessThanOrEqual(320);

    const f = fireflyAt(5, 14, 3.1, 800, 320);
    expect(f.alpha).toBeGreaterThan(0);

    const r = rainAt(7, 36, 1.3, 800, 320);
    expect(r.dy).toBeGreaterThan(0);
    expect(r.dx).toBeLessThan(0);
  });

  it('학은 주기 중 일부 구간에서만 나타나 하늘을 건넌다', () => {
    let seen = 0;
    let hidden = 0;
    for (let t = 0; t < 32; t += 1) {
      if (craneAt(0, t, 800, 320)) seen++;
      else hidden++;
    }
    expect(seen).toBeGreaterThan(0);
    expect(hidden).toBeGreaterThan(0);
  });

  it('유성은 주기 초입에 짧게 나타났다가 사라진다', () => {
    const active = meteorAt(0.25, 800, 320);
    expect(active).not.toBeNull();
    expect(active!.alpha).toBeGreaterThan(0);
    expect(meteorAt(3.5, 800, 320)).toBeNull();
  });

  it('먹구름 번갯불은 차분한 설정에서 항상 꺼져 있고 평소에는 주기적으로 잠깐 번쩍인다', () => {
    expect(stormFlashAlpha(0.08, true)).toBe(0);
    expect(stormFlashAlpha(0.08, false)).toBeGreaterThan(0);
    expect(stormFlashAlpha(5.0, false)).toBe(0);
  });

  it('windStrokeAt은 6~9초 주기로 0.08~0.14 세기의 갈필을 그리고, 호흡 가속 때 주인공 쪽으로 휜다', () => {
    let peaksSeen = 0;
    for (let i = 0; i < WIND_STROKE_COUNT; i++) {
      let maxAlpha = 0;
      let seen = 0;
      let hidden = 0;
      for (let t = 0; t < 18; t += 0.1) {
        const w = windStrokeAt(i, t, 800, 320, false);
        if (w) {
          seen++;
          expect(w.alpha).toBeGreaterThanOrEqual(0);
          expect(w.alpha).toBeLessThanOrEqual(0.14 + 1e-6);
          maxAlpha = Math.max(maxAlpha, w.alpha);
        } else {
          hidden++;
        }
      }
      expect(seen).toBeGreaterThan(0);
      expect(hidden).toBeGreaterThan(seen);
      expect(maxAlpha).toBeGreaterThanOrEqual(0.075);
      expect(maxAlpha).toBeLessThanOrEqual(0.14 + 1e-6);
      peaksSeen++;
    }
    expect(peaksSeen).toBe(WIND_STROKE_COUNT);

    // 호흡 가속이 켜지면 갈필이 주인공 쪽으로 휘어 든다
    let checkedBreath = false;
    for (let t = 0; t < 10; t += 0.05) {
      const calmWind = windStrokeAt(0, t, 800, 320, false, 320, 260);
      const breathWind = windStrokeAt(0, t, 800, 320, true, 320, 260);
      if (calmWind && breathWind && calmWind.progress > 0.3 && calmWind.progress < 0.7) {
        expect(Math.abs(breathWind.y - 260)).toBeLessThan(Math.abs(calmWind.y - 260));
        expect(breathWind.angle).not.toBeCloseTo(calmWind.angle, 2);
        checkedBreath = true;
        break;
      }
    }
    expect(checkedBreath).toBe(true);
  });

  it('spiritMoteAt은 열넷 가운데 넷이 금박이고, 뒤집힘과 0.7 아래의 반짝임을 돌려준다', () => {
    let goldCount = 0;
    for (let i = 0; i < SPIRIT_MOTE_COUNT; i++) {
      const m = spiritMoteAt(i, SPIRIT_MOTE_COUNT, 1.5, 800, 320);
      if (m.goldLeaf) {
        goldCount++;
      } else {
        expect(m.flip).toBe(1);
        expect(m.glint).toBe(0);
      }
    }
    expect(goldCount).toBe(GOLD_LEAF_COUNT);

    // 금박은 2~3초마다 가로 폭이 줄며 뒤집히고 그때 0.7 아래로 반짝인다
    let minFlip = 1;
    let maxFlip = 0;
    let maxGlint = 0;
    for (let t = 0; t < 6; t += 0.05) {
      const m = spiritMoteAt(0, SPIRIT_MOTE_COUNT, t, 800, 320);
      expect(m.goldLeaf).toBe(true);
      expect(m.flip).toBeGreaterThanOrEqual(0.15);
      expect(m.flip).toBeLessThanOrEqual(1);
      expect(m.glint).toBeGreaterThanOrEqual(0);
      expect(m.glint).toBeLessThan(0.7);
      minFlip = Math.min(minFlip, m.flip);
      maxFlip = Math.max(maxFlip, m.flip);
      maxGlint = Math.max(maxGlint, m.glint);
    }
    expect(minFlip).toBeLessThan(0.3);
    expect(maxFlip).toBeGreaterThan(0.9);
    expect(maxGlint).toBeGreaterThan(0.15);
  });
});
