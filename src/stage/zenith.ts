import { KALPA_BOLTS } from '../core/balance';
import { KALPA_MS } from '../timing';
import { kalpaBoltAt, kalpaLitCount } from './moments';
import sprites from './sprites.json';

export const trialFiles = ['zenith-storm.webp', 'zenith-cloud.webp', 'zenith-dais.webp', 'zenith-hero.webp'];
export const mirrorFile = sprites.atelier.jewels.at(-1)!.file;
export const gateFiles = ['zenith-sky.webp', 'zenith-gate.webp', 'zenith-beyond.webp', 'zenith-hero.webp'];

export const GATHER_MS = 850;
export const REPLAY_STRIKES_MS = 3900;
export const TRIAL_END_MS = GATHER_MS + REPLAY_STRIKES_MS + 1600;
export const GATE_END_MS = 5100;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export function smooth(t: number) {
  const p = clamp(t);
  return p * p * (3 - 2 * p);
}

/** 실시간 무대와 연대기의 아홉 줄기는 같은 순서다. 다시 볼 때만 구름이 모이고 번개 간격이 길어진다. */
export function trialFrame(ms: number, replay: boolean, calm: boolean) {
  const delay = replay ? GATHER_MS : 0;
  const duration = replay ? REPLAY_STRIKES_MS : KALPA_MS;
  const time = calm ? delay + duration + 1600 : Math.max(0, ms);
  // 다시 보기의 실수 배율을 되돌릴 때 경계에서 한 줄기가 늦어지는 오차를 없앤다.
  const elapsed = replay ? (time - delay) * KALPA_MS / duration + 1e-9 : time;
  const count = kalpaLitCount(elapsed);
  const index = count - 1;
  const age = index < 0 ? Infinity : (elapsed - kalpaBoltAt(index)) * duration / KALPA_MS;
  const strike = calm ? 0 : 1 - smooth(age / (replay ? 350 : 215));
  const clearing = smooth((elapsed - kalpaBoltAt(KALPA_BOLTS - 1)) / (replay ? 640 : 720));
  return { count, index, age, strike, clearing, gathering: replay ? smooth(time / delay) : 1, time };
}

export function gateFrame(ms: number, calm: boolean) {
  const time = calm ? GATE_END_MS : Math.max(ms, 0);
  const opening = smooth((time - 690) / 2220);
  const light = smooth((time - 330) / 1050) * (1 - smooth((time - 1580) / 2070));
  return { time, opening, light, approach: smooth(time / GATE_END_MS) };
}

export type Brush = CanvasRenderingContext2D;
export const turn = Math.PI * 2;
export function halo(ctx: Brush, x: number, y: number, radius: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function cover(ctx: Brush, image: HTMLImageElement, w: number, h: number, focus: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  ctx.drawImage(image, (w - width) * 0.5, (h - height) * focus, width, height);
}

export function pilgrim(ctx: Brush, image: HTMLImageElement, x: number, foot: number, size: number) {
  ctx.save();
  ctx.translate(x, foot);
  ctx.scale(1, 0.15);
  halo(ctx, 0, 0, size * 0.45, '#151122cc');
  ctx.restore();
  // 원화의 왼쪽에는 바람에 날리는 머리카락과 옷자락이 있다. 양 발 사이를 기준으로 놓는다.
  const width = size * image.naturalWidth / image.naturalHeight;
  ctx.drawImage(image, x - width * 0.55, foot - size * 0.989, width, size);
}

export function lightDust(ctx: Brush, x: number, y: number, scale: number, ms: number, count: number) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const opacity = ctx.globalAlpha;
  for (let i = 0; i < count; i++) {
    const t = (0.371 * i + ms / (3100 + i * 33)) % 1;
    const u = (i * 0.618 % 1) - 0.5;
    const px = x + scale * (u * (1.25 + t) + 0.05 * Math.sin(6 * t + i));
    const py = y - t * scale;
    const r = scale * (0.001 + 0.0008 * (i % 4));
    ctx.globalAlpha = opacity * Math.sin(t * Math.PI) * 0.84;
    ctx.fillStyle = '#ffdb7c';
    ctx.fillRect(px, py, r, r * 1.8);
    if (i % 5 === 0) halo(ctx, px, py, r * 4, '#fb980077');
  }
  ctx.restore();
}
