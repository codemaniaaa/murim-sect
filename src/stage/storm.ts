import { KALPA_BOLTS } from '../core/balance';
import { sceneImage } from './scene-image';
import { clamp, cover, halo, lightDust, mirrorFile, pilgrim, trialFiles, trialFrame, turn, type Brush } from './zenith';

type Trial = ReturnType<typeof trialFrame>;
type Point = [number, number];

/** 끝점은 고정하고 중점을 조금씩 꺾어 한 줄기와 그 곁가지를 만든다. */
function branch(ctx: Brush, a: Point, b: Point, seed: number, depth: number) {
  if (!depth) {
    ctx.lineTo(...b);
    return;
  }
  const offset = 0.21 * Math.sin(163.7 * seed + depth);
  const mid: Point = [(a[0] + b[0]) / 2 + offset * (b[1] - a[1]), (a[1] + b[1]) / 2 + offset * (a[0] - b[0])];
  branch(ctx, a, mid, seed * 2, depth - 1);
  branch(ctx, mid, b, seed * 2 + 1, depth - 1);
}

function lightning(ctx: Brush, frame: Trial, width: number, top: number, end: number) {
  if (frame.strike <= 0) return;
  const i = frame.index;
  const x = i === KALPA_BOLTS - 1 ? 0 : Math.cos(i * 2.73) * Math.min(width * 0.46, 0.57);
  const seed = i * 17 + 11;
  const start: Point = [x, top];
  const shoulder: Point = [x * 0.51 + 0.043 * Math.sin(seed), top + (end - top) * 0.43];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= frame.strike;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    ctx.moveTo(...shoulder);
    const y = end - 0.03 - 0.02 * k;
    branch(ctx, shoulder, [shoulder[0] + Math.sin(seed + k * 5.2) * 0.25, y], seed + k, 5);
  }
  ctx.lineWidth = 0.0016;
  ctx.strokeStyle = '#c7aff99c';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...start);
  branch(ctx, start, shoulder, seed, 6);
  branch(ctx, shoulder, [0, end], seed + 14, 6);
  for (const [r, color] of [[0.033, '#824df736'], [0.013, '#b799ff7d'], [0.004, '#fffcfa']] as const) {
    ctx.lineWidth = r * (0.8 + i * 0.083);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  halo(ctx, 0, end, 0.14, '#e7dfff');
  ctx.restore();
}

function aegis(ctx: Brush, frame: Trial, guard: boolean) {
  const { strike, time, clearing } = frame;
  ctx.save();
  ctx.translate(0, -0.048);
  const r = 0.305;
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  gradient.addColorStop(0, '#09213900');
  gradient.addColorStop(0.77, '#94ffff07');
  gradient.addColorStop(1, guard ? '#69f6ec88' : '#d2b4ff44');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, turn);
  ctx.fill();
  ctx.lineWidth = guard ? 0.0035 : 0.0015;
  ctx.strokeStyle = guard ? '#fff4bd' : '#d5ceff';
  ctx.stroke();
  if (guard) {
    ctx.strokeStyle = '#ffe49b';
    ctx.lineWidth = 0.0015;
    for (let i = 0; i < 24; i++) {
      const a = Math.PI + i * Math.PI / 24;
      ctx.beginPath();
      ctx.arc(0, 0, 0.316, a, a + 0.095);
      ctx.stroke();
    }
    const ring = sceneImage(mirrorFile, 'item-artifact-5.webp');
    const y = -r - 0.018;
    halo(ctx, 0, y, 0.118 + strike * 0.06, '#fff9a4');
    if (ring) {
      const h = 0.125;
      const w = h * ring.naturalWidth / ring.naturalHeight;
      ctx.drawImage(ring, -w / 2, y - h * 0.54, w, h);
    }
  }
  if (frame.age < 440) {
    const p = clamp(frame.age / 440);
    ctx.lineWidth = 0.004 * (1 - p);
    ctx.globalAlpha *= (1 - p) * 0.8;
    ctx.beginPath();
    ctx.ellipse(0, -r, 0.18 * p, 0.035 * p, 0, 0, turn);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(0, -0.004);
  ctx.scale(1, 0.21);
  ctx.rotate(time / 3600);
  ctx.lineWidth = 0.003;
  ctx.strokeStyle = guard || clearing > 0.3 ? '#ffe9a3' : '#c5aaff';
  for (const radius of [0.23, 0.277, 0.29]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, turn);
    ctx.stroke();
  }
  ctx.restore();
}

function cloudBanks(ctx: Brush, bank: HTMLImageElement, frame: Trial, w: number, h: number) {
  const width = Math.max(w * 0.76, h * 0.91);
  const drift = Math.sin(frame.time / 1750) * 0.018;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side < 0 ? w : 0, 0);
    ctx.scale(side, 1);
    const height = width / 3;
    const x = (frame.gathering * 0.14 - 0.28 - frame.clearing * 0.28 + side * drift) * width;
    const opacity = ctx.globalAlpha;
    ctx.globalAlpha = opacity * 0.84;
    ctx.drawImage(bank, x, h * (0.59 + side * 0.038), width, height);
    ctx.translate(0, height * 0.56);
    ctx.scale(1, -1);
    ctx.globalAlpha = opacity * 0.94;
    ctx.drawImage(bank, x - width * 0.08, 0, width, height);
    ctx.restore();
  }
}

/** 첫 극복과 다시 보기는 같은 무대를 쓴다. 횟수는 시간표에서만 읽고 저장 상태에는 손대지 않는다. */
export function drawTrial(ctx: Brush, w: number, h: number, frame: Trial, guard: boolean, full: boolean) {
  const [sky, clouds, dais, hero] = trialFiles.map(file => sceneImage(file));
  if (!sky || !clouds || !dais || !hero) return false;
  const size = Math.min(h, w * 1.16);
  const foot = h * (full ? 0.674 : 0.805);
  const { clearing, strike } = frame;
  ctx.save();
  cover(ctx, sky, w, h, 0.24);
  cloudBanks(ctx, clouds, frame, w, h);
  ctx.translate(w / 2, foot);
  ctx.scale(size, size);
  halo(ctx, 0, -0.125, 0.415, '#221252cc');
  if (clearing > 0) {
    ctx.save();
    ctx.globalAlpha *= clearing;
    halo(ctx, 0, -0.18, 0.71, '#ffcf63');
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(0, -0.21);
    ctx.rotate(frame.time / 9200);
    for (let i = 0; i < 38; i++) {
      ctx.rotate(turn / 38);
      const length = 0.36 + (i % 5) * 0.078;
      ctx.fillStyle = i % 2 ? '#ffe68416' : '#fff9da1e';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(length, 0.012);
      ctx.lineTo(length, -0.012);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.drawImage(dais, -0.515, -0.115, 1.03, 1.03 / 3);
  if (guard && strike > 0) halo(ctx, 0, -0.35, 0.28, '#33ffdc6b');
  aegis(ctx, frame, guard);
  lightning(ctx, frame, w / size, -foot / size - 0.02, guard ? -0.421 : -0.354);
  pilgrim(ctx, hero, 0, 0, 0.276);
  lightDust(ctx, 0, 0.04, 0.695, frame.time, 62);
  ctx.restore();
  return true;
}
