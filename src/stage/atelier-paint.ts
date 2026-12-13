import { originalFile, workFile, type AtelierView } from './atelier';
import { sceneImage } from './scene-image';
import sprites from './sprites.json';

const art = sprites.atelier;
const stills = new WeakMap<HTMLCanvasElement, string>();
const turn = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
type Brush = CanvasRenderingContext2D;

function glow(ctx: Brush, x: number, y: number, r: number, tint: string) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, tint);
  fill.addColorStop(1, 'transparent');
  ctx.fillStyle = fill;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** 그림 중앙을 맞춰 같은 크기의 정사각형에 담는다. */
function paint(ctx: Brush, image: HTMLImageElement | null, x: number, y: number, size: number, angle = 0) {
  if (!image) return false;
  const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(image, -w / 2, -h / 2, w, h);
  ctx.restore();
  return true;
}

function circle(ctx: Brush, r: number, start = 0, arc = turn) {
  ctx.beginPath();
  ctx.arc(0, 0, r, start, start + arc);
  ctx.stroke();
}

function mandala(ctx: Brush, r: number, time: number, charge: number, color: string) {
  ctx.save();
  ctx.scale(r, r);
  ctx.lineWidth = 0.009;
  ctx.strokeStyle = '#ffe4a099';
  circle(ctx, 1);
  circle(ctx, 0.93);
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.023;
  circle(ctx, 0.965, -Math.PI / 2, charge * turn);
  ctx.rotate(time * 0.00012);
  ctx.lineWidth = 0.008;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(turn / 12);
    ctx.beginPath();
    ctx.moveTo(0, -0.93);
    ctx.quadraticCurveTo(-0.33, -0.63, 0, -0.41);
    ctx.quadraticCurveTo(0.33, -0.63, 0, -0.93);
    ctx.stroke();
    ctx.fillStyle = '#fff2b8';
    ctx.fillRect(-0.018, -1.025, 0.036, 0.05);
  }
  ctx.restore();
}

function sparks(ctx: Brush, time: number, color: string, flare: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  for (let i = 0; i < 44; i++) {
    const p = (i * 0.389 + time / (1600 + i * 55)) % 1;
    const a = i * 2.4 + p * 1.4;
    const r = (0.17 + p * 0.35) * (1 + flare * 0.72);
    const x = Math.cos(a) * r;
    const y = 0.39 - p * 0.88;
    const size = 0.003 + (i % 5) * 0.0012;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.fillRect(x - size / 2, y, size, size * 1.7);
  }
  ctx.restore();
}

/** 좌대의 중심을 원점으로 놓고 향화가 모여 법보가 나타나게 한다. */
function artifact(ctx: Brush, view: AtelierView, time: number, tint: string) {
  const rising = view.showing ? 1 - (1 - clamp((view.reveal - 160) / 850)) ** 3 : 1;
  const height = 0.025 * Math.sin(time / 720) + (1 - rising) * 0.29;
  const size = (view.showing ? 0.626 : 0.506) * rising;
  const image = sceneImage(workFile(view.index), originalFile(view.index));
  const charge = view.showing ? clamp(view.reveal / 700) : view.progress;
  glow(ctx, 0, 0, 0.54, '#08162ee6');
  mandala(ctx, 0.416, time, charge, tint);
  if (view.showing && view.reveal < 1350) {
    const p = view.reveal / 1350;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.sin(Math.PI * p);
    ctx.strokeStyle = tint;
    for (let i = 0; i < 24; i++) {
      ctx.rotate(turn / 24);
      ctx.beginPath();
      const r = Math.abs(p - 0.38) * 1.4;
      ctx.moveTo(r, 0);
      ctx.quadraticCurveTo(r + 0.08, 0.026, r + 0.2, 0.11);
      ctx.lineWidth = 0.004;
      ctx.stroke();
    }
    glow(ctx, 0, 0, 0.5, tint);
    ctx.restore();
  }
  glow(ctx, 0, height, size * 0.77 + 0.03, '#fff2aeeb');
  ctx.save();
  ctx.globalAlpha = view.showing || view.phase === 'done' ? 1 : 0.55 + 0.45 * charge;
  const loaded = paint(ctx, image, 0, height, size, (rising - 1) * 0.6);
  ctx.restore();
  return loaded;
}

function furnace(ctx: Brush, view: AtelierView, time: number) {
  const pouring = view.pour;
  const burning = view.phase === 'baking' || view.showing;
  const open = view.showing && pouring === null && view.reveal > 240;
  const fire = sceneImage(art.fires[open || pouring !== null ? 2 : burning ? 1 : 0].file, 'item-furnace.webp');
  const w = 0.535;
  let ready = true;
  glow(ctx, 0, 0.13, 0.48, burning ? '#fa7522' : '#28182bd9');
  if (burning) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, 0, 0.3, 0.34, '#ff752c');
    if (time) {
      for (let i = 0; i < 14; i++) {
        const p = (i / 14 + time / 1050) % 1;
        const x = Math.cos(i * 2.23) * 0.198;
        const y = 0.36 - p * (0.23 + view.progress * 0.19);
        ctx.globalAlpha = 1 - p;
        glow(ctx, x, y, 0.065, '#ffc035');
      }
    }
    ctx.restore();
  }
  if (fire) {
    const h = w * fire.naturalHeight / fire.naturalWidth;
    ctx.drawImage(fire, -w / 2, 0.404 - h, w, h);
  }
  if (pouring !== null) {
    // 병 입구를 중심으로 기울이고 아래로 갈수록 물방울 사이의 간격을 넓힌다.
    const tilt = clamp(Math.min(pouring * 4, (1 - pouring) * 4));
    ctx.save();
    ctx.globalAlpha = tilt;
    ctx.translate(-0.14, -0.28);
    ctx.rotate(tilt * 2.32);
    ready = paint(ctx, sceneImage('grotto-treasure-9.webp', 'item-spring.webp'), 0, 0.112, 0.235);
    ctx.restore();
    for (let i = 0; i < 20; i++) {
      const t = (pouring - i * 0.024 - 0.22) / 0.255;
      if (t < 0 || t > 1) continue;
      const x = -0.14 + t * 0.135;
      const y = -0.28 + t * t * 0.315;
      glow(ctx, x, y, 0.027, '#60fafa');
      ctx.fillStyle = '#eeffff';
      ctx.beginPath();
      ctx.arc(x, y, 0.012, 0, turn);
      ctx.fill();
    }
  } else if (open) {
    const lift = 1 - (1 - clamp((view.reveal - 240) / 840)) ** 3;
    const y = -0.252 * lift + Math.sin(time / 400) * 0.012;
    glow(ctx, 0, y, 0.32, '#fff3a8');
    ctx.save();
    ctx.translate(0, y);
    mandala(ctx, 0.188, time, lift, '#fff8b9');
    ctx.restore();
    ready = paint(ctx, sceneImage(art.elixirs[1].file, 'item-pill.webp'), 0, y, 0.228 * lift);
  }
  return ready && !!fire;
}

export function drawAtelier(canvas: HTMLCanvasElement, land: HTMLImageElement, view: AtelierView, now: number, calm: boolean) {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const ratio = Math.min(window.devicePixelRatio, 2, 1800 / w);
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
  const key = calm ? [canvas.width, canvas.height, view.station, view.index, view.phase, view.percent, land.src].join('|') : '';
  if (key && stills.get(canvas) === key) return;
  stills.delete(canvas);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (land.complete && land.naturalWidth) {
    const scale = Math.max(w / land.naturalWidth, h / land.naturalHeight);
    const width = land.naturalWidth * scale;
    const height = land.naturalHeight * scale;
    ctx.drawImage(land, (w - width) * 0.56, h - height, width, height);
  }
  const time = calm ? 0 : now;
  const size = Math.min(w * 0.54, h);
  const color = { forge: '#8bdeff', fire: '#ffd87d', refine: '#9fffe7', guard: '#f2c3ff' }[view.station];
  ctx.save();
  ctx.translate(w * (w < 610 ? 0.712 : 0.637), h - 0.5 * size);
  ctx.scale(size, size);
  ctx.save();
  ctx.translate(0, 0.395);
  ctx.scale(1, 0.18);
  glow(ctx, 0, 0, 0.435, '#0d0c21');
  mandala(ctx, 0.38, time, view.showing ? 1 : view.progress, color);
  ctx.restore();
  const ready = view.station === 'fire' ? furnace(ctx, view, time) : artifact(ctx, view, time, color);
  if (!calm) sparks(ctx, time, color, view.showing ? Math.sin(clamp(view.reveal / 1600) * Math.PI) : 0);
  ctx.restore();
  if (key && ready && land.complete && land.naturalWidth) stills.set(canvas, key);
}
