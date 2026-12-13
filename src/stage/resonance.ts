import { FORTUNE_BEAT_MS } from '../resonance';

/** 금빛 잔광은 기존 먹물과 숫자 아래에서만 번진다. 시작과 끝의 밝기를 0으로 둔다. */
export function glintFrame(elapsed: number, life: number) {
  if (elapsed < 0 || elapsed >= life) return null;
  const t = elapsed / life;
  return { t, radius: .23 + .77 * (1 - (1 - t) ** 3), alpha: Math.min(1, t * 8) * (1 - t) ** 1.25 };
}

export function drawGlints(ctx: CanvasRenderingContext2D, x: number, y: number, size: number,
  elapsed: number, kind: 'rare' | 'major' | 'win', immortal: boolean) {
  const frame = glintFrame(elapsed, kind === 'rare' ? FORTUNE_BEAT_MS : kind === 'win' ? 490 : 860);
  if (!frame) return;
  const { t, radius, alpha } = frame;
  const r = radius * size;
  const cool = immortal && kind === 'major';
  const color = cool ? '#9dffeb' : '#ffca66';
  const count = kind === 'major' ? 20 : 12;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  // 세 갈래로 나뉜 금선. 회전은 시작 각도에서 40도 이내로 제한한다.
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + t * .65;
    ctx.beginPath();
    ctx.arc(0, 0, r, angle, angle + 1.83);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < count; i++) {
    const phase = i * 2.39996;
    const a = phase + .36 * t;
    const length = r * (.8 + .42 * Math.cos(i * 2.22));
    const px = Math.cos(a) * length;
    const py = Math.sin(a) * length + t * t * size * .14;
    const w = size * (.029 + .022 * Math.sin(t * 9 + phase));
    ctx.globalAlpha = alpha * .68;
    ctx.beginPath();
    ctx.moveTo(.55 * px, .55 * py);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 3 ? '#fffde6' : color;
    ctx.beginPath();
    ctx.moveTo(px - w, py);
    ctx.lineTo(px - .2 * w, py - .22 * w);
    ctx.lineTo(px, py - 1.65 * w);
    ctx.lineTo(px + .2 * w, py - .22 * w);
    ctx.lineTo(px + w, py);
    ctx.lineTo(px + .2 * w, py + .22 * w);
    ctx.lineTo(px, py + 1.65 * w);
    ctx.lineTo(px - .2 * w, py + .22 * w);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
