import { auraOf } from './palette';
import type { MomentFrame } from './moments';

/** 큰 돌파에서만 새 경지의 기운이 옛 차림을 휘감았다가, 옷이 바뀌는 박자에 바깥으로 뻗는다. */
export function drawRealmBurst(ctx: CanvasRenderingContext2D, realm: number, x: number, y: number,
  fit: number, frame: MomentFrame) {
  const inward = frame.phase === 'gather';
  const fade = inward ? frame.gather : Math.max(0, 1 - frame.dry * 4);
  if (fade <= 0) return;
  const spread = 1 - (1 - frame.stroke) ** 2;
  const radius = inward ? 38 + 202 * (1 - frame.gather) ** 2 : 38 + 220 * spread;
  const color = auraOf(realm);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(fit, fit);

  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  halo.addColorStop(0, '#fff7ce');
  halo.addColorStop(.43, `rgba(${color},.78)`);
  halo.addColorStop(.95, `rgba(${color},.04)`);
  halo.addColorStop(1, 'transparent');
  ctx.globalAlpha = fade;
  ctx.fillStyle = halo;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

  // 같은 궤도의 긴 붓끝과 가는 금실을 짝지어 그린다. 각도를 고정해 낮은 프레임에서도 떨리지 않는다.
  ctx.rotate(inward ? frame.gather * 1.6 : 1.6 + spread * .18);
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12);
    const far = radius * (.66 + (i * 7 % 11) * .09);
    const near = inward ? far * .52 : 34 + spread * far * .32;
    const bend = inward ? far * .33 : far * .045;
    const width = (inward ? 3 : 8) * (1 + i % 3);
    ctx.beginPath();
    ctx.moveTo(near, 0);
    ctx.quadraticCurveTo(far * .7, -width, far, bend);
    ctx.quadraticCurveTo(far * .7, 0, near, 0);
    ctx.fillStyle = i % 2 ? `rgb(${color})` : '#fff4b1';
    ctx.globalAlpha = fade * (inward ? .65 : .52);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(near, 0);
    ctx.quadraticCurveTo(far * .7, -width * .7, far, bend);
    ctx.lineWidth = i % 3 ? .85 : 1.6;
    ctx.strokeStyle = '#fff7d3';
    ctx.globalAlpha = fade * .94;
    ctx.stroke();
  }
  ctx.restore();
}

// 주인공 뒤에 놓이는 얇은 문양. 같은 계열도 꽃잎 수와 기운색, 금테가 경지에 따라 달라진다.
type Emblem = 'wind' | 'bloom' | 'moon' | 'sun' | 'wing' | 'storm';
const emblems: readonly [Emblem, number][] = [
  ['wind', 0], ['wind', 2], ['bloom', 5], ['wind', 4],
  ['bloom', 8], ['sun', 8], ['wing', 6], ['moon', 2],
  ['wind', 5], ['moon', 3], ['sun', 12], ['bloom', 7],
  ['bloom', 12], ['wing', 8], ['sun', 16], ['storm', 7], ['wing', 12],
];

export function drawRealmAura(ctx: CanvasRenderingContext2D, realm: number, x: number, y: number,
  radius: number, time: number, fighting: boolean, victory: number) {
  const [emblem, count] = emblems[realm];
  if (!count || radius <= 0) return;
  const tone = `rgb(${auraOf(realm)})`;
  const gilt = realm >= 5 ? '#ffe6a1' : '#fff5da';
  ctx.save();
  ctx.translate(x, y);
  const scale = radius / 100;
  ctx.scale(scale, scale);
  ctx.rotate(time * (realm % 2 ? 0.09 : -0.09));
  const opacity = (fighting ? 0.38 : 0.68) + victory * 0.25;
  const ink = ctx.createRadialGradient(0, 0, 49, 0, 0, 102);
  ink.addColorStop(0, 'transparent');
  ink.addColorStop(0.72, tone);
  ink.addColorStop(1, gilt);
  ctx.strokeStyle = tone;
  ctx.lineWidth = 1.35;
  ctx.fillStyle = ink;
  ctx.globalAlpha = opacity * 0.7;
  if (realm >= 4) {
    ctx.beginPath();
    ctx.arc(0, 0, 79, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = gilt;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 77, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < count; i++) {
    ctx.rotate(Math.PI * 2 / count);
    ctx.beginPath();
    ctx.moveTo(0, -60);
    switch (emblem) {
      case 'bloom':
        ctx.bezierCurveTo(-22, -69, -6, -88, 0, -98);
        ctx.bezierCurveTo(6, -88, 22, -69, 0, -60);
        break;
      case 'wing':
        ctx.bezierCurveTo(6, -81, 24, -76, 43, -95);
        ctx.bezierCurveTo(24, -57, 17, -76, 0, -60);
        break;
      case 'sun':
        ctx.lineTo(-5, -80);
        ctx.lineTo(0, i % 2 ? -100 : -90);
        ctx.lineTo(5, -80);
        break;
      case 'storm':
        ctx.lineTo(-5, -85);
        ctx.lineTo(6, -81);
        ctx.lineTo(1, -104);
        ctx.lineTo(14, -75);
        ctx.lineTo(2, -79);
        break;
      case 'moon':
        ctx.bezierCurveTo(57, -96, 98, -43, 90, 16);
        ctx.bezierCurveTo(84, -24, 62, -81, 0, -60);
        break;
      case 'wind':
        ctx.quadraticCurveTo(70, -95, 78, -9);
        ctx.quadraticCurveTo(66, -76, 0, -60);
    }
    ctx.closePath();
    ctx.globalAlpha = opacity * 0.48;
    ctx.fill();
    ctx.globalAlpha = opacity * 0.85;
    ctx.strokeStyle = tone;
    ctx.stroke();
    if (realm >= 5) {
      ctx.beginPath();
      ctx.arc(0, -79, 2.25, 0, Math.PI * 2);
      ctx.fillStyle = gilt;
      ctx.globalAlpha = opacity;
      ctx.fill();
      ctx.fillStyle = ink;
    }
  }
  ctx.restore();
}
