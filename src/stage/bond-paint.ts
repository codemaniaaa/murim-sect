import { approach, forms, paintSteward, paintTiger, shadow, tigerStep } from './bond';
import { sceneImage } from './scene-image';
import { cover, halo, lightDust, turn, type Brush } from './zenith';
import sprites from './sprites.json';

export type BondView =
  | { kind: 'beast'; form: number; sealed: boolean; robe: number; elapsed: number; growth: boolean }
  | { kind: 'avatar'; pose: number; pupils: number; elapsed: number };

function ring(ctx: Brush, x: number, y: number, radius: number, t: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.22);
  ctx.rotate(t / 3600);
  ctx.lineWidth = radius * 0.024;
  ctx.strokeStyle = color;
  for (const r of [1, 0.87]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * r, 0, turn);
    ctx.stroke();
    ctx.setLineDash([radius * 0.16, radius * 0.07]);
  }
  ctx.restore();
}

function garden(ctx: Brush, v: Extract<BondView, {kind: 'beast'}>, w: number, h: number, t: number, calm: boolean) {
  const x = w * 0.652;
  const base = h * 0.828;
  const size = Math.min(h, w * 0.54);
  const hero = sceneImage(sprites.heroes[v.robe].meditate.file);
  if (hero) {
    const height = size * 0.609;
    const width = height * hero.naturalWidth / hero.naturalHeight;
    shadow(ctx, x, base, size * 0.357);
    ring(ctx, x, base, size * 0.304, t, '#fff1a2');
    halo(ctx, x, base - size * 0.32, size * 0.46, '#fff0ad');
    ctx.save();
    ctx.translate(x, base - size * (0.052 + Math.sin(t / 1080) * 0.012));
    ctx.scale(-1, 1);
    ctx.drawImage(hero, -width * 0.5, -height, width, height);
    ctx.restore();
    if (!calm) lightDust(ctx, x, base, height, t, 29);
  }
  const grown = v.growth && v.elapsed < 1850;
  const path = calm || v.sealed || v.growth ? 1 : approach(v.elapsed);
  const left = w * (0.055 + path * 0.306);
  const tigerH = size * (0.405 + (forms[v.form].size - 66) / 247);
  const { pose } = tigerStep((1 - path) * 2.4, calm, v.sealed);
  const foot = base + size * 0.05;
  if (v.sealed) ring(ctx, left, foot, tigerH * 0.52, 0, '#805ea1');
  if (grown && !calm) {
    const p = v.elapsed / 1850;
    ctx.save();
    ctx.globalAlpha = Math.sin(Math.PI * p);
    halo(ctx, left, foot - tigerH * 0.48, tigerH * 0.9, '#f7ffdb');
    ring(ctx, left, foot, tigerH * (0.3 + p * 0.63), t, '#fff6b1');
    lightDust(ctx, left, foot, tigerH * 1.22, t, 75);
    ctx.restore();
  }
  return paintTiger(ctx, v.form, left, foot, tigerH, pose, 0, false, v.sealed) && !!hero;
}

function hall(ctx: Brush, v: Extract<BondView, {kind: 'avatar'}>, w: number, h: number, t: number, calm: boolean) {
  const size = Math.min(h, w * 0.533);
  const base = h * 0.866;
  const x = w * (v.pose ? 0.374 : 0.5);
  let ready = true;
  if (v.pupils > 0 && v.pose) {
    const travel = calm ? 1 : approach(v.elapsed);
    const px = x + size * 0.56 + (1 - travel) * w * 0.24;
    const step = Math.floor(travel * 14) % 4;
    const bow = v.pose === 2;
    const waiting = sceneImage(`bond-disciple-${bow ? 1 : 0}.webp`);
    ready = !!waiting;
    const walking = travel < 1 && sceneImage(sprites.yard.walk[step].file);
    const student = walking || waiting || sceneImage(sprites.yard.walk[1].file);
    if (student) {
      const height = size * 0.665;
      const width = height * student.naturalWidth / student.naturalHeight;
      shadow(ctx, px, base, height * 0.32);
      ctx.save();
      ctx.translate(px, base);
      const facingRight = student !== waiting;
      if (facingRight) ctx.scale(-1, 1);
      ctx.drawImage(student, -width * (facingRight ? 0.5 : bow ? 0.59 : 0.46), -height, width, height);
      ctx.restore();
    }
    const elder = v.pupils >= 2 && w / h > 2.2 && sceneImage(sprites.yard.read[calm ? 0 : Math.floor(t / 1300) % 4].file);
    if (elder === null) ready = false;
    if (elder) {
      const eh = size * 0.32;
      const ew = eh * elder.naturalWidth / elder.naturalHeight;
      ctx.save();
      ctx.translate(w * 0.177, base - size * 0.095);
      shadow(ctx, 0, 0, eh * 0.52);
      ctx.drawImage(elder, -ew * 0.5, -eh, ew, eh);
      ctx.restore();
    }
  }
  if (!paintSteward(ctx, v.pose, x, base, size * 0.725, t)) {
    ready = false;
    const fallback = sceneImage(sprites.heroes[14].meditate.file);
    if (fallback) ctx.drawImage(fallback, x - size * 0.25, base - size * 0.48, size * 0.5, size * 0.48);
  }
  if (v.pose && !calm) lightDust(ctx, x, base, size * 0.7, t, 28);
  return ready;
}

const stills = new WeakMap<HTMLCanvasElement, string>();

export function drawBond(canvas: HTMLCanvasElement, v: BondView, now: number, calm: boolean) {
  const ctx = canvas.getContext('2d');
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const ratio = Math.min(window.devicePixelRatio, 2, 1800 / w);
  if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
  if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
  const beast = v.kind === 'beast';
  const key = calm ? [canvas.width, canvas.height, v.kind, ...(beast
    ? [v.form, v.robe, v.sealed] : [v.pose, Math.min(v.pupils, 2)])].join('|') : '';
  if (key && stills.get(canvas) === key) return;
  stills.delete(canvas);
  ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
  const image = sceneImage(beast ? 'bond-garden.webp' : 'bond-hall.webp', beast ? 'chapter-heaven.webp' : 'yard-autumn.webp');
  if (image) cover(ctx, image, w, h, 0.75);
  else ctx.clearRect(0, 0, w, h);
  const t = calm ? 0 : now;
  const ready = beast ? garden(ctx, v, w, h, t, calm) : hall(ctx, v, w, h, t, calm);
  if (key && ready && image) stills.set(canvas, key);
  if (calm) return;
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const p = t / (6400 + i * 518) + i * 0.309;
    const x = w * ((i * 0.211 + Math.sin(p * 6) * 0.11 + 1) % 1);
    const y = h * (p % 1);
    const r = h * (0.003 + i % 4 * 0.0016);
    ctx.fillStyle = beast ? '#cc3818c4' : '#ffe6dacc';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 2.1, r, p * 9, 0, turn);
    ctx.fill();
  }
  ctx.restore();
}
