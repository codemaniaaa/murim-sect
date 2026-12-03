import { describe, expect, it } from 'vitest';
import { atmosphereKind, craneAt, fireflyAt, meteorAt, petalAt, rainAt, spiritMoteAt, stormFlashAlpha, sunbeams } from './atmosphere';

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
});
