import { REALM_NAMES } from '../core/balance';
import { drawPass, passFrame, type HeroMove } from './duel-motion';
import { auraOf } from './palette';

export type Technique = 'sword' | 'palm' | 'qi';
export type DuelInk = `duel-ink-${Technique | 'burst'}`;
type Ink = (name: DuelInk, color: string) => HTMLCanvasElement | null;

/** 강호와 선계의 첫 세 경지는 검기, 다음 세 경지는 장풍, 이후는 기공이다. */
export function techniqueFor(realm: number): Technique {
  const local = realm < REALM_NAMES.length ? realm : realm - REALM_NAMES.length;
  return local < 3 ? 'sword' : local < 6 ? 'palm' : 'qi';
}

/** 두 사람의 발을 따라 접점을 갱신한다. 서로 파고들어도 손과 몸통 사이에서만 그린다. */
export function techniqueFrame(phase: number, from: number, to: number, fit: number, move?: HeroMove, style?: Technique) {
  // 공격 자세를 거두고 뒷발이 돌아올 때까지 기운의 꼬리가 조금 더 남는다.
  const pass = passFrame(phase, 0.48);
  if (!pass || to <= from) return null;
  const { progress, fade } = pass;
  // 낮은 반격의 주먹, 두 손에 모은 기공, 펼친 손바닥은 출발 위치가 서로 다르다.
  const counter = move === 'counter';
  const forward = counter ? 84 : style === 'qi' ? 47 : style === 'palm' ? 63 : 49;
  const lift = counter ? 82 : style === 'qi' ? 105 : 101;
  const casting = counter || move === 'strike';
  const hand = from + (casting ? Math.min(forward * fit, (to - from) * 0.62) : Math.min(38 * fit, (to - from) * 0.28));
  const span = to - hand;
  const head = hand + span * progress;
  const drop = casting ? (lift - 92) * fit : 0;
  const length = Math.hypot(span, drop) * progress * fade;
  return { head, height: 92 * fit + drop * (1 - progress), angle: Math.atan2(drop, span),
    length, progress, fade, alpha: Math.min(1, progress * 3) * fade };
}

// 손에서 뻗는 기운은 경지의 빛깔을 쓰고, 흰 배경에 묻히지 않도록 먹과 밝은 가장자리를 포갠다.
export function drawTechnique(ctx: CanvasRenderingContext2D, stroke: Parameters<typeof drawPass>[1],
  from: number, to: number, ground: number, fit: number, realm: number, ink: Ink, move?: HeroMove) {
  const style = techniqueFor(realm);
  const frame = techniqueFrame(stroke.phase, from, to, fit, move, style);
  if (!frame) return;
  const { head, length, progress, fade, alpha } = frame;
  const name: DuelInk = `duel-ink-${style}`;
  const sky = realm >= REALM_NAMES.length;
  const dark = sky ? '#0b234c' : '#351f24';
  const light = sky ? '#bffff6' : '#ffe297';
  const color = `rgb(${auraOf(realm)})`;
  const brush = ink(name, color);
  const edge = ink(name, light);
  const shade = ink(name, dark);
  if (!brush || !edge || !shade) {
    drawPass(ctx, stroke, from, to, ground, fit, sky ? '#14998e' : '#cb8225');
    return;
  }
  const turn = stroke.index % 2 ? 1 : -1;
  const span = length / fit;
  ctx.save();
  ctx.translate(head, ground - frame.height);
  ctx.rotate(frame.angle);
  ctx.scale(fit, fit * turn);
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  const radius = style === 'sword' ? 23 : style === 'palm' ? 40 : 47;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  glow.addColorStop(0, '#fffdec');
  glow.addColorStop(0.36, light + 'be');
  glow.addColorStop(1, `rgba(${auraOf(realm)},0)`);
  ctx.fillStyle = glow;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  // 검기는 뾰족한 끝을 접점에 고정한다. 장풍은 바람을 밀고 기공은 꼬리를 꼬며 날아간다.
  if (style === 'sword') {
    const h = Math.min(128, span * 0.76);
    ctx.drawImage(shade, -span, -h * 0.37, span * 1.03, h * 1.16);
    ctx.drawImage(brush, -span, -h * 0.37, span * 1.03, h);
    ctx.drawImage(edge, -span * 0.9, -h * 0.22, span * 0.93, h * 0.61);
  } else {
    const side = Math.min(style === 'palm' ? 84 : 63, span * 0.8);
    const front = style === 'qi' ? side * 0.12 : -side * 0.14;
    ctx.save();
    ctx.translate(front - side * 0.5, style === 'palm' ? turn * 4 : 0);
    if (style === 'qi') ctx.rotate((progress + 1 - fade) * 2.7);
    const stamp = (image: HTMLCanvasElement, scale: number) => {
      const d = side * scale;
      ctx.drawImage(image, -d / 2, -d / 2, d, d);
    };
    stamp(shade, 1.12);
    stamp(brush, 1);
    if (style === 'qi') ctx.rotate(-0.26);
    else ctx.translate(-3, 0);
    stamp(edge, 0.88);
    ctx.restore();
  }

  // 손쪽 꼬리는 서로 다른 높이에서 시작하고 선계의 금선은 본체보다 멀리 휜다.
  const height = Math.min(span / 4, style === 'palm' ? 37 : 27) * fade;
  const line = ctx.createLinearGradient(-span, 0, 0, 0);
  line.addColorStop(0, dark + '00');
  line.addColorStop(0.3, color);
  line.addColorStop(0.8, dark);
  line.addColorStop(1, light);
  for (const sign of [-1, 1]) {
    const bend = style === 'sword' ? height * (sign < 0 ? 0.3 : 1.45) : height * sign;
    ctx.beginPath();
    const start = style === 'sword' ? height * (1.1 + sign * 0.45) : -bend * 0.53;
    ctx.moveTo(-span, start);
    if (style === 'qi') {
      const wave = bend * Math.cos((progress + 1 - fade) * 3);
      ctx.bezierCurveTo(-span * 0.67, wave * 2.6, -span * 0.38, -wave * 2.8, 0, 0);
    } else if (style === 'palm') {
      ctx.bezierCurveTo(-span * 0.58, -bend * 0.9, -span * 0.67, bend * 0.86, 0, 0);
    } else {
      ctx.quadraticCurveTo(-span * 0.4, bend * (sky ? 1.6 : 1.2), 0, 0);
    }
    ctx.strokeStyle = line;
    ctx.lineWidth = sign === 1 ? 5 : 3.5;
    ctx.stroke();
    ctx.strokeStyle = sign === 1 ? '#fffde2' : sky ? '#ffe199' : light;
    ctx.lineWidth = 1.45;
    ctx.stroke();
  }
  // 기운의 앞머리에서 갈라지는 금가루를 일정한 간격으로 흘린다.
  for (let i = 1; i <= (sky ? 12 : 7); i++) {
    const u = ((i * 0.382 + progress * 0.7 + 1 - fade) % 1);
    const x = -span * u;
    const y = Math.sin(i * 4.2) * Math.min(36, span * 0.36) * Math.sin(u * Math.PI);
    ctx.globalAlpha = alpha * Math.sin(u * Math.PI);
    ctx.fillStyle = i % 3 ? light : color;
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + i % 5, 1.4, -y / 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = alpha;
  const spark = (style === 'qi' ? 10 : 5) * progress * fade;
  ctx.fillStyle = '#fffdef';
  ctx.beginPath();
  ctx.moveTo(-spark * 2.2, 0);
  ctx.lineTo(0, -spark);
  ctx.lineTo(spark * 1.6, 0);
  ctx.lineTo(0, spark);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
