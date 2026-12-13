import { afterEach, describe, expect, it, vi } from 'vitest';
import { SCALE_CHOICES, applyScale, autoScale, currentScale, measureFrame, scaleButtonLabel, shouldResettle, stageZoom } from './scale';

describe('화면 크기', () => {
  it('FHD 창에서는 거의 키우지 않는다', () => {
    expect(autoScale(1920, 950)).toBe(1.05);
  });

  it('QHD 창에서는 화면 한 장이 다 들어오는 만큼 키운다', () => {
    const scale = autoScale(2560, 1300);
    expect(scale).toBeGreaterThan(1.3);
    expect(scale * 875).toBeLessThanOrEqual(1300);
  });

  it('배율을 건 UHD는 QHD와 같고, 배율을 걸지 않은 UHD는 더 키운다', () => {
    expect(autoScale(3840 / 1.5, 1950 / 1.5)).toBe(autoScale(2560, 1300));
    expect(autoScale(3840, 2000)).toBeGreaterThan(2);
  });

  it('사용자의 창(QHD에 윈도우 배율 125%, 2048×983)에서는 1.1배다', () => {
    // 맨 아래 줄을 걷은 뒤에도 바닥값을 900으로 두어서 1.05배로 골라졌다
    expect(autoScale(2048, 983)).toBe(1.1);
  });

  it('좁은 창과 낮은 창에서는 1보다 작아지지 않는다', () => {
    expect(autoScale(420, 900)).toBe(1);
    expect(autoScale(2560, 600)).toBe(1);
  });

  it('한도를 넘겨 키우지 않는다', () => {
    expect(autoScale(7680, 4320)).toBe(2.5);
  });
});

describe('화면이 길어졌을 때', () => {
  // 사용자의 창. QHD 모니터의 크롬 100%다
  const W = 2541;
  const H = 1227;

  it('정해 둔 한 장보다 짧으면 전과 같다', () => {
    expect(autoScale(W, H, 705)).toBe(autoScale(W, H));
    expect(autoScale(W, H, 910)).toBe(1.3);
  });

  it('왼쪽 단에 줄이 늘어 한 장이 길어지면 그만큼 덜 키운다', () => {
    // 도겁(천겁의 줄), 진선 숙련(금제의 줄)에서 잰 높이다
    for (const needed of [980, 998, 1008, 1071]) {
      const scale = autoScale(W, H, needed);
      expect(scale, `높이 ${needed}`).toBeLessThan(1.3);
      expect(scale * needed, `높이 ${needed}`).toBeLessThanOrEqual(H);
      // 한 단(5%)보다 더 줄이지는 않는다
      expect((scale + 0.05) * needed, `높이 ${needed}`).toBeGreaterThan(H);
    }
    expect(autoScale(W, H, 1071)).toBe(1.1);
  });

  it('길어져도 1보다 작아지지는 않는다', () => {
    expect(autoScale(1366, 768, 1071)).toBe(1);
  });

  it('줄여야 하면 바로 줄인다', () => {
    expect(shouldResettle(1.3, autoScale(W, H, 1071), 1071, 910, false)).toBe(true);
  });

  it('줄이 없어져 화면이 짧아지면 다시 키운다', () => {
    // 등선하면 경맥과 환골탈태, 등선의 문의 줄이 없어진다
    expect(shouldResettle(1.2, autoScale(W, H, 892), 892, 1008, false)).toBe(true);
  });

  it('글 한 줄이나 머리 줄이 접혔다 펴지는 정도로는 다시 키우지 않는다', () => {
    // 머리 줄의 재화가 두 줄이 되어 1,040에서 한 단 줄였다
    expect(autoScale(W, H, 1040)).toBe(1.15);
    expect(autoScale(W, H, 998)).toBe(1.2);
    // 한 줄로 돌아와 42픽셀이 짧아져도 그대로 둔다. 다시 두 줄이 될 때마다 화면이 흔들리지 않는다
    expect(shouldResettle(1.15, 1.2, 998, 1040, false)).toBe(false);
    // 창의 크기를 바꿨을 때는 따지지 않고 새로 고른다
    expect(shouldResettle(1.15, 1.2, 998, 1040, true)).toBe(true);
  });

  it('배율이 같으면 건드리지 않는다', () => {
    expect(shouldResettle(1.3, 1.3, 800, 910, false)).toBe(false);
  });
});

describe('무대의 크기', () => {
  // 무대를 뺀 화면 한 장의 높이와 무대 칸의 너비(배율 1). 사용자의 창(2048×983)에서 잰 값이다
  const REST = 427;
  const WIDTH = 1224;

  it('남는 키를 무대가 다 가져간다', () => {
    // 배율 1.1에서 창의 키는 893.6이다. 893.6 - 427 = 466.6, 무대 320의 1.458배다. 1% 단위로 끊는다
    expect(stageZoom(983 / 1.1, REST, WIDTH)).toBe(1.45);
  });

  it('한도를 넘겨 키우지 않는다', () => {
    expect(stageZoom(3000, REST, 3000)).toBe(1.8);
  });

  it('무대 칸이 좁으면 그림이 줄어들지 않을 만큼만 키운다', () => {
    // 무대 칸이 760의 1.2배다
    expect(stageZoom(2000, REST, 912)).toBe(1.2);
    // 2560×1440 전체 화면(배율 1.5)에서는 너비가 먼저 막는다
    expect(stageZoom(1440 / 1.5, REST, 1224)).toBe(1.61);
  });

  it('키가 모자라면 키우지 않는다. 1보다 작게 하지도 않는다', () => {
    expect(stageZoom(700, REST, WIDTH)).toBe(1);
    expect(stageZoom(600, REST, WIDTH)).toBe(1);
    expect(stageZoom(2000, REST, 300)).toBe(1);
  });
});

describe('설정의 화면 크기 단추', () => {
  it('자동을 고른 동안에는 자동이 맞춘 배율을 함께 적는다', () => {
    expect(scaleButtonLabel(0, 0, 1.1)).toBe('자동 110%');
  });

  it('다른 것을 고르면 자동의 배율은 쓰이지 않으니 자동만 적는다', () => {
    expect(scaleButtonLabel(0, 1.25, 1.25)).toBe('자동');
  });

  it('직접 고르는 배율은 백분율로 적는다', () => {
    expect(scaleButtonLabel(1.5, 0, 1.1)).toBe('150%');
  });
});

describe('직접 고른 배율', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** 그 크기의 창에서 배율을 적용하고, 돌려준 값과 뿌리에 실제로 적힌 값을 본다 */
  function applyIn(width: number, height: number, choice: number): { applied: number; written: number; current: number } {
    const props = new Map<string, string>();
    vi.stubGlobal('window', { innerWidth: width, innerHeight: height });
    vi.stubGlobal('document', {
      documentElement: {
        style: {
          setProperty: (name: string, value: string) => props.set(name, value),
          getPropertyValue: (name: string) => props.get(name) ?? '',
        },
      },
    });
    const applied = applyScale(choice);
    return { applied, written: Number(props.get('--ui-scale')), current: currentScale() };
  }

  it('고를 수 있는 값은 자동과 100%에서 200%까지 다섯이다', () => {
    expect(SCALE_CHOICES).toEqual([0, 1, 1.25, 1.5, 1.75, 2]);
  });

  it('환골탈태 복귀 띠가 있는 1920×1086 창에서 무대가 149%와 150% 사이를 오가지 않는다', () => {
    applyIn(1920, 1086, 1.05);
    vi.stubGlobal('getComputedStyle', () => ({ rowGap: '12.6px', paddingTop: '14.7px', paddingBottom: '14.7px' }));
    const box = (height: number) => ({
      getBoundingClientRect: () => ({ height }), offsetHeight: Math.round(height), clientWidth: 1260,
    });
    const zooms = [500.625, 504].map(height => {
      const frame = {
        querySelector: (selector: string) => selector === '.top' ? box(57.53125)
          : selector === '.left' ? box(height + 482.5625) : box(height),
      } as unknown as HTMLElement;
      const { rest, width } = measureFrame(frame)!;
      return stageZoom(1086 / 1.05, rest, width);
    });
    expect(zooms[0]).toBe(zooms[1]);
  });

  it('360픽셀 창에서 150%, 175%, 200%를 고르면 줄이지 않고 그대로 쓴다', () => {
    // 창에 맞춰 상한을 두었을 때는 셋 다 125%에 묶였다
    for (const height of [640, 800]) {
      for (const choice of [1.5, 1.75, 2]) {
        expect(applyIn(360, height, choice), `360×${height}에서 ${choice}`).toEqual({ applied: choice, written: choice, current: choice });
      }
    }
  });

  it('500픽셀 창에서 150%, 175%, 200%를 고르면 줄이지 않고 그대로 쓴다', () => {
    // 창에 맞춰 상한을 두었을 때는 200%가 175%에 묶였다
    for (const height of [700, 800]) {
      for (const choice of [1.5, 1.75, 2]) {
        expect(applyIn(500, height, choice), `500×${height}에서 ${choice}`).toEqual({ applied: choice, written: choice, current: choice });
      }
    }
  });

  it('창이 아무리 좁거나 낮아도, 넓어도 고른 값이 곧 배율이다', () => {
    for (const [width, height] of [
      [240, 320],
      [320, 480],
      [1200, 320],
      [2048, 983],
      [2560, 1440],
    ]) {
      for (const choice of SCALE_CHOICES.filter((c) => c > 0)) {
        expect(applyIn(width, height, choice).written, `${width}×${height}에서 ${choice}`).toBe(choice);
      }
    }
  });

  it('자동은 전처럼 창을 본다. 좁은 창에서는 키우지 않는다', () => {
    expect(applyIn(360, 640, 0).written).toBe(1);
    expect(applyIn(500, 800, 0).written).toBe(1);
    expect(applyIn(2048, 983, 0).written).toBe(1.1);
  });
});
