import { FINISHER_CROSS, FINISHER_MS } from '../resonance';
import type { DuelInk } from './technique';

/** 수치 판정은 코어가 끝낸 뒤다. 무대에서는 붓 끝의 위치와 남은 빛만 계산한다. */
export type ImpactKind = 'heavy' | 'finisher' | 'ultimate';
export interface Impact {
  born: number;
  kind: ImpactKind;
}

const life = { heavy: 235, finisher: FINISHER_MS, ultimate: 410 };
const fire = { core: '#fff5bc', edge: '#ffb439', shadow: '#b5340f', ink: '#241416' };
const jade = { core: '#e8fffa', edge: '#66ffef', shadow: '#077e9f', ink: '#0a1e32' };

export function impactFrame(age: number, kind: ImpactKind) {
  if (age < 0 || age >= life[kind]) return null;
  const t = age / life[kind];
  return {
    kind,
    t,
    reach: 1 - (1 - t) ** 2,
    alpha: (1 - t) ** 1.4,
    rays: kind === 'heavy' ? 7 : kind === 'finisher' ? 16 : 12,
    radius: kind === 'heavy' ? 50 : kind === 'finisher' ? 98 : 86,
  };
}

/** 평타에는 쓰지 않는다. 파편은 바깥으로 흩어지고 속도가 줄면서 아래로 떨어진다. */
export function drawImpact(ctx: CanvasRenderingContext2D, x: number, y: number, fit: number,
  frame: NonNullable<ReturnType<typeof impactFrame>>, immortal: boolean,
  ink: (name: DuelInk | 'stroke-slash', color: string) => HTMLCanvasElement | null, heroX: number): void {
  const { kind, t, reach, alpha, rays, radius } = frame;
  const colors = immortal ? jade : fire;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fit, fit);
  ctx.globalAlpha = alpha;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.68);
  light.addColorStop(0, colors.core);
  light.addColorStop(0.3, colors.edge + 'a6');
  light.addColorStop(1, colors.shadow + '00');
  ctx.fillStyle = light;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  // 비어 있는 한가운데로 상대의 옷자락과 타격점이 보인다. 절초는 전용 획을 쓴다.
  if (kind !== 'ultimate') {
    const shade = ink('duel-ink-burst', colors.shadow);
    const rim = ink('duel-ink-burst', colors.edge);
    if (shade && rim) {
      const r = radius * (0.59 + 0.65 * reach);
      ctx.globalAlpha = alpha * 0.53;
      ctx.drawImage(shade, -r, -r * 0.74, r * 2, r * 1.48);
      ctx.drawImage(rim, -r * 0.9, -r * 0.66, r * 1.8, r * 1.32);
      ctx.globalAlpha = alpha;
    }
    // 강타에는 짧은 섬광 한 줄, 승리가 확정된 수에는 시차를 둔 두 줄이 엇갈린다.
    const final = kind === 'finisher';
    const brush = ink('stroke-slash', colors.shadow);
    const edge = ink('stroke-slash', colors.edge);
    for (let i = 0; i < (final ? 2 : 1); i++) {
      const p = t - i * FINISHER_CROSS;
      if (p < 0) continue;
      const size = radius * (0.58 + Math.min(1, p * 6) * 0.66);
      // 첫 획은 영수의 머리보다 높은 검기 호의 앞쪽에서 출발한다.
      const left = final && i === 0 ? Math.max(0, (x - heroX) / fit - 75) * (1 - p * p) : size * 0.88;
      const right = i === 0 ? size : size * 0.69;
      const thick = radius * (1 - p) * 0.68;
      ctx.save();
      ctx.rotate(i === 0 ? Math.atan2(25, Math.max(90, left)) : -0.49);
      if (brush && edge) {
        // 원화의 왼쪽 아래와 오른쪽 위를 두 끝점에 맞춘다.
        const half = (left + right) / 2;
        ctx.save();
        ctx.transform(half, thick, -half, thick, half - left, -thick);
        ctx.drawImage(brush, 0, 0, 1, 1);
        ctx.drawImage(edge, 0.022, -0.022, 1, 1);
        ctx.restore();
      }
      ctx.scale(1, thick * 0.09);
      for (const color of [colors.edge, '#fffef2']) {
        ctx.beginPath();
        ctx.moveTo(-left, 0);
        ctx.lineTo(0, -1);
        ctx.lineTo(right, 0);
        ctx.lineTo(0, 1);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.scale(0.96, 0.62);
      }
      ctx.restore();
    }
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = i * 2.4 + 0.36;
    const length = radius * (0.48 + (i * 17 % 31) / 50);
    const dx = Math.cos(a) * length;
    const dy = Math.sin(a) * length * 0.76 - radius * 0.18;
    const tail = 0.11 + Math.max(0, reach - (1 - t) * 0.34);
    const drop = radius * 0.35 * t * t;
    ctx.beginPath();
    ctx.moveTo(dx * tail, dy * tail + drop * 0.8);
    ctx.lineTo(dx * (0.19 + reach), dy * (0.19 + reach) + drop);
    ctx.lineWidth = 3;
    ctx.strokeStyle = colors.shadow;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = i % 3 ? colors.core : colors.edge;
    ctx.stroke();
  }
  ctx.restore();
}

/** 두 줄기의 기운을 같은 호의 양쪽으로 보낸다. 앞쪽은 붓 끝에서 모이고 꼬리는 사라진다. */
export function drawFormTrail(ctx: CanvasRenderingContext2D, x: number, y: number, length: number,
  drop: number, fit: number, progress: number, immortal: boolean, head: number): void {
  const colors = immortal ? jade : fire;
  const tail = Math.max(0, (progress - 0.24) / 0.76);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.9 * (1 - tail);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const u = tail + (head - tail) * i / 24;
      const wave = Math.sin(Math.PI * u) * (18 + Math.sin(7 * u - progress * 8) * 10);
      ctx.lineTo(length * u, drop * u + wave * side * fit);
    }
    ctx.strokeStyle = colors.shadow;
    ctx.lineWidth = 5 * fit;
    ctx.stroke();
    ctx.strokeStyle = side < 0 ? colors.core : colors.edge;
    ctx.lineWidth = 2.3 * fit;
    ctx.stroke();
  }
  ctx.restore();
}
